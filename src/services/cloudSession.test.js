import test from 'node:test';
import assert from 'node:assert/strict';
import {resetCloudSession} from './cloudSession.js';
test('sign out invalidates epoch before abort and clears pending message',()=>{
 const epoch={current:4},pending={current:{content:'private draft'}};
 const request={current:{abort(){assert.equal(epoch.current,5);}}};
 resetCloudSession({epoch,request,pending});
 assert.equal(epoch.current,5);assert.equal(pending.current,null);
});
test('sign out works without an active request',()=>{
 const epoch={current:0},pending={current:null};
 resetCloudSession({epoch,request:{current:null},pending});
 assert.equal(epoch.current,1);assert.equal(pending.current,null);
});
