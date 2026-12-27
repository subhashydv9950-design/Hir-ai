import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,Bot,Send,Plus,Trash2} from 'lucide-react';
import {load,save,makeId,newConversation,selectConversation,removeConversation,setMessages,renameConversation} from './chatStore.js';
import ModelManager from './ModelManager.jsx';
import AgentManager from './AgentManager.jsx';
import SkillManager from './SkillManager.jsx';
export default function Chat({onBack}){
 const [db,setDb]=useState(load);const [draft,setDraft]=useState('');const [busy,setBusy]=useState(false);const [error,setError]=useState('');const [storageError,setStorageError]=useState(false);const request=useRef(null);
 const active=db.chats.find(c=>c.id===db.active)||db.chats[0];const messages=active?.messages||[];const provider=db.provider||'auto';
 useEffect(()=>{setStorageError(!save(db));},[db]);useEffect(()=>()=>request.current?.abort(),[]);
 function cancel(){request.current?.abort();request.current=null;setBusy(false);setError('');}
 function create(){cancel();setDb(newConversation);setDraft('');}
 function choose(id){cancel();setDb(s=>selectConversation(s,id));setDraft('');}
 function remove(id){cancel();setDb(s=>removeConversation(s,id));setDraft('');}
 function clear(){cancel();setDb(s=>setMessages(s,s.active,[]));}
 async function send(e){
 e.preventDefault();const content=draft.trim();if(!content||busy||!active)return;
 const chatId=active.id;const history=[...messages.filter(m=>m.role==='user'||m.role==='assistant'),{id:makeId(),role:'user',content}];
 setDb(s=>setMessages(s,chatId,history));setDraft('');setError('');setBusy(true);const controller=new AbortController();request.current=controller;
 try{const response=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({provider,agent:db.agent||'general',skills:db.skills||[],...(db.model?{model:db.model}:{}),messages:history.slice(-20).map(({role,content})=>({role,content}))}),signal:controller.signal});const data=await response.json();if(!response.ok)throw new Error(data.error||'Request failed');if(typeof data.content!=='string')throw new Error('Invalid gateway response');if(request.current===controller)setDb(s=>{const c=s.chats.find(c=>c.id===chatId);return c?setMessages(s,chatId,[...c.messages,{id:makeId(),role:'assistant',content:data.content,provider:data.provider,model:data.model,agent:data.agent,skills:data.skills}]):s;});}
 catch(err){if(err.name!=='AbortError'&&request.current===controller)setError('AI unavailable: '+err.message);}
 finally{if(request.current===controller){request.current=null;setBusy(false);}}
 }
 return <main className="chat-page"><div className="chat-shell">
 <header className="chat-header"><button type="button" onClick={onBack}><ArrowLeft size={18}/> Workspace</button><b><Bot size={22}/> HIR AI Chat</b><button type="button" onClick={create}><Plus size={18}/> New chat</button></header>
 <nav aria-label="Conversations"><h2>Conversations</h2>{db.chats.map(c=><div key={c.id}><button type="button" aria-current={c.id===active?.id?'page':undefined} onClick={()=>choose(c.id)}>{c.title}</button><button type="button" aria-label={'Rename '+c.title} onClick={()=>{const t=window.prompt('Conversation title',c.title);if(t!==null)setDb(s=>renameConversation(s,c.id,t));}}>Rename</button><button type="button" aria-label={'Delete '+c.title} onClick={()=>{if(window.confirm('Delete this conversation?'))remove(c.id);}}><Trash2 size={15}/></button></div>)}</nav>
 <AgentManager agent={db.agent||'general'} onChange={agent=>setDb(s=>({...s,agent,skills:[]}))}/>
 <SkillManager agent={db.agent||'general'} selected={db.skills||[]} onChange={skills=>setDb(s=>({...s,skills}))}/>
 <ModelManager provider={provider} model={db.model||''} onChange={(p,m)=>setDb(s=>({...s,provider:p,model:m}))}/>
 {storageError&&<p role="alert">Conversation changes could not be saved on this device.</p>}
 <section className="chat-messages" aria-label="Conversation" aria-live="polite">{!messages.length&&<div className="chat-empty"><Bot size={40}/><h1>How can I help?</h1><p>Start a conversation in your HIR AI workspace.</p></div>}{messages.map(m=><article key={m.id} className={'chat-message '+m.role}><small>{m.role==='user'?'You':'HIR AI'+((m.agent?' · '+m.agent:'')+(m.model?' · '+m.model:m.provider?' · '+m.provider:''))}</small><p>{m.content}</p></article>)}{busy&&<p role="status">Thinking…</p>}{error&&<p role="alert">{error}</p>}</section>
 <form className="chat-form" onSubmit={send}><label className="sr-only" htmlFor="chat-input">Message</label><textarea id="chat-input" rows="2" placeholder="Message HIR AI..." value={draft} onChange={e=>setDraft(e.target.value)}/><button type="submit" disabled={!draft.trim()||busy}><Send size={19}/> Send</button></form>
 <button className="chat-clear" type="button" onClick={clear}><Trash2 size={15}/> Clear current conversation</button>
 </div></main>;
}
