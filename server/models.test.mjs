import {test} from 'node:test';
import assert from 'node:assert/strict';
import {listModels,resolveModels} from './models.mjs';
test('catalog reports configured status',()=>{const items=listModels(['groq']);assert.equal(items.find(m=>m.provider==='groq').configured,true);assert.equal(items.find(m=>m.provider==='gemini').configured,false);});
test('automatic routing prioritizes free router',()=>{assert.deepEqual(resolveModels('auto',undefined,['groq','openrouter','gemini']).map(m=>m.provider),['openrouter','groq','gemini']);});
test('explicit model does not silently switch',()=>{assert.deepEqual(resolveModels('auto','gemini-2.5-flash',['gemini','groq']).map(m=>m.provider),['gemini']);assert.deepEqual(resolveModels('auto','gemini-2.5-flash',['groq']),[]);});
test('rejects invalid or incompatible model',()=>{assert.throws(()=>resolveModels('groq','gemini-2.5-flash',['groq']),{status:400});assert.throws(()=>resolveModels('auto','arbitrary-model',['groq']),{status:400});});
