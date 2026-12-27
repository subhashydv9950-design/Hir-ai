import test from 'node:test';
import assert from 'node:assert/strict';
import {createCloudClient} from './cloudClient.js';

test('cloud reply sends bearer token and stable message identifiers',async()=>{
 const original=globalThis.fetch;
 let request;
 globalThis.fetch=async(url,options)=>{
  request={url,options};
  return Response.json({assistantMessage:{content:'hello'}});
 };
 try{
  const result=await createCloudClient(async()=> 'test-token').reply('chat/1','hi',undefined,'user-id','assistant-id');
  assert.equal(request.url,'/api/conversations/chat%2F1/reply');
  assert.equal(request.options.method,'POST');
  assert.equal(request.options.headers.Authorization,'Bearer test-token');
  assert.deepEqual(JSON.parse(request.options.body),{content:'hi',id:'user-id',assistantId:'assistant-id'});
  assert.equal(result.assistantMessage.content,'hello');
 }finally{globalThis.fetch=original;}
});

test('cloud reply does not automatically retry ambiguous server failure',async()=>{
 const original=globalThis.fetch;
 let calls=0;
 globalThis.fetch=async()=>{calls++;return new Response('{}',{status:503});};
 try{
  await assert.rejects(createCloudClient(async()=> 'token').reply('chat','hi',undefined,'u','a'),{status:503});
  assert.equal(calls,1);
 }finally{globalThis.fetch=original;}
});

test('missing session token prevents network request',async()=>{
 const original=globalThis.fetch;
 let calls=0;
 globalThis.fetch=async()=>{calls++;throw new Error('Unexpected request');};
 try{
  await assert.rejects(createCloudClient(async()=>null).reply('chat','hi'),/Sign in required/);
  assert.equal(calls,0);
 }finally{globalThis.fetch=original;}
});
