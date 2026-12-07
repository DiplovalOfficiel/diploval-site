import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {prepareConsultations} from "../../../Diploval_Site_Complet_v20_2_Inscription_Zoom/scripts/consultations.mjs";
const config=JSON.parse(fs.readFileSync(new URL("../v04/droit-candidat-v1.json",import.meta.url),"utf8"));
const template=new URL("../../../Diploval_Site_Complet_v20_2_Inscription_Zoom/scripts/templates/consultation.template",import.meta.url);
function fixture(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),"diploval-preview-"));
 fs.mkdirSync(path.join(root,"scripts/templates"),{recursive:true});
 fs.copyFileSync(template,path.join(root,"scripts/templates/consultation.template"));
 fs.mkdirSync(path.join(root,"assets"),{recursive:true});
 fs.writeFileSync(path.join(root,"assets/demo.pdf"),"%PDF-fictif");
 for(const name of ["index.html","propositions-contributions.html"])fs.writeFileSync(path.join(root,name),"<html><body></body></html>");
 const pub={id:config.dossierId,title:config.title,version:config.referenceVersion,pdf:"assets/demo.pdf",summary:"Essai fictif",participation_enabled:true,participation_question:config.objective,participation_status:"Consultation ouverte",participation_schedule:"Clôture annoncée ultérieurement"};
 return {root,pub,html:()=>fs.readFileSync(path.join(root,"dossiers",pub.id,"index.html"),"utf8"),cleanup:()=>fs.rmSync(root,{recursive:true,force:true})};
}
test("default generation keeps original Netlify form and no preview assets",()=>{const f=fixture();try{prepareConsultations(f.root,[f.pub]);const h=f.html();assert.match(h,/name="contribution-le-pouvoir-face-au-droit-version-1-0"/);assert.match(h,/data-netlify="true"/);assert.doesNotMatch(h,/id="modular-preview"/);assert.ok(!fs.existsSync(path.join(f.root,"assets/consultation-modular-preview.mjs")))}finally{f.cleanup()}});
test("explicit isolated preview replaces rather than duplicates form",()=>{const f=fixture();try{prepareConsultations(f.root,[f.pub],{modularPreview:config});const h=f.html();assert.match(h,/id="modular-preview"/);assert.match(h,/Mode essai/);assert.doesNotMatch(h,/id="dp-form"|data-netlify="true"/);const json=h.match(/<script type="application\/json" id="mp-config">([\s\S]*?)<\/script>/)[1];assert.deepEqual(JSON.parse(json),config);assert.match(h,/src="\/assets\/consultation-modular-preview.mjs"/);assert.ok(fs.existsSync(path.join(f.root,"assets/consultation-engine-preview.mjs")));const js=fs.readFileSync(path.join(f.root,"assets/consultation-modular-preview.mjs"),"utf8");assert.doesNotMatch(js,/fetch\s*\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage/)}finally{f.cleanup()}});
test("reference mismatch rejected",()=>{const f=fixture();try{assert.throws(()=>prepareConsultations(f.root,[f.pub],{modularPreview:{...config,referenceVersion:"wrong"}}),/Version de référence/)}finally{f.cleanup()}});
test("explicit preview prohibited in production",()=>{const f=fixture(),old=process.env.CONTEXT;try{process.env.CONTEXT="production";assert.throws(()=>prepareConsultations(f.root,[f.pub],{modularPreview:config}),/interdite en production/)}finally{if(old===undefined)delete process.env.CONTEXT;else process.env.CONTEXT=old;f.cleanup()}});

test("citizen receipt preview is isolated and cannot publish on production",()=>{const f=fixture(),release={notice:["Notice fictive"],noticeVersion:"demo",consentVersion:"demo",consentLabel:"Consentement fictif"};try{prepareConsultations(f.root,[f.pub],{modularPreview:config,modularCitizenPreview:release});assert.match(f.html(),/Recette fictive/);assert.match(f.html(),/id="mp-release"/);assert.match(f.html(),/"production":false/);assert.doesNotMatch(f.html(),/data-netlify="true"/);assert.ok(fs.existsSync(path.join(f.root,"assets/consultation-citizen-controls.mjs")));assert.ok(fs.existsSync(path.join(f.root,"assets/consultation-citizen-submit.mjs")))}finally{f.cleanup()}});
