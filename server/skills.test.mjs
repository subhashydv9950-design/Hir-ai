import {test} from 'node:test';
import assert from 'node:assert/strict';
import {listSkills,skillInstructions} from './skills.mjs';
import {prepareAgent} from './agents.mjs';
test('filters skills by agent',()=>{assert.ok(listSkills('coding').some(s=>s.id==='code-review'));assert.ok(!listSkills('study').some(s=>s.id==='code-review'));});
test('composes trusted instructions',()=>{const m=prepareAgent([{role:'user',content:'Explain'}],'study',['practice']);assert.match(m[0].content,/practice questions/);});
test('rejects incompatible unknown duplicate and excess skills',()=>{assert.throws(()=>skillInstructions(['code-review'],'study'),{status:400});assert.throws(()=>skillInstructions(['unknown'],'general'),{status:400});assert.throws(()=>skillInstructions(['summarize','summarize'],'general'),{status:400});assert.throws(()=>skillInstructions(['step-by-step','summarize','practice','rewrite'],'general'),{status:400});});
