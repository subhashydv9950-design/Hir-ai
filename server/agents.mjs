import {skillInstructions} from './skills.mjs';
const agents=[
 {id:'general',name:'General Assistant',description:'Everyday questions and explanations',prompt:'Be a helpful general assistant. Be clear and honest.'},
 {id:'research',name:'Research Assistant',description:'Analyze supplied sources and explain evidence',prompt:'Help analyze supplied sources. Distinguish facts, assumptions and uncertainty. Do not claim to have browsed or verified sources you cannot access.'},
 {id:'coding',name:'Coding Assistant',description:'Explain code, debugging and software design',prompt:'Help explain and improve software. Give clear examples and distinguish untested code from verified results.'},
 {id:'study',name:'Study Assistant',description:'Lessons, practice questions and explanations',prompt:'Teach step by step at the learner’s level. Use examples and check assumptions.'},
 {id:'creative',name:'Creative Assistant',description:'Brainstorming, writing and original ideas',prompt:'Help create original writing and ideas. Follow the requested style and avoid falsely attributing sources.'}
];
export function listAgents(){return agents.map(({id,name,description})=>({id,name,description}));}
export function prepareAgent(messages,agent='general',skills=[]){
 const selected=agents.find(a=>a.id===agent);
 if(!selected)throw Object.assign(new Error('Unknown agent'),{status:400});
 if(!Array.isArray(messages)||messages.some(m=>!['user','assistant'].includes(m.role)))throw Object.assign(new Error('Invalid agent messages'),{status:400});
 const instructions=skillInstructions(skills,agent);
 return [{role:'system',content:[selected.prompt,...instructions].join('\n')},...messages];
}
