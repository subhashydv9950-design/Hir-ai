const catalog=[
 {id:'gemini-2.5-flash',provider:'gemini',name:'Gemini 2.5 Flash',description:'General purpose fast model',pricing:'provider-dependent',priority:2},
 {id:'llama-3.3-70b-versatile',provider:'groq',name:'Llama 3.3 70B',description:'General purpose open-weight model',pricing:'provider-dependent',priority:1},
 {id:'openrouter/free',provider:'openrouter',name:'OpenRouter Free Router',description:'Router for eligible free models',pricing:'free-router',priority:0},
 {id:'llama3.2',provider:'ollama',name:'Llama 3.2 Local',description:'Locally hosted model; requires installation',pricing:'local',priority:3}
];
export function listModels(available=[]){return catalog.map(m=>({...m,configured:available.includes(m.provider)}));}
export function resolveModels(provider='auto',model,available=[]){
 if(provider!=='auto'&&!catalog.some(m=>m.provider===provider))throw Object.assign(new Error('Unknown provider'),{status:400});
 if(model!==undefined){if(typeof model!=='string'||!catalog.some(m=>m.id===model&&(provider==='auto'||m.provider===provider)))throw Object.assign(new Error('Unknown or incompatible model'),{status:400});}
 if(provider==='auto'&&model)return catalog.filter(m=>m.id===model&&available.includes(m.provider));
 return catalog.filter(m=>available.includes(m.provider)&&(provider==='auto'||m.provider===provider)).sort((a,b)=>a.priority-b.priority);
}
