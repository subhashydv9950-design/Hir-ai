// Configure Node's built-in slow-client protections before listen().
export function configureHttpTimeouts(server,{headersTimeout=15000,requestTimeout=30000,keepAliveTimeout=5000}={}){
 for(const value of [headersTimeout,requestTimeout,keepAliveTimeout])
  if(!Number.isSafeInteger(value)||value<1)throw new TypeError('Invalid HTTP timeout');
 if(headersTimeout>requestTimeout)throw new TypeError('Headers timeout exceeds request timeout');
 server.headersTimeout=headersTimeout;
 server.requestTimeout=requestTimeout;
 server.keepAliveTimeout=keepAliveTimeout;
 return server;
}
