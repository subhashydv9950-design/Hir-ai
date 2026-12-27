// Per-process fixed-window limit for authenticated cloud replies.
export function createCloudRateLimit({limit=20,windowMs=60000,maxKeys=10000,now=Date.now}={}){
 if(!Number.isInteger(limit)||limit<1||!Number.isFinite(windowMs)||windowMs<1||!Number.isInteger(maxKeys)||maxKeys<1)throw new TypeError('Invalid rate limit');
 const entries=new Map();
 return function consume(userId){
  const time=now();
  for(const [key,value] of entries)if(value.reset<=time)entries.delete(key);
  let entry=entries.get(userId);
  if(!entry){
   if(entries.size>=maxKeys)return {allowed:false,retryAfter:Math.ceil(windowMs/1000)};
   entry={count:0,reset:time+windowMs};entries.set(userId,entry);
  }
  if(entry.count>=limit)return {allowed:false,retryAfter:Math.max(1,Math.ceil((entry.reset-time)/1000))};
  entry.count++;
  return {allowed:true,retryAfter:0};
 };
}
