// Optional Supabase Auth REST adapter. Session stays in memory; reload requires sign-in.
export function createSupabaseAuthAdapter({url,publishableKey,fetcher=fetch}){
 const base=new URL(url);
 if(base.protocol!=='https:'||base.username||base.password)throw Error('HTTPS project URL required');
 if(!publishableKey)throw Error('Publishable key required');
 let session=null,refreshing=null;
 // Deliberately memory-only: no refresh token is written to browser storage.
 async function request(path,body){
  const response=await fetcher(new URL('/auth/v1/'+path,base),{method:'POST',headers:{apikey:publishableKey,'Content-Type':'application/json'},body:JSON.stringify(body)});
  const data=await response.json();if(!response.ok)throw Error('Authentication failed');return data;
 }
 function accept(data){session=data?.access_token&&data?.refresh_token?data:null;}
 return Object.freeze({
  async signIn(email,password){accept(null);accept(await request('token?grant_type=password',{email,password}));},
  async signUp(email,password){accept(null);accept(await request('signup',{email,password}));},
  async getAccessToken(){
   if(!session)return null;
   if(session.expires_at*1000>Date.now()+60000)return session.access_token;
   if(!refreshing){const old=session;refreshing=request('token?grant_type=refresh_token',{refresh_token:old.refresh_token}).then(data=>{if(session===old)accept(data);}).catch(()=>{if(session===old)accept(null);}).finally(()=>{refreshing=null;});}
   await refreshing;return session?.access_token||null;
  },
  async signOut(){const token=session?.access_token;accept(null);if(token)await fetcher(new URL('/auth/v1/logout',base),{method:'POST',headers:{apikey:publishableKey,Authorization:'Bearer '+token}});}
 });
}
