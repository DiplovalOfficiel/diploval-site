import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {randomBytes} from "node:crypto";
import {createParticipationService} from "./participation-service.mjs";
const [config]=JSON.parse(fs.readFileSync(new URL("./fixtures.json",import.meta.url),"utf8"));
const policy={enabled:true,status:"open",opens:"2026-12-01",closes:null,dossierId:config.dossierId,referenceVersion:config.referenceVersion,questionnaireVersion:config.questionnaireVersion,noticeVersion:"demo-notice-v1"};
const payload={questionnaireVersion:config.questionnaireVersion,pathId:"avis",answers:{contact:"no",idea:"TEXTE-FICTIF-PRIVE"},noticeVersion:policy.noticeVersion,noticeRead:true};
const dossierId=config.dossierId,version=config.questionnaireVersion,id="00000000-0000-4000-8000-000000000001";
const clock=()=>new Date("2026-12-07T18:00:00Z");
function setup(){
 const map=new Map();let seq=0,reads=0;
 const store={async set(k,v,o){const old=map.get(k);if(o.onlyIfNew&&old||o.onlyIfMatch&&old?.etag!==o.onlyIfMatch)throw Error("conflict");map.set(k,{data:JSON.parse(v),etag:"etag-"+(++seq)})},async getWithMetadata(k){reads++;return map.get(k)||null}};
 const service=createParticipationService({enabled:true,store,key:randomBytes(32),now:clock,verifySession:async r=>r?{staffId:r,label:"Test"}:null,loadGrants:async staffId=>({active:true,roles:["reviewer"],consultationIds:[staffId==="outside"?"autre-dossier":dossierId]}),loadConfiguration:async(d,v)=>d===dossierId&&v===version?{config,policy}:null});
 return {service,map,reads:()=>reads};
}
const submit={dossierId,version,payload,requestId:id},read={dossierId,version,id,request:"reviewer"};
test("disabled service refuses every action",async()=>{const s=createParticipationService();for(const k of ["submit","read","review","analyze"])await assert.rejects(s[k](),{code:"disabled"})});
test("encrypted end-to-end intake, review, analysis",async()=>{const {service:s,map}=setup();await s.submit(submit);assert.equal(map.size,1);const disk=[...map.values()][0].data;assert.equal(disk.algorithm,"AES-256-GCM");assert.ok(!JSON.stringify(disk).includes("TEXTE-FICTIF-PRIVE"));const first=await s.read(read);assert.equal(first.record.contribution.answers.idea,"TEXTE-FICTIF-PRIVE");await assert.rejects(s.analyze({...read,ids:[id]}),{code:"not-approved"});await s.review({...read,expectedEtag:first.etag,state:"accepted",reason:"Motif de test"});const result=await s.analyze({...read,ids:[id]});assert.equal(result.total,1);assert.equal(result.publicationAuthorized,false);assert.equal(result.coverage,"explicit-selection");assert.ok(!JSON.stringify(result).includes("TEXTE-FICTIF-PRIVE"))});
test("unauthorized and empty selection cannot bypass scope",async()=>{const {service:s,reads}=setup();await s.submit(submit);const before=reads();await assert.rejects(s.read({...read,request:"outside"}),{code:"forbidden"});await assert.rejects(s.analyze({...read,request:"outside",ids:[]}),{code:"forbidden"});assert.equal(reads(),before)});
test("unknown version, duplicate selection and forged client authority refused",async()=>{const {service:s}=setup();await assert.rejects(s.submit({...submit,version:"wrong"}),{code:"configuration"});await assert.rejects(s.submit({...submit,payload:{...payload,analysisState:"accepted"}}));await assert.rejects(s.analyze({...read,ids:[id,id]}),{code:"selection"})});
