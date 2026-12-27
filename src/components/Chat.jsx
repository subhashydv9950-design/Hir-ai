import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,Bot,Send,Plus,Trash2} from 'lucide-react';
import {load,save,makeId,newConversation,selectConversation,removeConversation,setMessages,renameConversation} from './chatStore.js';
import ModelManager from './ModelManager.jsx';
import AgentManager from './AgentManager.jsx';
import SkillManager from './SkillManager.jsx';
import AuthPanel from './AuthPanel.jsx';
import {resetCloudSession} from '../services/cloudSession.js';
import {createSupabaseAuthAdapter} from '../services/supabaseAuth.js';
const configuredAuth=import.meta.env.VITE_SUPABASE_URL&&import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?createSupabaseAuthAdapter({url:import.meta.env.VITE_SUPABASE_URL,publishableKey:import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}):null;
import {createCloudClient} from '../services/cloudClient.js';
import {uploadLocalConversation} from '../services/cloudSync.js';
export default function Chat({onBack,authAdapter=configuredAuth}){
 const [db,setDb]=useState(load);const [draft,setDraft]=useState('');const [busy,setBusy]=useState(false);const [error,setError]=useState('');const [storageError,setStorageError]=useState(false);const request=useRef(null);
 const [mode,setMode]=useState('local');const [signedIn,setSignedIn]=useState(false);const [cloudList,setCloudList]=useState([]);const [cloudMessages,setCloudMessages]=useState([]);const [cloudActive,setCloudActive]=useState(null);const [cloudBusy,setCloudBusy]=useState(false);const [cloudStatus,setCloudStatus]=useState('');
 const cloudEpoch=useRef(0);const cloudRequest=useRef(null);const cloudPending=useRef(null);const [cloudDraft,setCloudDraft]=useState('');const [cloudSending,setCloudSending]=useState(false);
 async function sendCloud(e){
 e.preventDefault();const content=cloudDraft.trim();if(!content||!cloudActive||!signedIn||cloudRequest.current)return;
 const id=cloudActive,epoch=cloudEpoch.current,controller=new AbortController();cloudRequest.current=controller;setCloudSending(true);setCloudStatus('');setCloudDraft('');
 const previous=cloudPending.current;
 const pending=previous?.id===id&&previous.content===content?previous:{id,content,messageId:crypto.randomUUID(),assistantId:crypto.randomUUID()};cloudPending.current=pending;
 const {messageId,assistantId}=pending;
 try{const client=createCloudClient(()=>authAdapter.getAccessToken());await client.reply(id,content,controller.signal,messageId,assistantId);const data=await client.messages(id,controller.signal);if(epoch===cloudEpoch.current&&!controller.signal.aborted)setCloudMessages(data.messages);if(cloudPending.current===pending)cloudPending.current=null;}
 catch(err){if(err.name!=='AbortError'&&epoch===cloudEpoch.current){setCloudDraft(content);setCloudStatus('Cloud reply failed. Refresh history before sending again.');}}
 finally{if(cloudRequest.current===controller){cloudRequest.current=null;setCloudSending(false);}}
 }
 const active=db.chats.find(c=>c.id===db.active)||db.chats[0];const messages=active?.messages||[];const provider=db.provider||'auto';
 useEffect(()=>{setStorageError(!save(db));},[db]);useEffect(()=>()=>{request.current?.abort();cloudRequest.current?.abort();},[]);
 async function refreshCloud(){
 if(!authAdapter)return;const epoch=cloudEpoch.current;setCloudBusy(true);
 try{const client=createCloudClient(()=>authAdapter.getAccessToken());const data=await client.list();if(epoch===cloudEpoch.current){setCloudList(data.conversations);setSignedIn(true);}}
 catch{if(epoch===cloudEpoch.current){setSignedIn(false);setCloudStatus('Cloud session unavailable. Local chat is still available.');}}
 finally{if(epoch===cloudEpoch.current)setCloudBusy(false);}
 }
 useEffect(()=>{if(!authAdapter)return;let alive=true;authAdapter.getAccessToken().then(token=>{if(alive&&token)refreshCloud();}).catch(()=>{});return()=>{alive=false;cloudEpoch.current++;};},[authAdapter]);
 async function createCloud(){const title=window.prompt('Cloud conversation title','New chat');if(!title?.trim())return;setCloudBusy(true);try{const client=createCloudClient(()=>authAdapter.getAccessToken());const data=await client.create(title.trim());await refreshCloud();await openCloud(data.conversation.id);}catch{setCloudStatus('Could not create conversation.');}finally{setCloudBusy(false);}}
 async function deleteCloud(id){if(!window.confirm('Delete this cloud conversation permanently?'))return;setCloudBusy(true);try{const client=createCloudClient(()=>authAdapter.getAccessToken());await client.remove(id);if(cloudActive===id){setCloudActive(null);setCloudMessages([]);}await refreshCloud();}catch{setCloudStatus('Could not delete conversation.');}finally{setCloudBusy(false);}}
 async function signOut(){resetCloudSession({epoch:cloudEpoch,request:cloudRequest,pending:cloudPending});setCloudDraft('');setCloudStatus('');setSignedIn(false);setMode('local');setCloudList([]);setCloudMessages([]);setCloudActive(null);try{await authAdapter?.signOut();}catch{setCloudStatus('Local sign-out completed.');}}
 async function openCloud(id){if(cloudRequest.current)return;const epoch=++cloudEpoch.current;setCloudBusy(true);try{const client=createCloudClient(()=>authAdapter.getAccessToken());const data=await client.messages(id);if(epoch===cloudEpoch.current){setCloudActive(id);setCloudMessages(data.messages);if(cloudPending.current?.id!==id)cloudPending.current=null;}}catch{if(epoch===cloudEpoch.current)setCloudStatus('Could not load cloud messages.');}finally{if(epoch===cloudEpoch.current)setCloudBusy(false);}}
 async function syncLocal(){if(!active||!window.confirm('Upload user messages from this local conversation to cloud?'))return;const epoch=cloudEpoch.current;setCloudBusy(true);try{const result=await uploadLocalConversation(createCloudClient(()=>authAdapter.getAccessToken()),active);if(epoch===cloudEpoch.current){setCloudStatus(result.complete?'Upload completed.':'Upload incomplete. Check cloud history before retrying.');await refreshCloud();}}catch{if(epoch===cloudEpoch.current)setCloudStatus('Upload failed.');}finally{if(epoch===cloudEpoch.current)setCloudBusy(false);}}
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
 <section aria-label="Chat storage">
 <h2>Storage</h2><button type="button" aria-pressed={mode==='local'} onClick={()=>{cloudRequest.current?.abort();setMode('local');}}>Local chat</button>
 <button type="button" aria-pressed={mode==='cloud'} onClick={()=>{setMode('cloud');if(signedIn)refreshCloud();}}>Cloud history</button>
 {!signedIn&&<AuthPanel adapter={authAdapter} onAuthenticated={refreshCloud}/>}
 {signedIn&&<><button type="button" disabled={cloudBusy} onClick={refreshCloud}>Refresh cloud</button><button type="button" disabled={cloudBusy||!active?.messages?.length} onClick={syncLocal}>Upload current local chat</button><button type="button" onClick={signOut}>Sign out</button></>}
 {cloudStatus&&<p role="status">{cloudStatus}</p>}
 {mode==='cloud'&&<section aria-label="Cloud history"><h3>Cloud conversations</h3>{signedIn&&<button type="button" disabled={cloudBusy} onClick={createCloud}>New cloud conversation</button>}{cloudList.map(chat=><div key={chat.id}><button type="button" disabled={cloudBusy} onClick={()=>openCloud(chat.id)}>{chat.title}</button><button type="button" disabled={cloudBusy} aria-label={'Delete cloud '+chat.title} onClick={()=>deleteCloud(chat.id)}>Delete</button></div>)}{cloudActive&&cloudMessages.map(m=><article key={m.id}><small>{m.role}</small><p>{m.content}</p></article>)}{cloudActive&&signedIn&&<form className="chat-form" onSubmit={sendCloud}><label className="sr-only" htmlFor="cloud-input">Cloud message</label><textarea id="cloud-input" rows="2" value={cloudDraft} onChange={e=>setCloudDraft(e.target.value)} placeholder="Message HIR AI cloud..."/><button type="submit" disabled={!cloudDraft.trim()||cloudSending||cloudBusy}><Send size={19}/> Send cloud message</button>{cloudSending&&<p role="status">HIR AI is responding…</p>}</form>}</section>}
 </section>
 {mode==='local'&&<><nav aria-label="Conversations"><h2>Conversations</h2>{db.chats.map(c=><div key={c.id}><button type="button" aria-current={c.id===active?.id?'page':undefined} onClick={()=>choose(c.id)}>{c.title}</button><button type="button" aria-label={'Rename '+c.title} onClick={()=>{const t=window.prompt('Conversation title',c.title);if(t!==null)setDb(s=>renameConversation(s,c.id,t));}}>Rename</button><button type="button" aria-label={'Delete '+c.title} onClick={()=>{if(window.confirm('Delete this conversation?'))remove(c.id);}}><Trash2 size={15}/></button></div>)}</nav>
 <AgentManager agent={db.agent||'general'} onChange={agent=>setDb(s=>({...s,agent,skills:[]}))}/>
 <SkillManager agent={db.agent||'general'} selected={db.skills||[]} onChange={skills=>setDb(s=>({...s,skills}))}/>
 <ModelManager provider={provider} model={db.model||''} onChange={(p,m)=>setDb(s=>({...s,provider:p,model:m}))}/>
 {storageError&&<p role="alert">Conversation changes could not be saved on this device.</p>}
 <section className="chat-messages" aria-label="Conversation" aria-live="polite">{!messages.length&&<div className="chat-empty"><Bot size={40}/><h1>How can I help?</h1><p>Start a conversation in your HIR AI workspace.</p></div>}{messages.map(m=><article key={m.id} className={'chat-message '+m.role}><small>{m.role==='user'?'You':'HIR AI'+((m.agent?' · '+m.agent:'')+(m.model?' · '+m.model:m.provider?' · '+m.provider:''))}</small><p>{m.content}</p></article>)}{busy&&<p role="status">Thinking…</p>}{error&&<p role="alert">{error}</p>}</section>
 {mode==='local'&&<form className="chat-form" onSubmit={send}><label className="sr-only" htmlFor="chat-input">Message</label><textarea id="chat-input" rows="2" placeholder="Message HIR AI..." value={draft} onChange={e=>setDraft(e.target.value)}/><button type="submit" disabled={!draft.trim()||busy}><Send size={19}/> Send</button></form>}
 <button className="chat-clear" type="button" onClick={clear}><Trash2 size={15}/> Clear current conversation</button></>}
 </div></main>;
}
