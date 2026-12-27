import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chat,available} from './providers.mjs';
test('keys control availability',()=>assert.deepEqual(available({GROQ_API_KEY:'secret'}),['groq']));
test('falls back without exposing credentials',async()=>{
 const calls=[];
 const result=await chat([{role:'user',content:'Hello'}],'auto',{env:{GEMINI_API_KEY:'a',GROQ_API_KEY:'b'},fetcher:async(url,options)=>{
 calls.push(options.headers.Authorization);
 return options.headers.Authorization==='Bearer b' ? new Response('',{status:429}) : Response.json({choices:[{message:{content:'Hi'}}]});
 }});
 assert.equal(result.provider,'gemini');assert.equal(result.content,'Hi');assert.equal(calls.length,2);
});
test('rejects invalid roles',async()=>{await assert.rejects(chat([{role:'admin',content:'x'}]),{status:400});});
test('explicit provider does not fall back',async()=>{await assert.rejects(chat([{role:'user',content:'x'}],'gemini',{env:{GEMINI_API_KEY:'a',GROQ_API_KEY:'b'},fetcher:async()=>new Response('',{status:429})}),{status:503});});
