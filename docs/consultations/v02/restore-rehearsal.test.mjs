// Recette de restauration, sans réseau ni donnée personnelle réelle.
import test from "node:test";
import assert from "node:assert/strict";
import {randomBytes} from "node:crypto";
import fs from "node:fs";
import {createParticipationService} from "./participation-service.mjs";
import {createEncryptedStore} from "../../../netlify/lib/dialogue-encrypted-store.mjs";
const config=JSON.parse(fs.readFileSync(new URL("../v04/droit-candidat-v1.json",import.meta.url),"utf8"));
const dossierId=config.dossierId,version=config.questionnaireVersion;
const id="00000000-0000-4000-8000-000000000001";
const path="modular-v1/"+dossierId+"/"+version+"/"+id;
const policy={enabled:true,status:"open",opens:"2026-12-01",closes:null,dossierId,referenceVersion:config.referenceVersion,questionnaireVersion:version,noticeVersion:"recette-fictive"};
const payload={questionnaireVersion:version,pathId:"avis",answers:{"avis-egalite":"rather-insufficient","avis-avis-libre":"RESTORE-FIXTURE-ONLY"},noticeVersion:policy.noticeVersion,noticeRead:true};
function storage(){
 const map=new Map();let seq=0;
 return {map,async set(k,v,o={}){const prev=map.get(k);if(o.onlyIfNew&&prev||o.onlyIfMatch&&prev?.etag!==o.onlyIfMatch)return {modified:false};const etag="test-"+(++seq);map.set(k,{data:JSON.parse(v),etag});return {modified:true,etag}},async getWithMetadata(k){const r=map.get(k);return r?structuredClone(r):null}};
}
function service(store,key){return createParticipationService({enabled:true,store,key,now:()=>new Date("2026-12-07T18:00:00Z"),verifySession:async r=>r?{staffId:r,label:"Test"}:null,loadGrants:async staffId=>({active:true,roles:["reviewer"],consultationIds:[staffId==="outside"?"autre-dossier":dossierId]}),loadConfiguration:async(d,v)=>d===dossierId&&v===version?{config,policy}:null})}
const query={request:"reviewer",dossierId,version,id};
async function backup(){
 const key=randomBytes(32),source=storage(),s=service(source,key);
 await s.submit({dossierId,version,payload,requestId:id});
 const first=await s.read(query);
 await s.review({...query,expectedEtag:first.etag,state:"accepted",reason:"Recette fictive"});
 // Export de l'enveloppe chiffrée intacte ; la clé ne fait pas partie de la sauvegarde.
 const envelope=(await source.getWithMetadata(path)).data;
 return {key,source,s,envelope,original:(await s.read(query)).record};
}
test("encrypted backup restores answers, status, history and analysis in separate store",async()=>{const b=await backup(),target=storage();assert.ok(!JSON.stringify(b.envelope).includes("RESTORE-FIXTURE-ONLY"));const write=await target.set(path,JSON.stringify(b.envelope),{onlyIfNew:true});assert.equal(write.modified,true);const restored=service(target,b.key);assert.deepEqual((await restored.read(query)).record,b.original);assert.deepEqual(await restored.analyze({...query,ids:[id]}),await b.s.analyze({...query,ids:[id]}));assert.equal(b.source.map.size,1);await assert.rejects(restored.read({...query,request:"outside"}),{code:"forbidden"})});
test("restoration refuses to overwrite an existing destination",async()=>{const b=await backup(),target=storage();await target.set(path,JSON.stringify(b.envelope),{onlyIfNew:true});const first=await target.getWithMetadata(path);const conflict=await target.set(path,JSON.stringify({invalid:true}),{onlyIfNew:true});assert.equal(conflict.modified,false);assert.deepEqual(await target.getWithMetadata(path),first)});
test("wrong key, wrong path or corrupted envelope fails authentication",async()=>{const b=await backup(),target=storage();await target.set(path,JSON.stringify(b.envelope),{onlyIfNew:true});await assert.rejects(createEncryptedStore({store:target,key:randomBytes(32)}).getWithMetadata(path));const moved=path.replace(id,"00000000-0000-4000-8000-000000000002");await target.set(moved,JSON.stringify(b.envelope),{onlyIfNew:true});await assert.rejects(createEncryptedStore({store:target,key:b.key}).getWithMetadata(moved));const broken={...b.envelope,tag:Buffer.alloc(16).toString("base64url")};await target.set(path,JSON.stringify(broken));await assert.rejects(createEncryptedStore({store:target,key:b.key}).getWithMetadata(path))});
