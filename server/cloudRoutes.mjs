// Framework-neutral protected route dispatcher.
// Call only from an authenticated HTTP adapter; identity comes from requireSession.
export function createCloudRoutes({requireSession,chats,reply,consumeReply}){
 return async function dispatch(req,pathname,body){
  const session=await requireSession(req);
  if(!session)return {status:401,data:{error:'Authentication required'}};
  const user=session.userId;
  const base='/api/conversations';
  if(pathname===base&&req.method==='GET')return {status:200,data:{conversations:await chats.list(user)}};
  if(pathname===base&&req.method==='POST')return {status:201,data:{conversation:await chats.create(user,body?.title,body?.id)}};
  const match=pathname.match(/^\/api\/conversations\/([^/]+)(\/messages|\/reply)?$/);
  if(!match)return {status:404,data:{error:'Not found'}};
  const id=match[1],messages=match[2]==='/messages';
  if(match[2]==='/reply'){
   if(req.method!=='POST')return {status:405,data:{error:'Method not allowed'}};
   if(typeof reply!=='function')return {status:503,data:{error:'Cloud reply unavailable'}};
   if(consumeReply){const quota=consumeReply(user);if(!quota.allowed)return {status:429,data:{error:'Too many requests',retryAfter:quota.retryAfter}};}
   return {status:200,data:await reply(user,id,body)};
  }
  if(messages&&req.method==='GET')return {status:200,data:{messages:await chats.messages(user,id)}};
  // Clients may persist user messages only. Assistant messages must come from trusted server code.
  if(messages&&req.method==='POST')return {status:201,data:{message:await chats.addMessage(user,id,'user',body?.content,body?.id)}};
  if(!messages&&req.method==='DELETE'){
   const removed=await chats.remove(user,id);
   return {status:removed?200:404,data:removed?{deleted:true}:{error:'Not found'}};
  }
  return {status:405,data:{error:'Method not allowed'}};
 };
}
