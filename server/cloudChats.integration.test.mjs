import test from 'node:test';
import assert from 'node:assert/strict';
import {Pool} from 'pg';
import {randomUUID} from 'node:crypto';
import {createCloudChats} from './cloudChats.mjs';
const url=process.env.HIR_TEST_DATABASE_URL;
test('cloud chats persist and isolate users in PostgreSQL',{skip:!url,timeout:30000},async()=>{
 const pool=new Pool({connectionString:url,connectionTimeoutMillis:5000});
 const admin=await pool.connect();
 const role='hir_integration_test';
 const a=randomUUID(),b=randomUUID(),id=randomUUID(),mid=randomUUID();
 let app;
 try{
  await admin.query('CREATE ROLE hir_integration_test LOGIN PASSWORD \'test-only\' NOSUPERUSER NOBYPASSRLS');
  await admin.query('GRANT USAGE ON SCHEMA public TO hir_integration_test');
  await admin.query('GRANT SELECT,INSERT,UPDATE,DELETE ON hir_profiles,hir_conversations,hir_messages TO hir_integration_test');
  const config=new URL(url);config.username=role;config.password='test-only';
  app=new Pool({connectionString:config.toString(),connectionTimeoutMillis:5000});
  const chats=createCloudChats(app);
  const created=await chats.create(a,'Integration chat',id);
  assert.equal(created.id,id);
  assert.equal((await chats.list(a)).length,1);
  assert.equal((await chats.list(b)).length,0);
  const message=await chats.addMessage(a,id,'user','Hello',mid);
  assert.equal(message.id,mid);
  assert.equal((await chats.messages(a,id)).length,1);
  assert.deepEqual(await chats.messages(b,id),[]);
  await assert.rejects(chats.addMessage(b,id,'user','Unauthorized'),e=>e.status===404);
  assert.equal(await chats.remove(b,id),false);
  assert.equal(await chats.remove(a,id),true);
  assert.deepEqual(await chats.messages(a,id),[]);
 }finally{
  if(app)await app.end();
  try{
   await admin.query('RESET ROLE');
   await admin.query('DELETE FROM hir_profiles WHERE id=ANY($1::uuid[])',[[a,b]]);
   await admin.query('DROP OWNED BY hir_integration_test');
   await admin.query('DROP ROLE IF EXISTS hir_integration_test');
  }finally{admin.release();await pool.end();}
 }
});
