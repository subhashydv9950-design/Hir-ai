import test from 'node:test';
import assert from 'node:assert/strict';
import {createCloudClient} from './cloudClient.js';
import {createCloudRoutes} from '../../server/cloudRoutes.mjs';

test('cloud client and route agree on bearer auth and reply payload',async()=>{
 const original=globalThis.fetch;
 const chat='11111111-1111-4111-8111-111111111111';
 const userMessage='22222222-2222-4222-8222-222222222222';
 const assistant='33333333-3333-4333-8333-333333333333';
 const calls=[];
 const dispatch=createCloudRoutes({
  requireSession:async req=>req.headers.authorization==='Bearer valid'?{userId:'user-a'}:null,
  chats:{list:async user=>{calls.push(['list',user]);return [];}},
  reply:async(user,id,body)=>{calls.push(['reply',user,id,body]);return {assistantMessage:{id:body.assistantId,content:'Hello'}};}
 });
 globalThis.fetch=async(url,options)=>{
  const body=options.body?JSON.parse(options.body):undefined;
  const result=await dispatch({method:options.method,headers:{authorization:options.headers.Authorization}},url,body);
  return Response.json(result.data,{status:result.status});
 };
 try{
  const client=createCloudClient(async()=> 'valid');
  assert.deepEqual(await client.list(),{conversations:[]});
  const result=await client.reply(chat,'Hi',undefined,userMessage,assistant);
  assert.equal(result.assistantMessage.id,assistant);
  assert.deepEqual(calls,[['list','user-a'],['reply','user-a',chat,{content:'Hi',id:userMessage,assistantId:assistant}]]);
  const denied=createCloudClient(async()=> 'invalid');
  await assert.rejects(denied.list(),error=>error.status===401);
  assert.equal(calls.length,2);
 }finally{globalThis.fetch=original;}
});
