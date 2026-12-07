import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {createVersionRegistry} from "./version-registry.mjs";
import {evaluate} from "./engine.mjs";
const c=JSON.parse(fs.readFileSync(new URL("../v04/droit-candidat-v1.json",import.meta.url),"utf8"));
const p={enabled:true,status:"open",opens:"2026-12-01",closes:null,referenceVersion:c.referenceVersion,dossierId:c.dossierId,questionnaireVersion:c.questionnaireVersion,noticeVersion:"demo-notice-v1"};
test("candidate not active by default",async()=>{const r=createVersionRegistry({snapshots:[c]});const x=await r.loadConfiguration(c.dossierId,c.questionnaireVersion);assert.equal(x.policy.enabled,false);assert.equal(await r.loadConfiguration(c.dossierId,"unknown"),null)});
test("immutable questionnaire, independent from editor object",async()=>{const draft=structuredClone(c),r=createVersionRegistry({snapshots:[draft]});draft.paths[0].label="modified";const x=await r.loadConfiguration(c.dossierId,c.questionnaireVersion);assert.equal(x.config.paths[0].label,c.paths[0].label);assert.ok(Object.isFrozen(x.config.paths[0].modules[0].questions[0]))});
test("duplicate version or concurrent active versions refused",()=>{assert.throws(()=>createVersionRegistry({snapshots:[c,c]}));const other={...c,questionnaireVersion:"droit-modulaire-v2"};assert.throws(()=>createVersionRegistry({snapshots:[c,other],activation:[p,{...p,questionnaireVersion:other.questionnaireVersion}]}))});
test("semantic options and conditional paths",()=>{const a=evaluate(c,"experience",{"experience-vecu":"started"}),b=evaluate(c,"experience",{"experience-vecu":"abandoned-before-start"});assert.ok(a.visible.includes("experience-issue")&&!a.visible.includes("experience-abandon"));assert.ok(b.visible.includes("experience-abandon")&&!b.visible.includes("experience-issue"));assert.equal(c.paths.flatMap(p=>p.modules.flatMap(m=>m.questions)).filter(q=>q.id.startsWith("proposals-ref-")).length,13)});
test("explicit server policy only",async()=>{const r=createVersionRegistry({snapshots:[c],activation:[p]});assert.equal((await r.loadConfiguration(c.dossierId,c.questionnaireVersion)).policy.enabled,true);assert.throws(()=>createVersionRegistry({snapshots:[c],activation:[{...p,referenceVersion:"wrong"}]}))});

test("provisional positional option IDs refused even in a stable named version",()=>{const bad=structuredClone(c);bad.paths[0].modules[0].questions[0].options[0].id="opt-1";assert.throws(()=>createVersionRegistry({snapshots:[bad]}),/provisoires/)});
