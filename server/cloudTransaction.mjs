// Phase 8.4: isolated database transaction helper.
// pool must be a PostgreSQL-compatible pool configured with a non-owner role.
export async function withUserTransaction(pool,userId,work){
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId))throw new TypeError('Invalid user ID');
 const client=await pool.connect();
 try{
  await client.query('BEGIN');
  await client.query("SELECT set_config('app.user_id',$1,true)",[userId]);
  const result=await work(client);
  await client.query('COMMIT');
  return result;
 }catch(error){
  try{await client.query('ROLLBACK');}catch{}
  throw error;
 }finally{client.release();}
}
