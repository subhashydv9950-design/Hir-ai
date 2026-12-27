export async function withProviderDeadline(work,{timeoutMs=25000}={}){
 if(typeof work!=='function'||!Number.isInteger(timeoutMs)||timeoutMs<1)throw new TypeError('Invalid deadline');
 const controller=new AbortController();let timer;
 const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>{
  controller.abort();reject(Object.assign(new Error('AI request timed out'),{status:504}));
 },timeoutMs);});
 try{return await Promise.race([Promise.resolve().then(()=>work(controller.signal)),timeout]);}
 finally{clearTimeout(timer);}
}
