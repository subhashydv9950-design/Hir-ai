// Invalidate pending cloud work before clearing account-specific state.
export function resetCloudSession({epoch,request,pending}){
 epoch.current++;
 request.current?.abort();
 pending.current=null;
}
