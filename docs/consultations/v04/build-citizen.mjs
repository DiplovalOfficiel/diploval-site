// Exécuté après la génération du site, sans modifier l’essai public.
import {readFile, writeFile, mkdir, copyFile} from "node:fs/promises";
import {join} from "node:path";
import {loadApprovedRelease} from "../../../netlify/lib/participation-release.mjs";
import config from "./droit-candidat-v1.json" with {type:"json"};
const env=process.env;
const preview=env.CONTEXT==="deploy-preview"&&env.REVIEW_ID==="71";
const approved=env.CONTEXT==="production"&&loadApprovedRelease();
if(preview||approved){
 const root="Diploval_Site_Complet_v20_2_Inscription_Zoom";
 const dir=join(root,"participation-droit");
 await mkdir(dir,{recursive:true});
 const notice=preview?{noticeVersion:"fixture",consentVersion:"fixture",notice:["Recette privée sur données fictives. Pour la vérification, choisissez Donner mon avis, puis Plutôt insuffisantes à la première question. Laissez les autres réponses vides."],consentLabel:"J’accepte l’envoi de cet exemple fictif."}:approved.release;
 const json=v=>JSON.stringify(v).replaceAll("<","\\u003c");
 const original=await readFile(join(root,"essai-consultation-droit.html"),"utf8");
 const style=original.match(/<style>[\s\S]*?<\/style>/)?.[0]||"";
 const collect=preview||env.DIPLOVAL_PARTICIPATION_COLLECTION==="ouverte";
 const title=preview?"Recette privée du parcours citoyen":"Contribuer au dossier Le pouvoir face au droit";
 const form=collect?'<section id="citizen"><h2>Choisir mon parcours</h2><div id="mp-paths" class="dp-entry-grid"></div><div id="mp-stage" class="dp-card"></div><script type="application/json" id="mp-config">'+json(config)+'</script></section>':'<p>Le recueil des réponses est fermé.</p>';
 await writeFile(join(dir,"index.html"),'<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>'+title+'</title><link rel="stylesheet" href="/styles.css">'+style+'<main><h1>'+title+'</h1>'+(preview?'<p>'+notice.notice[0]+'</p>':'')+form+'<section id="retrait"><h2>Retirer ma contribution</h2></section><p><a href="mailto:consultations@diploval.fr">Contacter Diploval</a></p></main><script type="application/json" id="release">'+json({...notice,production:true})+'</script><script type="module" src="./start.mjs"></script></html>');
 for(const name of ["citizen-submit","citizen-form-controls"]){
  const source=await readFile(new URL("./"+name+".mjs",import.meta.url),"utf8");
  await writeFile(join(dir,name+".mjs"),source.replace("../v02/engine.mjs","/assets/consultation-essai-engine.mjs"));
 }
 await copyFile(new URL("./start.mjs",import.meta.url),join(dir,"start.mjs"));
}
