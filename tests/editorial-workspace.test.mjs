import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {createEditorialWorkspace} from '../netlify/lib/editorial-workspace.mjs';
function fixture(){
 let record=null,active=true,seq=0;
 const store={async getWithMetadata(){return structuredClone(record)},async set(k,v,o){if(record?o.onlyIfMatch!==record.etag:!o.onlyIfNew)return {modified:false};record={data:JSON.parse(v),etag:String(++seq)};return {modified:true,etag:record.etag}}};
 const config={store,editorialEncryptionKey:randomBytes(32).toString('base64'),verifySession:async r=>['writer','reader'].includes(r)?{staffId:r}:null,loadGrants:async id=>({active,roles:[id==='writer'?'redacteur':'observer']})};
 return {api:createEditorialWorkspace(config),config,raw:()=>record,revoke:()=>{active=false}};
}
const event={id:'test-1',title:'Confidentiel test',summary:'Texte privé',event_date:'2026-12-02',sources:['https://example.org/'],dossier_ids:['EUR-01'],status:'validated'};
const data={expectedRevision:0,events:[event],proposals:[]};
test('unauthenticated access denied',async()=>{const f=fixture();await assert.rejects(f.api.load('invalid'));await assert.rejects(f.api.save('invalid',data))});
test('observer cannot write',async()=>{const f=fixture();await assert.rejects(f.api.save('reader',data));assert.equal((await f.api.load('reader')).revision,0)});
test('encrypted round trip and draft reset',async()=>{const f=fixture();const saved=await f.api.save('writer',data);assert.equal(saved.events[0].status,'draft');assert.equal(f.raw().data.algorithm,'AES-256-GCM');assert.ok(!JSON.stringify(f.raw()).includes(event.title));assert.deepEqual(await f.api.load('writer'),saved)});
test('stale revision refused',async()=>{const f=fixture();await f.api.save('writer',data);await assert.rejects(f.api.save('writer',data),/Conflit/);assert.equal((await f.api.load('writer')).revision,1)});
test('tampering detected',async()=>{const f=fixture();await f.api.save('writer',data);const e=f.raw().data;e.tag=(e.tag[0]==='A'?'B':'A')+e.tag.slice(1);await assert.rejects(f.api.load('writer'))});
test('wrong key rejected',async()=>{const f=fixture();await f.api.save('writer',data);const other=createEditorialWorkspace({...f.config,editorialEncryptionKey:randomBytes(32).toString('base64')});await assert.rejects(other.load('writer'))});
test('revocation enforced',async()=>{const f=fixture();await f.api.save('writer',data);f.revoke();await assert.rejects(f.api.load('writer'));await assert.rejects(f.api.save('writer',data))});
test('invalid date and source rejected',async()=>{const f=fixture();for(const patch of [{event_date:'2026-02-30'},{sources:['javascript:alert(1)']}])await assert.rejects(f.api.save('writer',{...data,events:[{...event,...patch}]}));assert.equal((await f.api.load('writer')).revision,0)});
