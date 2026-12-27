// Explicit, user-triggered upload. No automatic import of local history.
// This is a basic sequential uploader, not a full conflict-resolving sync engine.
export async function uploadLocalConversation(client,conversation,signal){
 if(!conversation||typeof conversation.title!=='string'||!Array.isArray(conversation.messages))throw new TypeError('Invalid conversation');
 const {conversation:remote}=await client.create(conversation.title,signal);
 let uploaded=0;
 for(const message of conversation.messages){
  if(message.role!=='user')continue;
  try{await client.addMessage(remote.id,message.content,signal);uploaded++;}
  catch(error){return {remoteId:remote.id,uploaded,complete:false,error};}
 }
 return {remoteId:remote.id,uploaded,complete:true};
}
