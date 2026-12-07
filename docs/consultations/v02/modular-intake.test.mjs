import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {createModularIntake} from "./modular-intake.mjs";
const [config]=JSON.parse(fs.readFileSync(new URL("./fixtures.json",import.meta.url),"utf8"));
const policy={enabled:true,status:"open",opens:"2026-12-01",closes:"2026-12-31",dossierId:config.dossierId,referenceVersion:config.referenceVersion,questionnaireVersion:config.questionnaireVersion,noticeVersion:"demo-notice-v1"};
const payload={questionnaireVersion:config.questionnaireVersion,pathId:"avis",answers:{contact:"no"},noticeVersion:policy.noticeVersion,noticeRead:true};
const args={config,policy,payload,requestId:"00000000-0000-4000-8000-000000000001"};
const clock=()=>new Date("2026-12-07T18:00:00Z");
function fixture(){
 const map=new Map();
 const privateStore={async set(key,json,opts){assert.equal(opts.onlyIfNew,true);if(map.has(key))throw Error("conflict");map.set(key,{data:JSON.parse(json),etag:"test-etag"})},async getWithMetadata(key,opts){assert.equal(opts.consistency,"strong");return map.get(key)||null}};
 return {map,privateStore,run:createModularIntake({enabled:true,privateStore,now:clock})};
}
test("disabled by default",async()=>assert.rejects(createModularIntake()(args),{code:"disabled"}));
test("confirmed private write, minimal receipt and pending review",async()=>{const f=fixture();assert.deepEqual(await f.run(args),{accepted:true,receipt:args.requestId});assert.equal(f.map.size,1);assert.equal([...f.map.values()][0].data.analysisState,"pending")});
test("same submission retries without duplicate",async()=>{const f=fixture();await f.run(args);await f.run(args);assert.equal(f.map.size,1)});
test("same request ID with changed response rejected",async()=>{const f=fixture();await f.run(args);await assert.rejects(f.run({...args,payload:{...payload,answers:{contact:"yes"}}}),{code:"request-conflict"});assert.equal(f.map.size,1)});
test("invalid or closed submissions never written",async()=>{const f=fixture();await assert.rejects(f.run({...args,policy:{...policy,status:"closed"}}));await assert.rejects(f.run({...args,requestId:"bad"}));assert.equal(f.map.size,0)});
test("no receipt before confirmed persistence",async()=>{const privateStore={async set(){throw Error("network")},async getWithMetadata(){return null}};await assert.rejects(createModularIntake({enabled:true,privateStore,now:clock})(args),{code:"storage-unconfirmed"})});
test("Paris closing date respected",async()=>{const f=fixture();const run=createModularIntake({enabled:true,privateStore:f.privateStore,now:()=>new Date("2026-12-31T23:30:00Z")});await assert.rejects(run(args),{code:"closed"});assert.equal(f.map.size,0)});
