import {withProviderDeadline} from './providerDeadline.mjs';
import {resolveModels,listModels} from './models.mjs';
const configs={
 gemini:{url:'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',key:'GEMINI_API_KEY'},
 groq:{url:'https://api.groq.com/openai/v1/chat/completions',key:'GROQ_API_KEY'},
 openrouter:{url:'https://openrouter.ai/api/v1/chat/completions',key:'OPENROUTER_API_KEY'},
 ollama:{url:'http://127.0.0.1:11434/v1/chat/completions'}
};
export function available(env=process.env){return Object.keys(configs).filter(n=>n==='ollama'?env.OLLAMA_ENABLED==='true':Boolean(env[configs[n].key]));}
export function models(env=process.env){return listModels(available(env));}
async function runChat(messages,provider='auto',{env=process.env,fetcher=fetch,model,signal}={}){
 if(!Array.isArray(messages)||!messages.length||messages.length>50||messages.some(m=>!['user','assistant','system'].includes(m.role)||typeof m.content!=='string'||!m.content.trim()||m.content.length>12000))throw Object.assign(new Error('Invalid messages'),{status:400});
 const candidates=resolveModels(provider,model,available(env));
 if(!candidates.length)throw Object.assign(new Error('No configured model'),{status:503});
 for(const selected of candidates){const name=selected.provider;const c=configs[name];
 try{
 const response=await fetcher(c.url,{method:'POST',headers:{'Content-Type':'application/json',...(c.key?{Authorization:'Bearer '+env[c.key]}:{})},body:JSON.stringify({model:selected.id,messages}),signal});
 if(!response.ok){if([401,403,408,429].includes(response.status)||response.status>=500)continue;throw Object.assign(new Error('Provider rejected request'),{status:400});}
 const data=await response.json();const content=data.choices?.[0]?.message?.content;
 if(typeof content==='string'&&content.trim())return {content,provider:name,model:data.model||selected.id};
 }catch(error){if(signal.aborted)throw error;if(error.status===400)throw error;}
 }
 throw Object.assign(new Error('AI models unavailable. Please retry later.'),{status:503});
}

export async function chat(messages,provider='auto',options={}){
 return withProviderDeadline(signal=>runChat(messages,provider,{...options,signal}),{timeoutMs:options.timeoutMs??25000});
}
