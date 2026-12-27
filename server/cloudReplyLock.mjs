const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
export function createCloudReplyLock(pool,{timeoutMs=5000,pollMs=100}={}){
 if(!pool||typeof pool.connect!=='function')throw new TypeError('Pool required');
 if(!Number.isFinite(timeoutMs)||timeoutMs<1||!Number.isFinite(pollMs)||pollMs<1)throw new TypeError('Invalid timeout');
 return async function withReplyLock(user,conversationId,work){
  const client=await pool.connect();
  const key=JSON.stringify(['hir-cloud-reply-v1',user.userId,conversationId]);
  const deadline=Date.now()+timeoutMs;
  let locked=false,broken=false;
  try{
   await client.query("SELECT set_config('statement_timeout',$1,false)",[String(timeoutMs)]);
   while(Date.now()<deadline){
    const result=await client.query('SELECT pg_try_advisory_lock(hashtextextended($1,0)) AS locked',[key]);
    if(result.rows?.[0]?.locked===true){locked=true;break;}
    await wait(Math.min(pollMs,Math.max(0,deadline-Date.now())));
   }
   if(!locked)throw Object.assign(new Error('Cloud conversation busy'),{status:503});
   return await work();
  }finally{
   if(locked){
    try{
     const result=await client.query('SELECT pg_advisory_unlock(hashtextextended($1,0)) AS released',[key]);
     if(result.rows?.[0]?.released!==true)broken=true;
    }catch{broken=true;}
   }
   if(!broken){
    try{await client.query('RESET statement_timeout');}catch{broken=true;}
   }
   client.release(broken);
  }
 };
}
