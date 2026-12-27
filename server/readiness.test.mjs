import test from 'node:test';
import assert from 'node:assert/strict';
import {createReadiness} from './readiness.mjs';
test('reports ready only after successful database probe',async()=>{
 const check=createReadiness({query:async sql=>{assert.equal(sql,'SELECT 1 AS ready');return {rows:[{ready:1}]};}});
 assert.deepEqual(await check('GET','/ready'),{status:200,data:{status:'ready'}});
});
test('fails closed without database or on database errors',async()=>{
 assert.equal((await createReadiness(null)('GET','/ready')).status,503);
 const check=createReadiness({query:async()=>{throw new Error('private connection detail');}});
 const result=await check('GET','/ready');
 assert.deepEqual(result,{status:503,data:{status:'not ready'}});
});
test('does not probe unrelated paths or unsupported methods',async()=>{
 let calls=0;
 const check=createReadiness({query:async()=>{calls++;}});
 assert.equal(await check('GET','/health'),null);
 assert.equal((await check('POST','/ready')).status,405);
 assert.equal(calls,0);
});
