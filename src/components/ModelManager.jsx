import {useEffect,useState} from 'react';
export default function ModelManager({provider,model,onChange}){
 const [items,setItems]=useState([]);const [error,setError]=useState('');
 useEffect(()=>{const c=new AbortController();fetch('/api/models',{signal:c.signal}).then(r=>{if(!r.ok)throw Error('Catalog unavailable');return r.json();}).then(d=>setItems(d.models)).catch(e=>{if(e.name!=='AbortError')setError(e.message);});return()=>c.abort();},[]);
 const choices=items.filter(m=>provider==='auto'||m.provider===provider);
 const selected=items.find(m=>m.id===model);
 return <fieldset><legend>AI model settings</legend>
 <label>Provider <select value={provider} onChange={e=>onChange(e.target.value,'')}><option value="auto">Automatic</option>{['gemini','groq','openrouter','ollama'].map(p=><option key={p}>{p}</option>)}</select></label>
 <label>Model <select value={model} onChange={e=>onChange(provider,e.target.value)}><option value="">Automatic fallback</option>{choices.map(m=><option key={m.id} value={m.id}>{m.name} ({m.configured?'configured':'not configured'})</option>)}</select></label>
 {selected&&<p>{selected.description}. {selected.pricing==='free-router'?'Free-router policy applies; availability and limits vary.':selected.pricing==='local'?'Runs locally if installed.':'Provider pricing and quotas apply.'}</p>}
 {error&&<p role="alert">{error}</p>}
 <small>Automatic mode prioritizes the configured free router; no free quota is guaranteed. Explicit models do not switch automatically.</small>
 </fieldset>;
}
