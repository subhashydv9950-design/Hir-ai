// Readiness is separate from liveness. Probe only the configured database.
export function createReadiness(pool){
 return async function readiness(method,pathname){
  if(pathname!=='/ready')return null;
  if(method!=='GET'&&method!=='HEAD')return {status:405,data:{error:'Method not allowed'}};
  if(!pool)return {status:503,data:{status:'not ready'}};
  try{
   const result=await pool.query('SELECT 1 AS ready');
   if(result.rows?.[0]?.ready!==1)throw new Error('Unexpected probe result');
   return {status:200,data:{status:'ready'}};
  }catch{
   return {status:503,data:{status:'not ready'}};
  }
 };
}
