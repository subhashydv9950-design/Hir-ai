import {useEffect,useState} from 'react';
export default function SkillManager({agent,selected,onChange}){
 const [skills,setSkills]=useState([]);const [error,setError]=useState('');
 useEffect(()=>{const c=new AbortController();fetch('/api/skills',{signal:c.signal}).then(r=>{if(!r.ok)throw Error('Skill catalog unavailable');return r.json();}).then(d=>setSkills(d.skills)).catch(e=>{if(e.name!=='AbortError')setError(e.message);});return()=>c.abort();},[]);
 const choices=skills.filter(s=>s.agents.includes(agent));
 function toggle(id){if(selected.includes(id))onChange(selected.filter(x=>x!==id));else if(selected.length<3)onChange([...selected,id]);}
 return <fieldset><legend>Skills ({selected.length}/3)</legend>{choices.map(s=><label key={s.id}><input type="checkbox" checked={selected.includes(s.id)} disabled={selected.length>=3&&!selected.includes(s.id)} onChange={()=>toggle(s.id)}/> {s.name}<small> {s.description}</small></label>)}{error&&<p role="alert">{error}</p>}<small>Skills guide the response; they do not execute tools.</small></fieldset>;
}
