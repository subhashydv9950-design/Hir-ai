// Phase 8.4: provider-neutral authentication boundary.
// The verifier must validate signature, issuer, audience and expiry.
// No client-supplied user ID is trusted.
export function createSessionGuard({verifySession}) {
 if (typeof verifySession !== 'function') throw new TypeError('verifySession required');
 return async function requireSession(request) {
  const header=request.headers.authorization;
  const token=typeof header==='string'&&/^Bearer [^ ]+$/.test(header)?header.slice(7):null;
  if(!token) return null;
  try {
   const session=await verifySession(token);
   const id=session?.userId;
   if(typeof id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))return null;
   return Object.freeze({userId:id});
  } catch {return null;}
 };
}
