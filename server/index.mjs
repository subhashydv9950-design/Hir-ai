import http from 'node:http';
import {createReadiness} from './readiness.mjs';
import {healthResponse} from './health.mjs';
import {chat,available,models} from './providers.mjs';
import {listAgents,prepareAgent} from './agents.mjs';
import {listSkills} from './skills.mjs';
import {createSessionGuard} from './session.mjs';
import {createTokenVerifier} from './tokenVerifier.mjs';
import {createJwksVerifier} from './jwksVerifier.mjs';
import {createCloudChats} from './cloudChats.mjs';
import {createCloudRoutes} from './cloudRoutes.mjs';
import {createCloudChatService} from './cloudChatService.mjs';
import {createCloudRateLimit} from './cloudRateLimit.mjs';
import {createCloudReplyLock} from './cloudReplyLock.mjs';
const env=process.env;
const configured=[env.DATABASE_URL,env.AUTH_PUBLIC_KEY||env.AUTH_JWKS_JSON,env.AUTH_ISSUER,env.AUTH_AUDIENCE];
if(configured.some(Boolean)&&!configured.every(Boolean))throw new Error('Incomplete cloud configuration');
let cloud=null;
let pool=null;
if(configured.every(Boolean)){
 const {Pool}=await import('pg');
 pool=new Pool({connectionString:env.DATABASE_URL,connectionTimeoutMillis:5000});
 if(env.AUTH_PUBLIC_KEY&&env.AUTH_JWKS_JSON)throw Error('Choose one verifier');
 const verifySession=env.AUTH_JWKS_JSON?createJwksVerifier({jwks:JSON.parse(env.AUTH_JWKS_JSON),issuer:env.AUTH_ISSUER,audience:env.AUTH_AUDIENCE}):createTokenVerifier({publicKey:env.AUTH_PUBLIC_KEY.replace(/\\n/g,'\n'),issuer:env.AUTH_ISSUER,audience:env.AUTH_AUDIENCE});
 const chats=createCloudChats(pool);
 const generateReply=createCloudChatService({chats,generate:messages=>chat(messages)});
 const lock=createCloudReplyLock(pool);
 const reply=(user,id,input)=>lock(user,id,()=>generateReply(user,id,input));
 cloud=createCloudRoutes({requireSession:createSessionGuard({verifySession}),chats,reply,consumeReply:createCloudRateLimit()});
}
const readiness=createReadiness(pool);
const port=Number(process.env.PORT||8787);
const server=http.createServer(async(req,res)=>{
 const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
 try{
 const pathname=new URL(req.url,'http://localhost').pathname;
 const health=healthResponse(req.method,pathname);
 if(health)return send(health.status,req.method==='HEAD'?null:health.data);
 const ready=await readiness(req.method,pathname);
 if(ready)return send(ready.status,req.method==='HEAD'?null:ready.data);
 if(pathname==='/api/conversations'||pathname.startsWith('/api/conversations/')){
 if(!cloud)return send(503,{error:'Cloud not configured'});
 let input;
 if(req.method==='POST'){
 let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>100000)return send(413,{error:'Request too large'});}
 try{input=JSON.parse(raw);}catch{return send(400,{error:'Invalid JSON'});}
 }
 const result=await cloud(req,pathname,input);return send(result.status,result.data);
 }
 if(req.method==='GET'&&req.url==='/api/providers')return send(200,{providers:available()});
 if(req.method==='GET'&&req.url==='/api/models')return send(200,{models:models()});
 if(req.method==='GET'&&req.url==='/api/agents')return send(200,{agents:listAgents()});
 if(req.method==='GET'&&req.url==='/api/skills')return send(200,{skills:listSkills()});
 if(req.method!=='POST'||req.url!=='/api/chat')return send(404,{error:'Not found'});
 let body='';for await(const chunk of req){body+=chunk;if(body.length>200000)return send(413,{error:'Request too large'});}
 let input;try{input=JSON.parse(body);}catch{return send(400,{error:'Invalid JSON'});}
 const agent=input?.agent||'general';const skills=input?.skills??[];
 const messages=prepareAgent(input?.messages,agent,skills);
 const result=await chat(messages,input?.provider,{model:input?.model});
 return send(200,{...result,agent,skills});
 }catch(error){return send(error.status||500,{error:error.status?error.message:'Server error'});}
});
let shuttingDown=false;
async function shutdown(){
 if(shuttingDown)return;
 shuttingDown=true;
 const timer=setTimeout(()=>process.exit(1),15000);
 timer.unref();
 try{
  await new Promise((resolve,reject)=>server.close(error=>error?reject(error):resolve()));
  if(pool)await pool.end();
  clearTimeout(timer);
 }catch(error){console.error('Shutdown failed',error);process.exitCode=1;clearTimeout(timer);}
}
process.once('SIGTERM',shutdown);
process.once('SIGINT',shutdown);
server.listen(port,'127.0.0.1',()=>console.log('Hir AI gateway on http://127.0.0.1:'+port));
