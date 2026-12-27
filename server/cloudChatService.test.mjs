import test from 'node:test';
import assert from 'node:assert/strict';
import {createCloudChatService} from './cloudChatService.mjs';
const user='11111111-1111-4111-8111-111111111111',chat='22222222-2222-4222-8222-222222222222',id='33333333-3333-4333-8333-333333333333',assistantId='44444444-4444-4444-8444-444444444444';
test('persists user and trusted assistant response',async()=>{
 const rows=[];const chats={messages:async()=>[...rows],addMessage:async(u,c,role,content,messageId)=>{const m={id:messageId,role,content};rows.push(m);return m;}};
 const reply=createCloudChatService({chats,generate:async history=>{assert.equal(history.at(-1).content,'Hello');return {content:'Hi'};}});
 const result=await reply(user,chat,{id,assistantId,content:'Hello'});
 assert.equal(result.assistantMessage.content,'Hi');assert.deepEqual(rows.map(m=>m.role),['user','assistant']);
});
test('rejects invalid assistant ID before writing',async()=>{
 let writes=0;const reply=createCloudChatService({chats:{messages:async()=>[],addMessage:async()=>{writes++;}},generate:async()=>({content:'Hi'})});
 await assert.rejects(reply(user,chat,{id,assistantId:'invalid',content:'Hello'}),{status:400});assert.equal(writes,0);
});
