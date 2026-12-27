import test from 'node:test';
import assert from 'node:assert/strict';
import {createCloudRoutes} from './cloudRoutes.mjs';

test('authenticated reply reaches reply service with correct arguments',async()=>{
 const calls=[];
 const chats={};
 const dispatch=createCloudRoutes({
  requireSession:async()=>({userId:'user-1'}),
  chats,
  reply:async(...args)=>{calls.push(args);return {content:'hello'};}
 });
 const body={content:'hi'};
 const result=await dispatch({method:'POST'},'/api/conversations/chat-1/reply',body);
 assert.equal(result.status,200);
 assert.deepEqual(calls,[['user-1','chat-1',body]]);
 assert.deepEqual(result.data,{content:'hello'});
});
test('unauthenticated reply never reaches service',async()=>{
 let called=false;
 const dispatch=createCloudRoutes({
  requireSession:async()=>null,
  chats:{},
  reply:async()=>{called=true;}
 });
 const result=await dispatch({method:'POST'},'/api/conversations/chat-1/reply',{});
 assert.equal(result.status,401);
 assert.equal(called,false);
});
test('wrong method and unknown suffix are rejected',async()=>{
 const dispatch=createCloudRoutes({requireSession:async()=>({userId:'user-1'}),chats:{},reply:async()=>{}});
 assert.equal((await dispatch({method:'GET'},'/api/conversations/chat-1/reply')).status,405);
 assert.equal((await dispatch({method:'POST'},'/api/conversations/chat-1/reply/extra')).status,404);
});
