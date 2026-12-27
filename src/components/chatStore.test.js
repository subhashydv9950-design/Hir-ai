import {test} from 'node:test';
import assert from 'node:assert/strict';
import {KEY,LEGACY,load,save,newConversation,selectConversation,removeConversation,setMessages,renameConversation} from './chatStore.js';
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)};};
test('creates and persists separate conversations',()=>{const storage=memory();let s=load(storage);const first=s.active;s=setMessages(s,first,[{role:'user',content:'Hello'}]);s=newConversation(s);assert.notEqual(s.active,first);assert.equal(s.chats[1].title,'Hello');assert.equal(save(s,storage),true);assert.deepEqual(load(storage),s);assert.equal(selectConversation(s,first).active,first);});
test('migrates legacy history without deleting original',()=>{const storage=memory();storage.setItem(LEGACY,JSON.stringify([{role:'user',content:'Old chat'}]));const s=load(storage);assert.equal(s.chats[0].title,'Old chat');save(s,storage);assert.ok(storage.getItem(LEGACY));assert.ok(storage.getItem(KEY));});
test('rename and deletion preserve valid active chat',()=>{let s=load(memory());const first=s.active;s=renameConversation(s,first,' Math ');assert.equal(s.chats[0].title,'Math');s=newConversation(s);s=removeConversation(s,s.active);assert.equal(s.active,first);s=removeConversation(s,first);assert.equal(s.chats.length,1);assert.equal(s.active,s.chats[0].id);});
test('storage errors are reported',()=>{assert.equal(save({}, {setItem(){throw Error('quota');}}),false);});
