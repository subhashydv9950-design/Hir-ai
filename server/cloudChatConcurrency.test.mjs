import test from 'node:test';
import assert from 'node:assert/strict';
import {createCloudChatService} from './cloudChatService.mjs';
const user={userId:'11111111-1111-4111-8111-111111111111'};
const conversation='22222222-2222-4222-8222-222222222222';
const input={id:'33333333-3333-4333-8333-333333333333',assistantId:'44444444-4444-4444-8444-444444444444',content:'hello'};
test('identical concurrent requests share generation',async()=>{
 let count=0;const rows=[];
 const chats={messages:async()=>rows.slice(),addMessage:async(_u,_c,role,content,id)=>{const row={role,content,id};rows.push(row);return row;}};
 const reply=createCloudChatService({chats,generate:async()=>{count++;await new Promise(resolve=>setTimeout(resolve,10));return {content:'answer'};}});
 const [a,b]=await Promise.all([reply(user,conversation,input),reply(user,conversation,input)]);
 assert.equal(count,1);assert.equal(a.assistantMessage.content,b.assistantMessage.content);
});
test('same request IDs with different content conflict while running',async()=>{
 const chats={messages:async()=>[],addMessage:async(_u,_c,role,content,id)=>({role,content,id})};
 const reply=createCloudChatService({chats,generate:async()=>{await new Promise(resolve=>setTimeout(resolve,10));return {content:'answer'};}});
 const first=reply(user,conversation,input);
 await assert.rejects(reply(user,conversation,{...input,content:'different'}),e=>e.status===409);
 await first;
});
