import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import {createJwksVerifier} from './jwksVerifier.mjs';
const {publicKey,privateKey}=generateKeyPairSync('ec',{namedCurve:'P-256'});
const jwk={...publicKey.export({format:'jwk'}),alg:'ES256',kid:'test',use:'sig'};
const verify=createJwksVerifier({jwks:{keys:[jwk]},issuer:'test-issuer',audience:'authenticated'});
function token(overrides={},header={}){
 const encode=v=>Buffer.from(JSON.stringify(v)).toString('base64url');
 const a=encode({alg:'ES256',kid:'test',...header}),b=encode({iss:'test-issuer',aud:'authenticated',sub:'user',exp:Math.floor(Date.now()/1000)+300,...overrides});
 return a+'.'+b+'.'+sign('sha256',Buffer.from(a+'.'+b),{key:privateKey,dsaEncoding:'ieee-p1363'}).toString('base64url');
}
test('accepts valid ES256 signature and claims',async()=>assert.equal((await verify(token())).userId,'user'));
test('rejects expired and wrong issuer tokens',async()=>{await assert.rejects(verify(token({exp:1})));await assert.rejects(verify(token({iss:'other'})));});
test('rejects unknown signing key and tampered payload',async()=>{await assert.rejects(verify(token({}, {kid:'other'})));const t=token().split('.');t[1]=Buffer.from('{"sub":"attacker"}').toString('base64url');await assert.rejects(verify(t.join('.')));});
