// Liveness only: does not expose configuration or probe dependencies.
export function healthResponse(method,pathname){
 if(pathname!=='/health')return null;
 if(method!=='GET'&&method!=='HEAD')return {status:405,data:{error:'Method not allowed'}};
 return {status:200,data:{status:'ok'}};
}
