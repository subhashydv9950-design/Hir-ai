import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {setTimeout as delay} from 'node:timers/promises';

test('running gateway serves health and protects unconfigured cloud routes',{timeout:15000},async()=>{
 const probe=createServer();
 await new Promise((resolve,reject)=>probe.once('error',reject).listen(0,'127.0.0.1',resolve));
 const port=probe.address().port;
 await new Promise((resolve,reject)=>probe.close(error=>error?reject(error):resolve()));
 const env={...process.env,PORT:String(port)};
 for(const key of ['DATABASE_URL','AUTH_PUBLIC_KEY','AUTH_JWKS_JSON','AUTH_ISSUER','AUTH_AUDIENCE'])delete env[key];
 const child=spawn(process.execPath,['server/index.mjs'],{env,stdio:['ignore','ignore','pipe']});
 let stderr='';
 child.stderr.on('data',chunk=>{stderr+=chunk;});
 const base='http://127.0.0.1:'+port;
 try{
  let response;
  for(let i=0;i<60;i++){
   if(child.exitCode!==null)throw new Error('Gateway exited: '+stderr);
   try{response=await fetch(base+'/health',{signal:AbortSignal.timeout(500)});break;}
   catch{await delay(100);}
  }
  assert.ok(response,'Gateway did not start');
  assert.equal(response.status,200);
  assert.equal((await fetch(base+'/ready')).status,503);
  assert.equal((await fetch(base+'/api/conversations')).status,503);
  assert.equal((await fetch(base+'/api/models')).status,200);
 }finally{
  if(child.exitCode===null){
   const exited=new Promise(resolve=>child.once('exit',resolve));
   child.kill('SIGTERM');
   const timer=setTimeout(()=>child.kill('SIGKILL'),2000);
   await exited;
   clearTimeout(timer);
  }
 }
});
