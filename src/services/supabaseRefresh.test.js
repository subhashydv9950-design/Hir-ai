import test from 'node:test';
import assert from 'node:assert/strict';
import {createSupabaseAuthAdapter} from './supabaseAuth.js';
const response=(data,status=200)=>new Response(JSON.stringify(data),{status});
const fresh=(access,refresh,expires_at)=>({access_token:access,refresh_token:refresh,expires_at});
test('concurrent expired token requests share one refresh',async()=>{
 let calls=0,release;
 const gate=new Promise(resolve=>{release=resolve;});
 const adapter=createSupabaseAuthAdapter({url:'https://project.example',publishableKey:'public',fetcher:async(url,options)=>{
  calls++;
  if(calls===1)return response(fresh('old','old-refresh',1));
  assert.equal(String(url),'https://project.example/auth/v1/token?grant_type=refresh_token');
  assert.deepEqual(JSON.parse(options.body),{refresh_token:'old-refresh'});
  await gate;
  return response(fresh('new','new-refresh',Math.floor(Date.now()/1000)+3600));
 }});
 await adapter.signIn('user@example.com','password');
 const a=adapter.getAccessToken(),b=adapter.getAccessToken();
 release();
 assert.deepEqual(await Promise.all([a,b]),['new','new']);
 assert.equal(calls,2);
});
test('refresh failure clears session',async()=>{
 let calls=0;
 const adapter=createSupabaseAuthAdapter({url:'https://project.example',publishableKey:'public',fetcher:async()=>++calls===1?response(fresh('old','refresh',1)):response({},401)});
 await adapter.signIn('user@example.com','password');
 assert.equal(await adapter.getAccessToken(),null);
 assert.equal(await adapter.getAccessToken(),null);
 assert.equal(calls,2);
});
test('sign out during refresh cannot restore old session',async()=>{
 let calls=0,release;
 const gate=new Promise(resolve=>{release=resolve;});
 const adapter=createSupabaseAuthAdapter({url:'https://project.example',publishableKey:'public',fetcher:async(url)=>{
  calls++;
  if(calls===1)return response(fresh('old','refresh',1));
  if(String(url).includes('logout'))return response({});
  await gate;
  return response(fresh('new','new-refresh',Math.floor(Date.now()/1000)+3600));
 }});
 await adapter.signIn('user@example.com','password');
 const pending=adapter.getAccessToken();
 await adapter.signOut();
 release();
 assert.equal(await pending,null);
 assert.equal(await adapter.getAccessToken(),null);
});
