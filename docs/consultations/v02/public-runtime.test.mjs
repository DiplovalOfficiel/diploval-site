import test from "node:test";
import assert from "node:assert/strict";
import {randomBytes,webcrypto} from "node:crypto";
import {createParticipationPublicRuntime} from "../../../netlify/lib/participation-public-runtime.mjs";
import {loadApprovedRelease,questionnaireDigest} from "../../../netlify/lib/participation-release.mjs";
import candidate from "../v04/droit-candidat-v1.json" with {type:"json"};
import {prepareCitizenSubmission} from "../v04/citizen-submit.mjs";
const config={...candidate,scope:"Huit axes — référence de recette uniquement"};
const release={approved:true,dossierId:config.dossierId,questionnaireVersion:config.questionnaireVersion,referenceVersion:config.referenceVersion,questionnaireSha256:questionnaireDigest(config),opens:"2026-12-01",closes:"2026-12-31",noticeVersion:"test-notice",consentVersion:"test-consent",notice:["Notice fictive"],consentLabel:"Consentement fictif"};
const approved=loadApprovedRelease({config,release});
const origin="https://diploval.fr",ctx={deploy:{context:"production",published:true},site:{id:"fixture"},ip:"192.0.2.1"};
const env={DIPLOVAL_NETLIFY_SITE_ID:"fixture",DIPLOVAL_PARTICIPATION_REGION:"eu-central-1",DIPLOVAL_PARTICIPATION_RATE_VERIFIED:"OUI",DIPLOVAL_PARTICIPATION_PRIVACY_READY:"OUI",DIPLOVAL_PARTICIPATION_ADMIN:"production",DIPLOVAL_PARTICIPATION_LEGACY_CLOSED:"OUI",DIPLOVAL_PARTICIPATION_COLLECTION:"ouverte",DIPLOVAL_PARTICIPATION_RIGHTS:"actifs",DIPLOVAL_PARTICIPATION_KEY:randomBytes(32).toString("base64")};
const prepared=()=>prepareCitizenSubmission({config,pathId:"avis",answers:{"avis-egalite":"rather-insufficient"},noticeVersion:release.noticeVersion,consentVersion:release.consentVersion,noticeRead:true,explicitConsent:true,cryptoProvider:webcrypto});
const req=(body,path="/api/participation")=>new Request(origin+path,{method:"POST",headers:{origin,"content-type":"application/json","x-diploval-participation":"1"},body:typeof body==="string"?body:JSON.stringify(body)});
function fixture(changes={},useApproved=approved){const map=new Map(),calls=[];let seq=0;const store={async set(k,v,o){const prev=map.get(k);if(o.onlyIfNew&&prev||o.onlyIfMatch&&prev?.etag!==o.onlyIfMatch)return {modified:false};map.set(k,{data:JSON.parse(v),etag:String(++seq)});return {modified:true}},async getWithMetadata(k){return map.has(k)?structuredClone(map.get(k)):null},async *list(){yield {blobs:[]}}};return {calls,map,run:createParticipationPublicRuntime({env:{...env,...changes},approved:useApproved,now:()=>new Date("2026-12-07T18:00:00Z"),getStore:o=>{calls.push(o);return store}})}}
test("checked-in manifest not approved; changed questionnaire invalidates approval",()=>{assert.equal(loadApprovedRelease(),null);assert.equal(loadApprovedRelease({config:{...config,title:"changed"},release}),null);assert.ok(approved)});
test("preview, direct function path, closed legacy gate and unapproved release prevent storage",async()=>{const p=await prepared();for(const [f,c,path] of [[fixture(),{...ctx,deploy:{context:"deploy-preview",published:false}},"/api/participation"],[fixture(),ctx,"/.netlify/functions/participation"],[fixture({DIPLOVAL_PARTICIPATION_LEGACY_CLOSED:"NON"}),ctx,"/api/participation"],[fixture({},null),ctx,"/api/participation"]]){assert.equal((await f.run(req(p.body,path),c)).status,503);assert.equal(f.calls.length,0)}});
test("approved flow confirms encrypted write, retry, and withdrawal",async()=>{const p=await prepared(),f=fixture();assert.equal((await f.run(req(p.body),ctx)).status,202);assert.equal((await f.run(req(p.body),ctx)).status,202);assert.equal(f.map.size,1);assert.equal(f.calls[0].name,"diploval-participation-privee-v1");assert.ok(!JSON.stringify([...f.map.values()]).includes("rather-insufficient"));const b={dossierId:config.dossierId,version:config.questionnaireVersion,receipt:p.receipt,withdrawalCode:p.withdrawalCode};assert.equal((await f.run(req({...b,withdrawalCode:"0".repeat(64)},"/api/participation/retrait"),ctx)).status,404);assert.equal((await f.run(req(b,"/api/participation/retrait"),ctx)).status,200);assert.equal((await f.run(req(p.body),ctx)).status,409)});
test("missing rate verification refuses before storage",async()=>{const p=await prepared(),f=fixture({DIPLOVAL_PARTICIPATION_RATE_VERIFIED:"NON"});assert.equal((await f.run(req(p.body),ctx)).status,503);assert.equal(f.calls.length,0)});

test("reused production key refuses submission across equivalent encodings", async () => {
 const key = Buffer.from(env.DIPLOVAL_PARTICIPATION_KEY, "base64");
 const f = fixture({DIPLOVAL_PARTICIPATION_TEST_KEY: key.toString("base64url")});
 assert.equal((await f.run(req((await prepared()).body), ctx)).status, 503);
 assert.equal(f.calls.length, 0);
});
