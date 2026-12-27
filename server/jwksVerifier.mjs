import {createPublicKey,verify} from 'node:crypto';
// Static trusted JWKS snapshot. Refresh configuration when signing keys rotate.
export function createJwksVerifier({jwks,issuer,audience}){
 if(!issuer||!audience||!Array.isArray(jwks?.keys))throw Error('Invalid JWKS configuration');
 const keys=new Map();
 for(const key of jwks.keys){
  if(key.kty==='EC'&&key.crv==='P-256'&&key.alg==='ES256'&&key.kid&&(!key.use||key.use==='sig')){
   if(keys.has(key.kid))throw Error('Duplicate key ID');
   keys.set(key.kid,createPublicKey({key,format:'jwk'}));
  }
 }
 if(!keys.size)throw Error('No supported ES256 keys');
 return async token=>{
  if(typeof token!=='string'||token.length>8192)throw Error('Invalid token');
  const parts=token.split('.');if(parts.length!==3)throw Error('Invalid token');
  const decode=s=>JSON.parse(Buffer.from(s,'base64url').toString('utf8'));
  const h=decode(parts[0]),p=decode(parts[1]);
  if(h.alg!=='ES256'||typeof h.kid!=='string'||!keys.has(h.kid)||h.crit!==undefined)throw Error('Invalid header');
  const sig=Buffer.from(parts[2],'base64url');
  if(sig.length!==64||!verify('sha256',Buffer.from(parts[0]+'.'+parts[1]),{key:keys.get(h.kid),dsaEncoding:'ieee-p1363'},sig))throw Error('Invalid signature');
  const now=Math.floor(Date.now()/1000);
  if(p.iss!==issuer||!(p.aud===audience||Array.isArray(p.aud)&&p.aud.includes(audience))||!Number.isFinite(p.exp)||p.exp<=now||p.nbf!==undefined&&(!Number.isFinite(p.nbf)||p.nbf>now))throw Error('Invalid claims');
  return {userId:p.sub};
 };
}
