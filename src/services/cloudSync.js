// Explicit upload with deterministic IDs. Repeating the same upload is idempotent.
async function stableId(value){
 const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)));
 const b=digest.slice(0,16);b[6]=(b[6]&15)|0x50;b[8]=(b[8]&63)|0x80;
 const h=Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');
 return [h.slice(0,8),h.slice(8,12),h.slice(12,16),h.slice(16,20),h.slice(20)].join('-');
}
export async function uploadLocalConversation(client,conversation,signal){
 if(signal?.aborted)throw new DOMException('Aborted','AbortError');
 if(!conversation||typeof conversation.id!=='string'||typeof conversation.title!=='string'||!Array.isArray(conversation.messages))throw new TypeError('Invalid conversation');
 const chatId=await stableId('hir-chat:'+conversation.id);
 const {conversation:remote}=await client.create(conversation.title,signal,chatId);
 if(!remote)throw Error('Cloud conversation ID conflict');
 let uploaded=0,skipped=0;
 for(const [index,message] of conversation.messages.entries()){
  if(message.role!=='user'){skipped++;continue;}
  if(signal?.aborted)return {remoteId:remote.id,uploaded,complete:false,error:new DOMException('Aborted','AbortError')};
  if(typeof message.content!=='string')throw TypeError('Invalid message');
  const messageId=await stableId('hir-message:'+conversation.id+':'+(message.id||index)+':'+message.content);
  try{const result=await client.addMessage(remote.id,message.content,signal,messageId);if(!result.message)throw Error('Cloud message ID conflict');uploaded++;}
  catch(error){return {remoteId:remote.id,uploaded,complete:false,error};}
 }
 return {remoteId:remote.id,uploaded,skipped,complete:true};
}
