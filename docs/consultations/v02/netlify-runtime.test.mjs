import test from "node:test";
import assert from "node:assert/strict";
import {createHash,randomBytes} from "node:crypto";
import {createHandler} from "../../../netlify/lib/service.mjs";
import {createParticipationAdminRuntime} from "../../../netlify/lib/participation-runtime.mjs";
import {createEncryptedStore} from "../../../netlify/lib/dialogue-encrypted-store.mjs";
import config from "../v04/droit-candidat-v1.json" with {type:"json"};
const origin="https://diploval.fr",endpoint=origin+"/.netlify/functions/contributions",secret="x".repeat(43),dossierId=config.dossierId,version=config.questionnaireVersion;
const id="00000000-0000-4000-8000-000000000001",path="modular-v1/"+dossierId+"/"+version+"/"+id;
const never=async()=>{throw Error("Unexpected legacy I/O")};
function fixture(mode="recette"){
 const key=randomBytes(32),calls=[],records=new Map();let seq=0;
 const raw={
  async getWithMetadata(k){return records.has(k)?structuredClone(records.get(k)):null},
  async set(k,v,o={}){const prev=records.get(k);if(o.onlyIfNew&&prev||o.onlyIfMatch&&prev?.etag!==o.onlyIfMatch)return {modified:false};const etag="test-"+(++seq);records.set(k,{data:JSON.parse(v),etag});return {modified:true,etag}},
  async *list({prefix}){yield {blobs:[...records.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key}))}}
 };
 const users=Object.fromEntries(["reviewer","observer","outside"].map(user=>[user,{sha256:createHash("sha256").update(secret).digest("hex"),label:"Fixture "+user}]));
 const grants={reviewer:{active:true,roles:["reviewer"],consultationIds:[dossierId]},observer:{active:true,roles:["observer"],consultationIds:[dossierId]},outside:{active:true,roles:["reviewer"],consultationIds:["autre-dossier"]}};
 const env={DIPLOVAL_MODERATION_ORIGIN:origin,DIPLOVAL_NETLIFY_TOKEN:"fixture",DIPLOVAL_NETLIFY_SITE_ID:"fixture",DIPLOVAL_MODERATION_SESSION_SECRET:"s".repeat(43),DIPLOVAL_MODERATION_USERS:JSON.stringify(users),DIPLOVAL_PARTICIPATION_ADMIN:mode,DIPLOVAL_PARTICIPATION_REGION:"eu-central-1",DIPLOVAL_PARTICIPATION_TEST_KEY:key.toString("base64"),DIPLOVAL_PARTICIPATION_GRANTS:JSON.stringify(grants)};
 const h=createHandler({env,fetcher:never,store:{getWithMetadata:never,set:never},createModularAdmin:({verifySession})=>createParticipationAdminRuntime({env,verifySession,getStore:opts=>{calls.push(opts);return raw}})});
 async function login(user){const r=await h(new Request(endpoint+"?action=login",{method:"POST",headers:{origin,"X-Diploval-Moderation":"1","Content-Type":"application/json"},body:JSON.stringify({user,secret})}));assert.equal(r.status,200);return r.headers.get("set-cookie").split(";")[0]}
 async function request(cookie,action,{method="GET",body,query=""}={}){return h(new Request(endpoint+"?action="+action+query,{method,headers:{cookie,origin,"X-Diploval-Moderation":"1","Content-Type":"application/json"},...(body?{body:JSON.stringify(body)}:{})}))}
 async function seed(){const encrypted=createEncryptedStore({store:raw,key});await encrypted.set(path,JSON.stringify({schemaVersion:1,id,receivedAt:"2026-12-07T18:00:00Z",analysisState:"pending",contribution:{dossierId,referenceVersion:config.referenceVersion,questionnaireVersion:version,pathId:"avis",answers:{"avis-egalite":"rather-insufficient"},noticeRead:true,noticeVersion:"recette-fictive"}}),{onlyIfNew:true})}
 return {env,h,calls,login,request,seed}
}
const scope="&dossier="+dossierId+"&version="+version;
test("default and production modes never open a storage",async()=>{for(const mode of ["","production"]){const f=fixture(mode),cookie=await f.login("reviewer");assert.deepEqual(await (await f.request(cookie,"modular-versions")).json(),{enabled:false,versions:[]});assert.equal(f.calls.length,0)}});
test("outside grants return empty catalogue and cannot enumerate",async()=>{const f=fixture(),cookie=await f.login("outside");assert.deepEqual(await (await f.request(cookie,"modular-versions")).json(),{enabled:true,versions:[]});assert.equal((await f.request(cookie,"modular-list",{query:scope})).status,403);assert.equal(f.calls.length,0)});
test("existing session reads encrypted fixture; observer cannot decide; reviewer can",async()=>{const f=fixture();await f.seed();const cookie=await f.login("reviewer"),observer=await f.login("observer");const catalogue=await (await f.request(cookie,"modular-versions")).json();assert.equal(catalogue.versions.length,1);assert.equal(f.calls.length,0);const list=await f.request(cookie,"modular-list",{query:scope});assert.equal(list.status,200);assert.equal((await list.json()).records[0].id,id);assert.deepEqual(f.calls,[{name:"diploval-participation-recette-v1",region:"eu-central-1",consistency:"strong"}]);const query=scope+"&receipt="+id,read=await (await f.request(cookie,"modular-read",{query})).json();const body={expectedEtag:read.etag,state:"accepted",reason:"Recette fictive"};assert.equal((await f.request(observer,"modular-review",{method:"PUT",body,query})).status,403);assert.equal((await f.request(cookie,"modular-review",{method:"PUT",body,query})).status,200);const result=await f.request(cookie,"modular-analyze",{method:"POST",body:{ids:[id]},query:scope});assert.equal(result.status,200);assert.equal((await result.json()).publicationAuthorized,false)});
test("legacy credential rotation revokes existing cookie",async()=>{const f=fixture(),cookie=await f.login("reviewer");const users=JSON.parse(f.env.DIPLOVAL_MODERATION_USERS);users.reviewer.sha256="a".repeat(64);f.env.DIPLOVAL_MODERATION_USERS=JSON.stringify(users);assert.equal((await f.request(cookie,"modular-versions")).status,401);assert.equal(f.calls.length,0)});

test("authenticated end-to-end recipe accepts only server-created fixture",async()=>{const f=fixture(),observer=await f.login("observer"),reviewer=await f.login("reviewer");assert.equal((await f.request(observer,"modular-recipe-submit",{method:"POST",body:{},query:scope})).status,403);assert.equal((await f.request(reviewer,"modular-recipe-submit",{method:"POST",body:{answers:"arbitrary"},query:scope})).status,400);assert.equal(f.calls.length,0);const r=await f.request(reviewer,"modular-recipe-submit",{method:"POST",body:{},query:scope});assert.equal(r.status,200);const receipt=await r.json();assert.equal(receipt.fictional,true);assert.equal(receipt.accepted,true);const list=await (await f.request(reviewer,"modular-list",{query:scope})).json();assert.equal(list.records[0].id,receipt.receipt);const read=await (await f.request(reviewer,"modular-read",{query:scope+"&receipt="+receipt.receipt})).json();assert.match(read.record.contribution.answers["avis-avis-libre"],/RECETTE FICTIVE/);});
