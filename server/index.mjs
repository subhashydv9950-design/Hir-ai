import http from 'node:http';
import {chat,available,models} from './providers.mjs';
import {listAgents,prepareAgent} from './agents.mjs';
import {listSkills} from './skills.mjs';
const port=Number(process.env.PORT||8787);
const server=http.createServer(async(req,res)=>{
 const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
 try{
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
server.listen(port,'127.0.0.1',()=>console.log('Hir AI gateway on http://127.0.0.1:'+port));
