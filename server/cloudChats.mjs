import {randomUUID} from 'node:crypto';
import {withUserTransaction} from './cloudTransaction.mjs';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function createCloudChats(pool){
 const run=(user,work)=>withUserTransaction(pool,user,work);
 const valid=id=>{if(!uuid.test(id))throw Object.assign(new Error('Invalid ID'),{status:400});return id;};
 return {
 list:user=>run(user,async db=>{await db.query('INSERT INTO hir_profiles(id) VALUES($1) ON CONFLICT(id) DO NOTHING',[user]);return (await db.query('SELECT id,title,created_at,updated_at FROM hir_conversations WHERE owner_id=$1 ORDER BY updated_at DESC LIMIT 100',[user])).rows;}),
 create:(user,title='New chat',id=randomUUID())=>run(user,async db=>{
 await db.query('INSERT INTO hir_profiles(id) VALUES($1) ON CONFLICT(id) DO NOTHING',[user]);
 if(typeof title!=='string'||!title.trim()||title.length>200)throw Object.assign(new Error('Invalid title'),{status:400});
 return (await db.query('INSERT INTO hir_conversations(id,owner_id,title) VALUES($1,$2,$3) ON CONFLICT(id) DO UPDATE SET id=EXCLUDED.id WHERE hir_conversations.owner_id=EXCLUDED.owner_id RETURNING id,title,created_at,updated_at',[valid(id),user,title.trim()])).rows[0];
 }),
 messages:(user,id)=>run(user,async db=>(await db.query('SELECT id,role,content,created_at FROM hir_messages WHERE owner_id=$1 AND conversation_id=$2 ORDER BY created_at,id LIMIT 500',[user,valid(id)])).rows),
 addMessage:(user,id,role,content,messageId=randomUUID())=>run(user,async db=>{
 valid(id);if(!['user','assistant'].includes(role)||typeof content!=='string'||!content.trim()||content.length>100000)throw Object.assign(new Error('Invalid message'),{status:400});
 const parent=await db.query('UPDATE hir_conversations SET updated_at=now() WHERE id=$1 AND owner_id=$2 RETURNING id',[id,user]);
 if(!parent.rowCount)throw Object.assign(new Error('Not found'),{status:404});
 return (await db.query('INSERT INTO hir_messages(id,conversation_id,owner_id,role,content) VALUES($1,$2,$3,$4,$5) ON CONFLICT(id) DO UPDATE SET id=EXCLUDED.id WHERE hir_messages.owner_id=EXCLUDED.owner_id AND hir_messages.conversation_id=EXCLUDED.conversation_id AND hir_messages.role=EXCLUDED.role AND hir_messages.content=EXCLUDED.content RETURNING id,role,content,created_at',[valid(messageId),id,user,role,content])).rows[0];
 }),
 remove:(user,id)=>run(user,async db=>Boolean((await db.query('DELETE FROM hir_conversations WHERE id=$1 AND owner_id=$2 RETURNING id',[valid(id),user])).rowCount))
 };
}
