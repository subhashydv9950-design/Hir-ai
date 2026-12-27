import test from 'node:test';
import assert from 'node:assert/strict';
import {createSessionGuard} from './session.mjs';
import {createCloudRoutes} from './cloudRoutes.mjs';

const uid='123e4567-e89b-42d3-a456-426614174000';
test('verified bearer identity reaches cloud conversation list',async()=>{
 let token,owner;
 const requireSession=createSessionGuard({verifySession:async value=>{token=value;return {userId:uid};}});
 const chats={list:async user=>{owner=user;return [{id:'chat'}];}};
 const route=createCloudRoutes({requireSession,chats});
 const result=await route({method:'GET',headers:{authorization:'Bearer signed-token'}},'/api/conversations');
 assert.equal(result.status,200);
 assert.equal(token,'signed-token');
 assert.equal(owner,uid);
 assert.deepEqual(result.data.conversations,[{id:'chat'}]);
});

test('invalid bearer verification blocks cloud database access',async()=>{
 let calls=0;
 const requireSession=createSessionGuard({verifySession:async()=>{throw new Error('Invalid signature');}});
 const chats={list:async()=>{calls++;}};
 const route=createCloudRoutes({requireSession,chats});
 const result=await route({method:'GET',headers:{authorization:'Bearer invalid'}},'/api/conversations');
 assert.equal(result.status,401);
 assert.equal(calls,0);
});
