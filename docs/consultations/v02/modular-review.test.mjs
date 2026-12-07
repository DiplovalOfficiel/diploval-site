import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {createModularReview} from "./modular-review.mjs";
import {createModularIntake} from "./modular-intake.mjs";
import {createModeratorAccess} from "../../../netlify/lib/dialogue-moderator-access.mjs";
const [config]=JSON.parse(fs.readFileSync(new URL("./fixtures.json",import.meta.url),"utf8"));
const id="00000000-0000-4000-8000-000000000001";
const clock=()=>new Date("2026-12-07T18:00:00Z");
const policy={enabled:true,status:"open",opens:"2026-12-01",closes:null,dossierId:config.dossierId,referenceVersion:config.referenceVersion,questionnaireVersion:config.questionnaireVersion,noticeVersion:"demo-notice-v1"};
const payload={questionnaireVersion:config.questionnaireVersion,pathId:"avis",answers:{contact:"no"},noticeVersion:policy.noticeVersion,noticeRead:true};
async function setup(){
 const map=new Map();let seq=0,reads=0,active=true;
 const privateStore={async getWithMetadata(key){reads++;return map.get(key)||null},async set(key,json,opts){const old=map.get(key);if(opts.onlyIfNew&&old||opts.onlyIfMatch&&old?.etag!==opts.onlyIfMatch)throw Error("conflict");map.set(key,{data:JSON.parse(json),etag:"etag-"+(++seq)})}};
 const access=createModeratorAccess({verifySession:async request=>active?{staffId:request,label:"Collaborateur test"}:null,loadGrants:async staffId=>({active:true,roles:[staffId==="observer"?"observer":"reviewer"],consultationIds:[staffId==="outside"?"autre-dossier":config.dossierId]})});
 const intake=createModularIntake({enabled:true,privateStore,now:clock});await intake({config,policy,payload,requestId:id});
 const review=createModularReview({enabled:true,privateStore,access,now:clock});
 const principal=(await access.authenticate("reviewer")).principal,observer=(await access.authenticate("observer")).principal,outside=(await access.authenticate("outside")).principal;
 return {map,review,principal,observer,outside,reads:()=>reads,revoke:()=>active=false,args:{principal,config,id}};
}
test("disabled by default",async()=>assert.rejects(createModularReview().read({}),{code:"disabled"}));
test("unauthorized dossier and forged principal rejected before storage",async()=>{const f=await setup();const n=f.reads();await assert.rejects(f.review.read({...f.args,principal:f.outside}),{code:"forbidden"});await assert.rejects(f.review.read({...f.args,principal:{type:"verified-moderation"}}),{code:"forbidden"});assert.equal(f.reads(),n)});
test("observer can read but cannot moderate",async()=>{const f=await setup(),a={...f.args,principal:f.observer},r=await f.review.read(a);await assert.rejects(f.review.review({...a,expectedEtag:r.etag,state:"accepted",reason:"Motif de test"}),{code:"forbidden"})});
test("approved analysis only, audit history and unchanged answers",async()=>{const f=await setup(),r=await f.review.read(f.args);await assert.rejects(f.review.forAnalysis(f.args),{code:"not-approved"});await f.review.review({...f.args,expectedEtag:r.etag,state:"accepted",reason:"Motif de test"});const next=await f.review.read(f.args);assert.equal(next.record.history[0].staffId,"reviewer");assert.deepEqual(next.record.contribution,r.record.contribution);assert.equal((await f.review.forAnalysis(f.args)).analysisState,"accepted")});
test("stale decision cannot overwrite",async()=>{const f=await setup(),r=await f.review.read(f.args);await f.review.review({...f.args,expectedEtag:r.etag,state:"accepted",reason:"Motif de test"});await assert.rejects(f.review.review({...f.args,expectedEtag:r.etag,state:"excluded",reason:"Motif concurrent"}),{code:"conflict"})});
test("session revocation prevents further access",async()=>{const f=await setup();f.revoke();await assert.rejects(f.review.read(f.args),{code:"forbidden"})});
