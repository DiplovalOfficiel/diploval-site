import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {fromPublicationDraft} from "./cms-adapter.mjs";
const fixtures=JSON.parse(fs.readFileSync(new URL("./fixtures.json",import.meta.url),"utf8"));
const clone=x=>JSON.parse(JSON.stringify(x));
function publication(c){return {id:c.dossierId,title:c.title,version:c.referenceVersion,participation_draft:{questionnaireVersion:c.questionnaireVersion,objective:c.objective,scope:c.scope,paths:clone(c.paths)}}}
test("historical publication unchanged",()=>assert.equal(fromPublicationDraft({id:"old"}),null));
test("empty CMS object ignored",()=>assert.equal(fromPublicationDraft({participation_draft:{paths:[],objective:""}}),null));
test("three fixtures round trip",()=>fixtures.forEach(c=>assert.deepEqual(fromPublicationDraft(publication(c)),c)));
test("text default and empty condition",()=>{const p=publication(fixtures[2]),q=p.participation_draft.paths[0].modules[0].questions[0];delete q.maxLength;q.options=[];q.when={question:"",equals:""};assert.equal(fromPublicationDraft(p).paths[0].modules[0].questions[0].maxLength,1500)});
test("partial draft rejected",()=>assert.throws(()=>fromPublicationDraft({id:"test",participation_draft:{objective:"En cours"}})));
test("half-filled condition rejected",()=>{const p=publication(fixtures[0]);p.participation_draft.paths[0].modules[0].questions[0].when={question:"x"};assert.throws(()=>fromPublicationDraft(p))});
test("stale options on free text rejected",()=>{const p=publication(fixtures[2]);p.participation_draft.paths[0].modules[0].questions[0].options=[{id:"x",label:"X"}];assert.throws(()=>fromPublicationDraft(p))});
