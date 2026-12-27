const fail=(status,message)=>Object.assign(new Error(message),{status});
export async function readJson(req,maxBytes){
 if(!Number.isSafeInteger(maxBytes)||maxBytes<1)throw new TypeError('Invalid byte limit');
 const type=req.headers?.['content-type']||'';
 if(!/^application\/json(?:\s*;|$)/i.test(type))throw fail(415,'JSON required');
 const length=req.headers?.['content-length'];
 if(length!==undefined&&(!/^\d+$/.test(length)||!Number.isSafeInteger(Number(length))))throw fail(400,'Invalid content length');
 if(length!==undefined&&Number(length)>maxBytes)throw fail(413,'Request too large');
 const chunks=[];let size=0;
 for await(const chunk of req){
  const bytes=Buffer.from(chunk);size+=bytes.length;
  if(size>maxBytes)throw fail(413,'Request too large');
  chunks.push(bytes);
 }
 let value;
 try{value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)));}
 catch{throw fail(400,'Invalid JSON');}
 if(!value||typeof value!=='object'||Array.isArray(value))throw fail(400,'JSON object required');
 return value;
}
