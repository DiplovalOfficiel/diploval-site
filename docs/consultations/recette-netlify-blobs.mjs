// Recette opérateur : exclusivement deux espaces fictifs, aucun endpoint public.
import assert from "node:assert/strict";
import {randomBytes,randomUUID} from "node:crypto";
import {getStore} from "@netlify/blobs";
import {openParticipationStore} from "./v02/netlify-storage-adapter.mjs";
import {createEncryptedStore} from "../../netlify/lib/dialogue-encrypted-store.mjs";

if(process.env.DIPLOVAL_RECETTE_BLOBS!=="OUI"||process.env.CONTEXT==="production"||process.env.GITHUB_ACTIONS==="true")throw Error("Recette manuelle hors production uniquement.");
const siteID=process.env.NETLIFY_SITE_ID,token=process.env.NETLIFY_AUTH_TOKEN;
if(!siteID||!token)throw Error("Accès Netlify requis dans l'environnement local sécurisé.");
const region="eu-central-1",id=randomUUID(),dossierId="recette-fictive",version="v1";
const path="modular-v1/"+dossierId+"/"+version+"/"+id;
const key=randomBytes(32);
const rawStores=new Map(),allowed=new Set(["diploval-participation-recette-v1","diploval-participation-restauration-v1"]);
const factory=opts=>{
 if(!allowed.has(opts.name)||opts.region!==region)throw Error("Espace non autorisé.");
 const store=getStore({...opts,siteID,token});rawStores.set(opts.name,store);return store;
};
const source=openParticipationStore({getStore:factory,mode:"test",region});
const target=openParticipationStore({getStore:factory,mode:"restore",region});
const encrypted=createEncryptedStore({store:source,key});
const restored=createEncryptedStore({store:target,key});
const fixture={schemaVersion:1,id,fictional:true,contribution:"RECETTE UNIQUEMENT — aucune donnée personnelle"};
const updated={...fixture,analysisState:"accepted",history:[{state:"accepted",reason:"Recette fictive"}]};
let step="initialisation",ok=false,cleanup=true;
const touched=new Set();
try{
 step="écriture chiffrée";
 // Marquer avant écriture : une erreur réseau peut suivre une écriture réussie.
 touched.add("diploval-participation-recette-v1");
 const first=await encrypted.set(path,JSON.stringify(fixture),{onlyIfNew:true});
 assert.equal(first.modified,true);
 const read=await encrypted.getWithMetadata(path);
 assert.deepEqual(read.data,fixture);
 step="protection contre écrasement";
 assert.equal((await encrypted.set(path,JSON.stringify(updated),{onlyIfNew:true})).modified,false);
 assert.equal((await encrypted.set(path,JSON.stringify(updated),{onlyIfMatch:read.etag})).modified,true);
 assert.equal((await encrypted.set(path,JSON.stringify(fixture),{onlyIfMatch:read.etag})).modified,false);
 step="lecture forte et inventaire";
 const confirmed=await encrypted.getWithMetadata(path);
 assert.deepEqual(confirmed.data,updated);
 // Recherche de la référence unique dans les pages du dossier fictif.
 let found=false;
 for(let page=1;page<=100;page++){const r=await source.listReceiptIds({dossierId,version,page});if(r.ids.includes(id)){found=true;break}if(!r.hasMore)break}
 assert.ok(found);
 step="restauration séparée";
 const backup=await source.getWithMetadata(path);
 assert.equal(backup.data.algorithm,"AES-256-GCM");
 assert.ok(!JSON.stringify(backup.data).includes("aucune donnée personnelle"));
 touched.add("diploval-participation-restauration-v1");
 assert.equal((await target.set(path,JSON.stringify(backup.data),{onlyIfNew:true})).modified,true);
 assert.deepEqual((await restored.getWithMetadata(path)).data,updated);
 assert.equal((await target.set(path,JSON.stringify(backup.data),{onlyIfNew:true})).modified,false);
 step="refus de clé incorrecte";
 await assert.rejects(createEncryptedStore({store:target,key:randomBytes(32)}).getWithMetadata(path));
 ok=true;
}catch{console.error("RECETTE NON VALIDÉE — étape : "+step)}
finally{
 for(const name of touched){
  try{const store=rawStores.get(name);await store.delete(path);assert.equal(await store.getWithMetadata(path,{type:"json",consistency:"strong"}),null)}
  catch{cleanup=false;console.error("NETTOYAGE À VÉRIFIER — espace "+name+" ; référence fictive "+id)}
 }
 key.fill(0);
}
if(!ok||!cleanup)process.exitCode=1;
else console.log("RECETTE BLOBS VALIDÉE — écritures conditionnelles, inventaire, chiffrement, restauration, refus de clé incorrecte et nettoyage. Région demandée : "+region+".");
