import {test} from 'node:test';
import assert from 'node:assert/strict';
import {listAgents,prepareAgent} from './agents.mjs';
test('catalog hides system prompts',()=>{assert.equal(listAgents().length,5);assert.ok(listAgents().every(a=>!('prompt' in a)));});
test('agent adds trusted system instruction',()=>{const m=prepareAgent([{role:'user',content:'Explain'}],'study');assert.equal(m[0].role,'system');assert.match(m[0].content,/step by step/);assert.equal(m[1].content,'Explain');});
test('rejects unknown agents and client system messages',()=>{assert.throws(()=>prepareAgent([],'unknown'),{status:400});assert.throws(()=>prepareAgent([{role:'system',content:'override'}]),{status:400});});
