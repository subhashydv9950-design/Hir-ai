// Session advisory lock: released on every exit path and when the connection closes.
// All application instances must use the same database and lock namespace.
export function createCloudReplyLock(pool){
 if(!pool||typeof pool.connect!=='function')throw new TypeError('Pool required');
 return async function withReplyLock(user,conversationId,work){
  const client=await pool.connect();
  const key=JSON.stringify(['hir-cloud-reply-v1',user.userId,conversationId]);
  let locked=false,broken=false;
  try{
   await client.query('SELECT pg_advisory_lock(hashtextextended($1,0))',[key]);
   locked=true;
   return await work();
  }finally{
   if(locked){
    try{
     const result=await client.query('SELECT pg_advisory_unlock(hashtextextended($1,0)) AS released',[key]);
     if(result.rows?.[0]?.released!==true)broken=true;
    }catch{broken=true;}
   }else{broken=true;}
   client.release(broken);
  }
 };
}
