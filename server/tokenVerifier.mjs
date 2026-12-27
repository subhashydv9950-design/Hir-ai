import {createVerify} from 'node:crypto';
export function createTokenVerifier({publicKey,issuer,audience}){
 if(!publicKey||!issuer||!audience)throw new Error('Incomplete auth configuration');
 return async token=>{
  if(token.length>8192)throw Error('Invalid token');
  const parts=token.split('.');if(parts.length!==3)throw Error('Invalid token');
  const decode=s=>JSON.parse(Buffer.from(s,'base64url').toString('utf8'));
  const header=decode(parts[0]),payload=decode(parts[1]);
  if(header.alg!=='RS256')throw Error('Invalid algorithm');
  const verifier=createVerify('RSA-SHA256');verifier.update(parts[0]+'.'+parts[1]);verifier.end();
  if(!verifier.verify(publicKey,Buffer.from(parts[2],'base64url')))throw Error('Invalid signature');
  const now=Math.floor(Date.now()/1000);
  if(payload.iss!==issuer||!(payload.aud===audience||Array.isArray(payload.aud)&&payload.aud.includes(audience))||!Number.isFinite(payload.exp)||payload.exp<=now||payload.nbf!==undefined&&(!Number.isFinite(payload.nbf)||payload.nbf>now))throw Error('Invalid claims');
  return {userId:payload.sub};
 };
}
