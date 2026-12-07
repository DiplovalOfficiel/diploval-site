import test from "node:test";
import assert from "node:assert/strict";
import {createModularAdminBridge} from "./modular-admin-bridge.mjs";
const id="00000000-0000-4000-8000-000000000001";
const who={user:"reviewer"};
const query=new URLSearchParams({dossier:"droit",version:"v1",receipt:id});
function args(action,method="GET",body={}){return {action,request:{method},who,query,readBody:async()=>body}}
function fixture(){
 const calls=[];
 const service={async read(a){calls.push(a);return {record:{receivedAt:"2026-12-07",analysisState:"pending",contribution:{pathId:"avis",answers:{x:"secret fictif"}}},etag:"test"}},async review(a){calls.push(a);return {state:a.state}},async analyze(a){calls.push(a);return {total:a.ids.length}}};
 const bridge=createModularAdminBridge({enabled:true,service,listVersions:async()=>[{dossierId:"droit",version:"v1",label:"Droit"}],listReceiptIds:async()=>({ids:[id],hasMore:false})});
 return {calls,bridge};
}
test("disabled capability and actions",async()=>{const b=createModularAdminBridge();assert.deepEqual(await b(args("modular-versions")),{enabled:false,versions:[]});await assert.rejects(b(args("modular-list")),{status:503})});
test("private session required",async()=>{const {bridge:b}=fixture();await assert.rejects(b({...args("modular-versions"),who:null}),{status:401})});
test("catalogue scope before access",async()=>{const {bridge:b,calls}=fixture();await assert.rejects(b({...args("modular-read"),query:new URLSearchParams({dossier:"autre",version:"v1",receipt:id})}),{status:403});assert.equal(calls.length,0)});
test("queue uses minimal projection",async()=>{const {bridge:b}=fixture();const x=await b(args("modular-list"));assert.equal(x.records.length,1);assert.ok(!JSON.stringify(x).includes("secret fictif"))});
test("review rejects client authority and forwards allowed fields",async()=>{const {bridge:b,calls}=fixture();await assert.rejects(b(args("modular-review","PUT",{state:"accepted",staffId:"fake"})),{status:400});assert.equal(calls.length,0);assert.equal((await b(args("modular-review","PUT",{state:"accepted",expectedEtag:"test",reason:"Motif test"}))).state,"accepted")});
test("analysis rejects duplicate or malformed identifiers",async()=>{const {bridge:b}=fixture();await assert.rejects(b(args("modular-analyze","POST",{ids:[id,id]})),{status:400});assert.equal((await b(args("modular-analyze","POST",{ids:[id]}))).total,1)});
