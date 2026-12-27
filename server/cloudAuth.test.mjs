import test from 'node:test';
import assert from 'node:assert/strict';
import {createSessionGuard} from './session.mjs';
import {withUserTransaction} from './cloudTransaction.mjs';
const id='123e4567-e89b-42d3-a456-426614174000';
test('session rejects absent and invalid tokens',async()=>{
 const guard=createSessionGuard({verifySession:async()=>{throw Error('invalid')}});
 assert.equal(await guard({headers:{}}),null);
 assert.equal(await guard({headers:{authorization:'Bearer invalid'}}),null);
});
test('session accepts verified UUID only',async()=>{
 const guard=createSessionGuard({verifySession:async()=>({userId:id})});
 assert.deepEqual(await guard({headers:{authorization:'Bearer valid'}}),{userId:id});
});
test('transaction commits and releases',async()=>{
 const calls=[];const client={query:async(...args)=>calls.push(args),release:()=>calls.push(['release'])};
 const result=await withUserTransaction({connect:async()=>client},id,async()=>42);
 assert.equal(result,42);assert.equal(calls[0][0],'BEGIN');assert.equal(calls[2][0],'COMMIT');assert.equal(calls[3][0],'release');
});
test('transaction rolls back on error',async()=>{
 const calls=[];const client={query:async(...args)=>calls.push(args),release:()=>calls.push(['release'])};
 await assert.rejects(withUserTransaction({connect:async()=>client},id,async()=>{throw Error('failure')}));
 assert.equal(calls[2][0],'ROLLBACK');assert.equal(calls[3][0],'release');
});
