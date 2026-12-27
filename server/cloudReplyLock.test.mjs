import test from 'node:test';
import assert from 'node:assert/strict';
import {createCloudReplyLock} from './cloudReplyLock.mjs';
const user={userId:'11111111-1111-4111-8111-111111111111'};
const id='22222222-2222-4222-8222-222222222222';
function fixture(unlock=true){
 const calls=[];let released;
 const client={query:async(sql,args)=>{calls.push({sql,args});return {rows:[{locked:true,released:unlock}]};},release:value=>{released=value;}};
 return {calls,client,get released(){return released;}};
}
test('locks before work and unlocks afterward',async()=>{
 const f=fixture();const run=createCloudReplyLock({connect:async()=>f.client});
 const result=await run(user,id,async()=>{assert.equal(f.calls.length,2);return 'ok';});
 assert.equal(result,'ok');assert.equal(f.calls.length,4);assert.equal(f.calls[1].args[0],f.calls[2].args[0]);assert.equal(f.released,false);
});
test('work failure still unlocks',async()=>{
 const f=fixture();const run=createCloudReplyLock({connect:async()=>f.client});
 await assert.rejects(run(user,id,async()=>{throw Error('failure');}),/failure/);
 assert.equal(f.calls.length,4);assert.equal(f.released,false);
});
test('uncertain unlock destroys connection',async()=>{
 const f=fixture(false);const run=createCloudReplyLock({connect:async()=>f.client});
 await run(user,id,async()=>{});
 assert.equal(f.released,true);
});
