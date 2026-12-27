import test from 'node:test';
import assert from 'node:assert/strict';
import {withProviderDeadline} from './providerDeadline.mjs';
test('returns completed work',async()=>{
 assert.equal(await withProviderDeadline(async()=>42),42);
});
test('timeout aborts provider signal and returns 504',async()=>{
 let signal;
 await assert.rejects(withProviderDeadline(s=>{signal=s;return new Promise(()=>{});},{timeoutMs:10}),{status:504});
 assert.equal(signal.aborted,true);
});
test('rejects invalid timeout',async()=>{
 await assert.rejects(withProviderDeadline(async()=>1,{timeoutMs:0}),TypeError);
});
