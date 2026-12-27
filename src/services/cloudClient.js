import {retryIdempotent} from './cloudRetry.js';
// Cloud API client. getToken must return a fresh provider-issued access token.
// Tokens are never written to localStorage by this module.
export function createCloudClient(getToken){
 async function call(path,{method='GET',body,signal}={}){
  const token=await getToken();
  if(!token)throw new Error('Sign in required');
  // AI replies may have already triggered generation; never automatically replay them.
  const safe=path!=='/'+path.split('/')[1]+'/reply'&&(method==='GET'||(method==='POST'&&typeof body?.id==='string'));
  const execute=async()=>{
   let response;
   try{response=await fetch('/api/conversations'+path,{method,signal,headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});}
   catch(error){if(error.name==='AbortError')throw error;throw Object.assign(error,{transient:true});}
   if(!response.ok){const error=new Error('Cloud request failed');error.status=response.status;error.transient=[408,429,502,503,504].includes(response.status);throw error;}
   return response.json();
  };
  return safe?retryIdempotent(execute,{signal}):execute();
 }
 return Object.freeze({
  list:signal=>call('',{signal}),
  create:(title,signal,id)=>call('',{method:'POST',body:{title,...(id?{id}:{})},signal}),
  messages:(id,signal)=>call('/'+encodeURIComponent(id)+'/messages',{signal}),
  addMessage:(id,content,signal,messageId)=>call('/'+encodeURIComponent(id)+'/messages',{method:'POST',body:{content,...(messageId?{id:messageId}:{})},signal}),
  reply:(id,content,signal,messageId,assistantId)=>call('/'+encodeURIComponent(id)+'/reply',{method:'POST',body:{content,id:messageId,assistantId},signal}),
  remove:(id,signal)=>call('/'+encodeURIComponent(id),{method:'DELETE',signal})
 });
}
