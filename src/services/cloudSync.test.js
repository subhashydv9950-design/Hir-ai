import test from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {uploadLocalConversation} from './cloudSync.js';
globalThis.crypto ??= webcrypto;
const conversation={id:'chat-1',title:'Example',messages:[{id:'m1',role:'user',content:'Hello'},{id:'m2',role:'assistant',content:'Hi'}]};
test('uploads user messages and reports skipped assistant messages',async()=>{
 const calls=[];
 const client={create:async(title,signal,id)=>({conversation:{id}}),addMessage:async(id,content,signal,messageId)=>{calls.push({id,content,messageId});return {message:{id:messageId}};}};
 const result=await uploadLocalConversation(client,conversation);
 assert.equal(result.complete,true);assert.equal(result.uploaded,1);assert.equal(result.skipped,1);assert.equal(calls.length,1);
 const again=await uploadLocalConversation(client,conversation);
 assert.equal(again.remoteId,result.remoteId);
});
test('pre-aborted upload does not contact server',async()=>{
 const controller=new AbortController();controller.abort();
 await assert.rejects(uploadLocalConversation({create(){throw Error('unexpected');}},conversation,controller.signal),{name:'AbortError'});
});
test('partial upload reports completed count',async()=>{
 const client={create:async()=>({conversation:{id:'remote'}}),addMessage:async()=>{throw Error('network');}};
 const result=await uploadLocalConversation(client,conversation);
 assert.equal(result.complete,false);assert.equal(result.uploaded,0);
});
