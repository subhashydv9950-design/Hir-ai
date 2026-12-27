import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Bot, Send, Plus, Trash2 } from 'lucide-react';
const KEY='hir-ai-chat-v1';
function read(){try{const d=JSON.parse(localStorage.getItem(KEY));return Array.isArray(d)?d:[];}catch{return [];}}
function id(){return globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+Math.random().toString(36).slice(2);}
export default function Chat({onBack}){
 const [messages,setMessages]=useState(read);
 const [draft,setDraft]=useState('');
 const [provider,setProvider]=useState('auto');
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const request=useRef(null);
 useEffect(()=>{try{localStorage.setItem(KEY,JSON.stringify(messages));}catch{}},[messages]);
 useEffect(()=>()=>request.current?.abort(),[]);
 function clear(){request.current?.abort();request.current=null;setBusy(false);setMessages([]);setError('');}
 async function send(e){
  e.preventDefault();const content=draft.trim();if(!content||busy)return;
  const history=[...messages.filter(m=>m.role==='user'||m.role==='assistant'),{id:id(),role:'user',content}];
  setMessages(history);setDraft('');setError('');setBusy(true);
  const controller=new AbortController();request.current=controller;
  try{
   const response=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({provider,messages:history.slice(-20).map(({role,content})=>({role,content}))}),signal:controller.signal});
   const data=await response.json();if(!response.ok)throw new Error(data.error||'Request failed');
   if(typeof data.content!=='string')throw new Error('Invalid gateway response');
   if(request.current===controller)setMessages(m=>[...m,{id:id(),role:'assistant',content:data.content,provider:data.provider}]);
  }catch(err){if(err.name!=='AbortError'&&request.current===controller)setError('AI unavailable: '+err.message);}
  finally{if(request.current===controller){request.current=null;setBusy(false);}}
 }
 return <main className="chat-page"><div className="chat-shell">
 <header className="chat-header"><button type="button" onClick={onBack}><ArrowLeft size={18}/> Workspace</button><b><Bot size={22}/> HIR AI Chat</b><button type="button" onClick={clear}><Plus size={18}/> New chat</button></header>
 <div className="chat-provider"><label htmlFor="provider">Provider</label><select id="provider" value={provider} onChange={e=>setProvider(e.target.value)}><option value="auto">Auto</option><option value="gemini">Gemini</option><option value="groq">Groq</option><option value="openrouter">OpenRouter</option><option value="ollama">Ollama</option></select><small>Local gateway · provider keys stay on server</small></div>
 <section className="chat-messages" aria-label="Conversation" aria-live="polite">{!messages.length&&<div className="chat-empty"><Bot size={40}/><h1>How can I help?</h1><p>Start a conversation in your HIR AI workspace.</p></div>}{messages.map(m=><article key={m.id} className={'chat-message '+m.role}><small>{m.role==='user'?'You':'HIR AI'+(m.provider?' · '+m.provider:'')}</small><p>{m.content}</p></article>)}{busy&&<p role="status">Thinking…</p>}{error&&<p role="alert">{error}</p>}</section>
 <form className="chat-form" onSubmit={send}><label className="sr-only" htmlFor="chat-input">Message</label><textarea id="chat-input" rows="2" placeholder="Message HIR AI..." value={draft} onChange={e=>setDraft(e.target.value)}/><button type="submit" disabled={!draft.trim()||busy}><Send size={19}/> Send</button></form>
 <button className="chat-clear" type="button" onClick={clear}><Trash2 size={15}/> Clear conversation</button>
 </div></main>;
}
