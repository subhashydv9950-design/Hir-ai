import test from 'node:test';
import assert from 'node:assert/strict';
import {createSupabaseAuthAdapter} from './supabaseAuth.js';

const session={access_token:'access',refresh_token:'refresh',expires_at:Math.floor(Date.now()/1000)+3600};
const response=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});
test('sign in sends credentials to auth endpoint and exposes access token',async()=>{
 let request;
 const adapter=createSupabaseAuthAdapter({url:'https://project.example',publishableKey:'public',fetcher:async(url,options)=>{request={url:String(url),options};return response(session);}});
 await adapter.signIn('user@example.com','password');
 assert.equal(request.url,'https://project.example/auth/v1/token?grant_type=password');
 assert.equal(request.options.headers.apikey,'public');
 assert.deepEqual(JSON.parse(request.options.body),{email:'user@example.com',password:'password'});
 assert.equal(await adapter.getAccessToken(),'access');
});
test('failed login clears prior session',async()=>{
 let count=0;
 const adapter=createSupabaseAuthAdapter({url:'https://project.example',publishableKey:'public',fetcher:async()=>++count===1?response(session):response({},401)});
 await adapter.signIn('user@example.com','first');
 await assert.rejects(adapter.signIn('user@example.com','wrong'));
 assert.equal(await adapter.getAccessToken(),null);
});
test('logout clears memory and sends bearer token',async()=>{
 const requests=[];
 const adapter=createSupabaseAuthAdapter({url:'https://project.example',publishableKey:'public',fetcher:async(url,options)=>{requests.push({url:String(url),options});return response(session);}});
 await adapter.signIn('user@example.com','password');
 await adapter.signOut();
 assert.equal(await adapter.getAccessToken(),null);
 assert.equal(requests[1].url,'https://project.example/auth/v1/logout');
 assert.equal(requests[1].options.headers.Authorization,'Bearer access');
});
test('insecure auth URL is rejected',()=>{
 assert.throws(()=>createSupabaseAuthAdapter({url:'http://project.example',publishableKey:'public'}));
});

test('concurrent token refresh shares one request and rotates session',async()=>{
 let calls=0;
 const adapter=createSupabaseAuthAdapter({url:'https://project.example',publishableKey:'public',fetcher:async(url)=>{
  calls++;
  if(String(url).includes('grant_type=refresh_token')){
   await Promise.resolve();
   return response({...session,access_token:'new-access',refresh_token:'new-refresh'});
  }
  return response({...session,expires_at:1});
 }});
 await adapter.signIn('user@example.com','password');
 assert.deepEqual(await Promise.all([adapter.getAccessToken(),adapter.getAccessToken()]),['new-access','new-access']);
 assert.equal(calls,2);
});
test('failed token refresh clears session',async()=>{
 const adapter=createSupabaseAuthAdapter({url:'https://project.example',publishableKey:'public',fetcher:async(url)=>String(url).includes('grant_type=refresh_token')?response({},401):response({...session,expires_at:1})});
 await adapter.signIn('user@example.com','password');
 assert.equal(await adapter.getAccessToken(),null);
 assert.equal(await adapter.getAccessToken(),null);
});
