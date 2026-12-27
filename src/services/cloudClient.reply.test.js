import test from 'node:test';
import assert from 'node:assert/strict';
import {createCloudClient} from './cloudClient.js';

test('cloud reply sends stable IDs and bearer token',async()=>{
 const original=globalThis.fetch;
 let seen;
 globalThis.fetch=async(url,options)=>{
  seen={url,options};
  return new Response(JSON.stringify({assistantMessage:{content:'hello'}}),{status:200,headers:{'Content-Type':'application/json'}});
 };
 try{
  const client=createCloudClient(async()=> 'test-token');
  const result=await client.reply('conversation','question',undefined,'user-id','assistant-id');
  assert.equal(seen.url,'/api/conversations/conversation/reply');
  assert.equal(seen.options.headers.Authorization,'Bearer test-token');
  assert.deepEqual(JSON.parse(seen.options.body),{content:'question',id:'user-id',assistantId:'assistant-id'});
  assert.equal(result.assistantMessage.content,'hello');
 }finally{globalThis.fetch=original;}
});
test('cloud reply requires authentication',async()=>{
 const client=createCloudClient(async()=>null);
 await assert.rejects(client.reply('conversation','question',undefined,'u','a'),/Sign in required/);
});
