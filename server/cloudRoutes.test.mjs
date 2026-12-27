import test from 'node:test';
import assert from 'node:assert/strict';
import {createCloudRoutes} from './cloudRoutes.mjs';
const id='123e4567-e89b-42d3-a456-426614174000';
test('unauthenticated requests cannot access chats',async()=>{
 let called=false;
 const dispatch=createCloudRoutes({requireSession:async()=>null,chats:{list:()=>{called=true;}}});
 const result=await dispatch({method:'GET'},'/api/conversations');
 assert.equal(result.status,401);assert.equal(called,false);
});
test('verified identity is passed to repository',async()=>{
 let owner;
 const dispatch=createCloudRoutes({requireSession:async()=>({userId:id}),chats:{list:async user=>{owner=user;return []}}});
 const result=await dispatch({method:'GET'},'/api/conversations');
 assert.equal(result.status,200);assert.equal(owner,id);
});
test('client cannot set assistant message role',async()=>{
 let role;
 const dispatch=createCloudRoutes({requireSession:async()=>({userId:id}),chats:{addMessage:async(u,c,r)=>{role=r;return {}}}});
 await dispatch({method:'POST'},'/api/conversations/'+id+'/messages',{role:'assistant',content:'hello'});
 assert.equal(role,'user');
});
