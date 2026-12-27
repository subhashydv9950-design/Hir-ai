import test from 'node:test';
import assert from 'node:assert/strict';
import {createCloudReplyLock} from './cloudReplyLock.mjs';
test('busy lock returns 503 and releases connection',async()=>{
 const calls=[];let released;
 const client={query:async sql=>{calls.push(sql);return {rows:[{locked:false}]}},release:value=>{released=value}};
 const lock=createCloudReplyLock({connect:async()=>client},{timeoutMs:5,pollMs:1});
 await assert.rejects(lock({userId:'u'},'c',()=>{throw Error('must not run')}),{status:503});
 assert.equal(calls.at(-1),'RESET statement_timeout');
 assert.equal(released,false);
});
test('acquired lock runs work and unlocks',async()=>{
 let released;
 const client={query:async sql=>({rows:[{locked:true,released:true}]}),release:value=>{released=value}};
 const lock=createCloudReplyLock({connect:async()=>client});
 assert.equal(await lock({userId:'u'},'c',async()=>42),42);
 assert.equal(released,false);
});
