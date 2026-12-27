import test from 'node:test';
import assert from 'node:assert/strict';
import {createCloudClient} from './cloudClient.js';
test('retries transient read failure',async()=>{
 const original=globalThis.fetch;let calls=0;
 globalThis.fetch=async()=>{calls++;return calls===1?new Response('{}',{status:503}):Response.json({conversations:[]});};
 try{const result=await createCloudClient(async()=> 'token').list();assert.equal(calls,2);assert.deepEqual(result.conversations,[]);}
 finally{globalThis.fetch=original;}
});
test('does not retry unauthorized response',async()=>{
 const original=globalThis.fetch;let calls=0;
 globalThis.fetch=async()=>{calls++;return new Response('{}',{status:401});};
 try{await assert.rejects(createCloudClient(async()=> 'token').list(),{status:401});assert.equal(calls,1);}
 finally{globalThis.fetch=original;}
});
