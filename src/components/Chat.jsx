import { useEffect, useState } from 'react';
import { ArrowLeft, Bot, Send, Plus, Trash2 } from 'lucide-react';

const KEY = 'hir-ai-chat-v1';
function read() { try { const data = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(data) ? data : []; } catch { return []; } }
function id() { return globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2); }
export default function Chat({ onBack }) {
  const [messages, setMessages] = useState(read);
  const [draft, setDraft] = useState('');
  const [provider, setProvider] = useState('auto');
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(messages)); } catch {} }, [messages]);
  function send(e) {
    e.preventDefault();
    const content = draft.trim(); if (!content) return;
    setMessages(m => [...m, {id:id(),role:'user',content}, {id:id(),role:'assistant',content:'Demo mode: AI gateway is not connected yet. No model response was generated.',status:'demo'}]);
    setDraft('');
  }
  return <main className="chat-page"><div className="chat-shell">
    <header className="chat-header"><button type="button" onClick={onBack}><ArrowLeft size={18}/> Workspace</button><b><Bot size={22}/> HIR AI Chat</b><button type="button" onClick={() => setMessages([])}><Plus size={18}/> New chat</button></header>
    <div className="chat-provider"><label htmlFor="provider">Provider</label><select id="provider" value={provider} onChange={e=>setProvider(e.target.value)}><option value="auto">Auto (free-first)</option><option value="gemini">Gemini (not connected)</option><option value="groq">Groq (not connected)</option><option value="openrouter">OpenRouter (not connected)</option><option value="ollama">Ollama (not connected)</option></select><small>Local demo · no API calls</small></div>
    <section className="chat-messages" aria-label="Conversation" aria-live="polite">{messages.length === 0 && <div className="chat-empty"><Bot size={40}/><h1>How can I help?</h1><p>Start a conversation in your HIR AI workspace.</p></div>}{messages.map(m=><article key={m.id} className={'chat-message '+m.role}><small>{m.role === 'user' ? 'You' : 'HIR AI · Demo'}</small><p>{m.content}</p></article>)}</section>
    <form className="chat-form" onSubmit={send}><label className="sr-only" htmlFor="chat-input">Message</label><textarea id="chat-input" rows="2" placeholder="Message HIR AI..." value={draft} onChange={e=>setDraft(e.target.value)} /><button type="submit" disabled={!draft.trim()}><Send size={19}/> Send</button></form>
    <button className="chat-clear" type="button" onClick={()=>setMessages([])}><Trash2 size={15}/> Clear conversation</button>
  </div></main>;
}
