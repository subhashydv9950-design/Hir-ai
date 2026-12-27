// Cloud API client. getToken must return a fresh provider-issued access token.
// Tokens are never written to localStorage by this module.
export function createCloudClient(getToken){
 async function call(path,{method='GET',body,signal}={}){
  const token=await getToken();
  if(!token)throw new Error('Sign in required');
  const response=await fetch('/api/conversations'+path,{method,signal,headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
  const data=await response.json();
  if(!response.ok)throw new Error(data.error||'Cloud request failed');
  return data;
 }
 return Object.freeze({
  list:signal=>call('',{signal}),
  create:(title,signal)=>call('',{method:'POST',body:{title},signal}),
  messages:(id,signal)=>call('/'+encodeURIComponent(id)+'/messages',{signal}),
  addMessage:(id,content,signal)=>call('/'+encodeURIComponent(id)+'/messages',{method:'POST',body:{content},signal}),
  remove:(id,signal)=>call('/'+encodeURIComponent(id),{method:'DELETE',signal})
 });
}
