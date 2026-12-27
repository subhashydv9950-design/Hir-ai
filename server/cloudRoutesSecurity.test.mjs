import test from 'node:test';
import assert from 'node:assert/strict';
import {createCloudRoutes} from './cloudRoutes.mjs';

const path='/api/conversations/chat-1/reply';

test('reply rate limit stops generation and uses verified identity',async()=>{
 const seen=[];
 let calls=0;
 const dispatch=createCloudRoutes({
  requireSession:async()=>({userId:'verified-user'}),
  chats:{},
  consumeReply:user=>{seen.push(user);return {allowed:false,retryAfter:30};},
  reply:async()=>{calls++;}
 });
 const result=await dispatch({method:'POST'},path,{userId:'untrusted-user'});
 assert.equal(result.status,429);
 assert.equal(result.data.retryAfter,30);
 assert.deepEqual(seen,['verified-user']);
 assert.equal(calls,0);
});

test('unconfigured reply returns unavailable without calling chats',async()=>{
 const dispatch=createCloudRoutes({requireSession:async()=>({userId:'u'}),chats:{}});
 const result=await dispatch({method:'POST'},path,{content:'hi'});
 assert.equal(result.status,503);
});

test('failed session prevents both quota and reply work',async()=>{
 let calls=0;
 const dispatch=createCloudRoutes({
  requireSession:async()=>null,
  chats:{},
  consumeReply:()=>{calls++;},
  reply:async()=>{calls++;}
 });
 const result=await dispatch({method:'POST'},path,{});
 assert.equal(result.status,401);
 assert.equal(calls,0);
});
