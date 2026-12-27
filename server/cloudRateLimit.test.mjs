import test from 'node:test';
import assert from 'node:assert/strict';
import {createCloudRateLimit} from './cloudRateLimit.mjs';
test('limits users independently and resets expired windows',()=>{
 let time=1000;
 const take=createCloudRateLimit({limit:2,windowMs:5000,now:()=>time});
 assert.equal(take('a').allowed,true);
 assert.equal(take('a').allowed,true);
 assert.deepEqual(take('a'),{allowed:false,retryAfter:5});
 assert.equal(take('b').allowed,true);
 time+=5000;
 assert.equal(take('a').allowed,true);
});
test('fails closed when active key capacity is reached',()=>{
 const take=createCloudRateLimit({maxKeys:1});
 assert.equal(take('a').allowed,true);
 assert.equal(take('b').allowed,false);
});
