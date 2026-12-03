import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {createStaffEditorialService} from '../netlify/lib/staff-editorial-service.mjs';
function store(){const records=new Map();let seq=0;return {records,async getWithMetadata(k){return structuredClone(records.get(k)??null)},async set(k,v,o){const old=records.get(k);if(old?o.onlyIfMatch!==old.etag:!o.onlyIfNew)return {modified:false};const etag=String(++seq);records.set(k,{data:JSON.parse(v),etag});return {modified:true,etag}}}}
function fixture(){
 const sessionStore=store(),editorialStore=store();let active=true;
 const config={sessionStore,editorialStore,sessionEncryptionKey:randomBytes(32).toString('base64'),editorialEncryptionKey:randomBytes(32).toString('base64'),loadGrants:async id=>id==='github:42'?{active,roles:['redacteur']}:null,fetchImpl:async(url,options)=>({ok:options.headers.Authorization==='Bearer test-token',json:async()=>({id:42})})};
 return {config,api:createStaffEditorialService(config),disable:()=>{active=false}};
}
const request=cookie=>new Request('https://example.org',{headers:cookie?{cookie:cookie.split(';')[0]}:{}});
test('staff login, private draft, grant revocation and logout',async()=>{
 const f=fixture();await assert.rejects(f.api.load(request()));
 const login=await f.api.login({accessToken:'test-token'});assert.equal(login.staffId,'github:42');
 const req=request(login.cookie);assert.equal((await f.api.load(req)).revision,0);
 const saved=await f.api.save(req,{expectedRevision:0,events:[{id:'test-1',title:'Private draft',summary:'Test',event_date:'2026-12-02',sources:['https://example.org/'],dossier_ids:['EUR-01'],status:'draft'}],proposals:[]});
 assert.equal(saved.events[0].status,'draft');assert.ok(!JSON.stringify([...f.config.editorialStore.records]).includes('Private draft'));
 f.disable();await assert.rejects(f.api.load(req));assert.equal(await f.api.login({accessToken:'test-token'}),null);
 assert.match((await f.api.logout(req)).cookie,/Max-Age=0/);
 await assert.rejects(f.api.load(req));
});
test('separate keys required',()=>{const f=fixture();assert.throws(()=>createStaffEditorialService({...f.config,editorialEncryptionKey:f.config.sessionEncryptionKey}),/distinctes/)});
