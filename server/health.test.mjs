import test from 'node:test';
import assert from 'node:assert/strict';
import {healthResponse} from './health.mjs';
test('liveness exposes only generic process status',()=>{
 assert.deepEqual(healthResponse('GET','/health'),{status:200,data:{status:'ok'}});
 assert.equal(healthResponse('HEAD','/health').status,200);
});
test('rejects unsupported methods and ignores unrelated routes',()=>{
 assert.equal(healthResponse('POST','/health').status,405);
 assert.equal(healthResponse('GET','/api/chat'),null);
});
