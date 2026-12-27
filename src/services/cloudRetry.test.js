import test from 'node:test';
import assert from 'node:assert/strict';
import {retryIdempotent} from './cloudRetry.js';
test('retries transient failure',async()=>{
 let calls=0;
 const result=await retryIdempotent(async()=>{calls++;if(calls===1)throw Object.assign(Error('temporary'),{transient:true});return 'ok';});
 assert.equal(result,'ok');assert.equal(calls,2);
});
test('does not retry permanent failure',async()=>{
 let calls=0;
 await assert.rejects(retryIdempotent(async()=>{calls++;throw Error('permanent');}));
 assert.equal(calls,1);
});
test('does not start when cancelled',async()=>{
 const controller=new AbortController();controller.abort();
 await assert.rejects(retryIdempotent(()=>{throw Error('unexpected');},{signal:controller.signal}),{name:'AbortError'});
});
test('stops after bounded attempts',async()=>{
 let calls=0;
 await assert.rejects(retryIdempotent(()=>{calls++;throw Object.assign(Error('temporary'),{transient:true});},{attempts:3}));
 assert.equal(calls,3);
});
