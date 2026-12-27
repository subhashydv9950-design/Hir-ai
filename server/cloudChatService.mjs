const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const fail=(status,message)=>Object.assign(Error(message),{status});
export function createCloudChatService({chats,generate}){
 if(!chats||typeof generate!=='function')throw TypeError('Missing dependencies');
 const inflight=new Map();
 async function execute(user,conversationId,input){
  if(!uuid.test(conversationId)||!uuid.test(input?.id)||typeof input.content!=='string'||!input.content.trim()||input.content.length>20000)throw fail(400,'Invalid message');
  const assistantId=input.assistantId;
  if(!uuid.test(assistantId)||assistantId===input.id)throw fail(400,'Invalid assistant ID');
  const previous=await chats.messages(user,conversationId);
  if(previous.length>=500)throw fail(409,'Conversation limit reached');
  const userMessage=await chats.addMessage(user,conversationId,'user',input.content,input.id);
  if(!userMessage)throw fail(409,'Message ID conflict');
  const existing=previous.find(m=>m.id===assistantId);
  if(existing){if(existing.role!=='assistant')throw fail(409,'Response ID conflict');return {userMessage,assistantMessage:existing};}
  const history=[...previous.filter(m=>m.id!==input.id),userMessage].slice(-20).map(({role,content})=>({role,content}));
  const result=await generate(history);
  if(typeof result?.content!=='string'||!result.content.trim())throw fail(502,'Empty AI response');
  const assistantMessage=await chats.addMessage(user,conversationId,'assistant',result.content,assistantId);
  if(!assistantMessage)throw fail(409,'Response ID conflict');
  return {userMessage,assistantMessage};
 }
 return function reply(user,conversationId,input){
  if(!uuid.test(user?.userId)||!uuid.test(conversationId)||!uuid.test(input?.id)||!uuid.test(input?.assistantId))return execute(user,conversationId,input);
  const key=[user.userId,conversationId,input.id,input.assistantId].join(':');
  const current=inflight.get(key);
  if(current){if(current.content!==input.content)return Promise.reject(fail(409,'Message content conflict'));return current.promise;}
  const promise=execute(user,conversationId,input).finally(()=>{if(inflight.get(key)?.promise===promise)inflight.delete(key);});
  inflight.set(key,{content:input.content,promise});return promise;
 };
}
