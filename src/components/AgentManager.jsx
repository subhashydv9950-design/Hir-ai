import {useEffect,useState} from 'react';
export default function AgentManager({agent,onChange}){
 const [agents,setAgents]=useState([]);const [error,setError]=useState('');
 useEffect(()=>{const c=new AbortController();fetch('/api/agents',{signal:c.signal}).then(r=>{if(!r.ok)throw Error('Agent catalog unavailable');return r.json();}).then(d=>setAgents(d.agents)).catch(e=>{if(e.name!=='AbortError')setError(e.message);});return()=>c.abort();},[]);
 const selected=agents.find(a=>a.id===agent);
 return <fieldset><legend>AI Assistant</legend><label>Agent <select value={agent} onChange={e=>onChange(e.target.value)}><option value="general">General Assistant</option>{agents.filter(a=>a.id!=='general').map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></label>{selected&&<p>{selected.description}</p>}{error&&<p role="alert">{error}</p>}<small>Assistants use different instructions; they do not independently browse or execute tools.</small></fieldset>;
}
