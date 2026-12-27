export const KEY='hir-ai-conversations-v2';
export const LEGACY='hir-ai-chat-v1';
export const makeId=()=>globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+Math.random().toString(36).slice(2);
export const emptyChat=()=>({id:makeId(),title:'New chat',messages:[],updatedAt:Date.now()});
export function load(storage=localStorage){
 try{
  const raw=storage.getItem(KEY);
  if(raw){const data=JSON.parse(raw);if(data.version===2&&Array.isArray(data.chats))return data;}
  const old=JSON.parse(storage.getItem(LEGACY)||'[]');
  if(Array.isArray(old)&&old.length){const c=emptyChat();c.title=old.find(m=>m.role==='user')?.content?.slice(0,60)||'Imported chat';c.messages=old.filter(m=>m.role==='user'||m.role==='assistant');return {version:2,chats:[c],active:c.id,provider:'auto'};}
 }catch{}
 const c=emptyChat();return {version:2,chats:[c],active:c.id,provider:'auto'};
}
export function save(state,storage=localStorage){try{storage.setItem(KEY,JSON.stringify(state));return true;}catch{return false;}}
export function newConversation(state){const c=emptyChat();return {...state,chats:[c,...state.chats],active:c.id};}
export function selectConversation(state,id){return state.chats.some(c=>c.id===id)?{...state,active:id}:state;}
export function removeConversation(state,id){const chats=state.chats.filter(c=>c.id!==id);if(!chats.length){const c=emptyChat();return {...state,chats:[c],active:c.id};}return {...state,chats,active:state.active===id?chats[0].id:state.active};}
export function updateConversation(state,id,fn){return {...state,chats:state.chats.map(c=>c.id===id?fn(c):c)};}
export function setMessages(state,id,messages){return updateConversation(state,id,c=>({...c,messages,title:c.title==='New chat'?(messages.find(m=>m.role==='user')?.content?.slice(0,60)||c.title):c.title,updatedAt:Date.now()}));}
export function renameConversation(state,id,title){const t=title.trim().slice(0,80);return t?updateConversation(state,id,c=>({...c,title:t})):state;}
