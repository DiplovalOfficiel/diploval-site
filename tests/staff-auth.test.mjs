import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {createStaffAuth} from '../netlify/lib/staff-auth.mjs';
test('encrypted staff session lifecycle',async()=>{
 const records=new Map();let seq=0;
 const store={async getWithMetadata(k){return structuredClone(records.get(k)??null)},async set(k,v,o){const old=records.get(k);if(old?o.onlyIfMatch!==old.etag:!o.onlyIfNew)return {modified:false};const etag=String(++seq);records.set(k,{data:JSON.parse(v),etag});return {modified:true,etag}}};
 const auth=createStaffAuth({sessionStore:store,sessionEncryptionKey:randomBytes(32).toString('base64'),fetchImpl:async(url,options)=>{assert.equal(url,'https://api.github.com/user');assert.equal(options.headers.Authorization,'Bearer test-secret');return {ok:true,json:async()=>({id:42})}}});
 const issued=await auth.issueSession({accessToken:'test-secret'});
 assert.match(issued.cookie,/Secure; HttpOnly; SameSite=Lax/);
 assert.ok(!JSON.stringify([...records]).includes('test-secret'));
 const request=new Request('https://example.org',{headers:{cookie:issued.cookie.split(';')[0]}});
 assert.deepEqual(await auth.verifySession(request),{staffId:'github:42'});
 assert.match((await auth.revokeSession(request)).cookie,/Max-Age=0/);
 assert.equal(await auth.verifySession(request),null);
 assert.equal(await auth.verifySession(new Request('https://example.org')),null);
});
