import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,createSign} from 'node:crypto';
import {createTokenVerifier} from './tokenVerifier.mjs';
import {createSessionGuard} from './session.mjs';

const keys=generateKeyPairSync('rsa',{modulusLength:2048});
const other=generateKeyPairSync('rsa',{modulusLength:2048});
const uid='123e4567-e89b-42d3-a456-426614174000';
const encode=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
const claims=()=>({iss:'https://auth.example',aud:'hir',sub:uid,exp:Math.floor(Date.now()/1000)+300});
function sign(payload,key=keys.privateKey){
 const input=encode({alg:'RS256',typ:'JWT'})+'.'+encode(payload);
 const signer=createSign('RSA-SHA256');signer.update(input);signer.end();
 return input+'.'+signer.sign(key).toString('base64url');
}
const guard=()=>createSessionGuard({verifySession:createTokenVerifier({publicKey:keys.publicKey,issuer:'https://auth.example',audience:'hir'})});
const request=token=>({headers:{authorization:'Bearer '+token}});

test('signed RS256 token authenticates through session guard',async()=>{
 assert.deepEqual(await guard()(request(sign(claims()))),{userId:uid});
});
test('wrong signing key is rejected',async()=>{
 assert.equal(await guard()(request(sign(claims(),other.privateKey))),null);
});
test('expired token is rejected',async()=>{
 assert.equal(await guard()(request(sign({...claims(),exp:1}))),null);
});
test('wrong audience is rejected',async()=>{
 assert.equal(await guard()(request(sign({...claims(),aud:'other'}))),null);
});
test('future not-before claim is rejected',async()=>{
 assert.equal(await guard()(request(sign({...claims(),nbf:Math.floor(Date.now()/1000)+300}))),null);
});
