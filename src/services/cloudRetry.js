// Retry only explicitly idempotent operations.
export async function retryIdempotent(operation,{signal,attempts=3}={}){
 if(typeof operation!=='function'||!Number.isInteger(attempts)||attempts<1||attempts>5)throw new TypeError('Invalid retry configuration');
 let last;
 for(let attempt=0;attempt<attempts;attempt++){
  if(signal?.aborted)throw new DOMException('Aborted','AbortError');
  try{return await operation(signal);}
  catch(error){
   if(error?.name==='AbortError'||signal?.aborted)throw new DOMException('Aborted','AbortError');
   last=error;
   // Only retry explicitly marked transient failures.
   if(error?.transient!==true)throw error;
  }
 }
 throw last;
}
