import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {configureHttpTimeouts} from './httpTimeouts.mjs';
test('sets explicit receive and keep-alive deadlines',()=>{
 const server=createServer();
 assert.equal(configureHttpTimeouts(server),server);
 assert.equal(server.headersTimeout,15000);
 assert.equal(server.requestTimeout,30000);
 assert.equal(server.keepAliveTimeout,5000);
 server.close();
});
test('rejects invalid or inconsistent deadlines',()=>{
 assert.throws(()=>configureHttpTimeouts(createServer(),{headersTimeout:0}),TypeError);
 assert.throws(()=>configureHttpTimeouts(createServer(),{headersTimeout:40000}),TypeError);
});
