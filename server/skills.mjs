const skills=[
 {id:'step-by-step',name:'Step by step',description:'Explain the solution in clear stages',instruction:'Break the answer into clear stages and explain the reasoning at a useful level.',agents:['general','study','coding']},
 {id:'summarize',name:'Summarize',description:'Condense supplied material',instruction:'Summarize the supplied material accurately. Separate main points from uncertainty.',agents:['general','research','study']},
 {id:'practice',name:'Practice questions',description:'Create exercises with answers',instruction:'Create relevant practice questions and provide answers or explanations.',agents:['study','general']},
 {id:'code-review',name:'Code review',description:'Review supplied code',instruction:'Review supplied code for correctness, readability and potential bugs. Distinguish observations from unverified assumptions.',agents:['coding']},
 {id:'rewrite',name:'Rewrite',description:'Improve clarity and style',instruction:'Rewrite the supplied text clearly while preserving its meaning.',agents:['creative','general']}
];
const fail=message=>{throw Object.assign(new Error(message),{status:400});};
export function listSkills(agent){return skills.filter(s=>!agent||s.agents.includes(agent)).map(({id,name,description,agents})=>({id,name,description,agents}));}
export function skillInstructions(ids=[],agent='general'){
 if(!Array.isArray(ids)||ids.length>3||new Set(ids).size!==ids.length)fail('Select up to three distinct skills');
 return ids.map(id=>{const s=skills.find(x=>x.id===id);if(!s||!s.agents.includes(agent))fail('Unknown or incompatible skill');return s.instruction;});
}
