import test from 'node:test';
import assert from 'node:assert/strict';
import {Readable} from 'node:stream';
import {readJson} from './requestJson.mjs';
const req=(chunks,headers={'content-type':'application/json'})=>Object.assign(Readable.from(chunks),{headers});
test('accepts UTF-8 JSON object and counts bytes',async()=>{
 assert.deepEqual(await readJson(req(['{"a":"é"}']),10),{a:'é'});
 await assert.rejects(readJson(req(['{"a":"é"}']),9),{status:413});
});
test('rejects invalid media, JSON, shape and declared length',async()=>{
 await assert.rejects(readJson(req(['{}'],{}),10),{status:415});
 await assert.rejects(readJson(req(['[]']),10),{status:400});
 await assert.rejects(readJson(req(['{']),10),{status:400});
 await assert.rejects(readJson(req(['{}'],{'content-type':'application/json','content-length':'99'}),10),{status:413});
});
test('rejects malformed UTF-8',async()=>{
 await assert.rejects(readJson(req([Buffer.from([0xff])]),10),{status:400});
});
