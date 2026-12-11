// Exporte exclusivement des enveloppes chiffrées. Geler les mutations du pilote
// pendant la capture et la vérification indépendante des points de contrôle.
import {getStore} from "@netlify/blobs";
import {mkdtemp,writeFile,rm,readFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createEncryptedStore,decodeEncryptionKey} from "../../../netlify/lib/dialogue-encrypted-store.mjs";
import {seal} from "./offline-backup.mjs";
const prefix="modular-v1/le-pouvoir-face-au-droit/droit-modulaire-v1/";
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
async function inventory(store){
 let reader;
 if(journal){
  const key=decodeEncryptionKey((await readFile(keyFile,"utf8")).trim());
  try{reader=createEncryptedStore({store,key});}finally{key.fill(0);}
 }
 const ids=new Set();
 for await(const page of store.list({prefix,paginate:true})){
  for(const {key} of page.blobs){
   const id=key.slice(prefix.length);
   if(!key.startsWith(prefix)||!uuid.test(id)||ids.has(id))throw Error("Inventaire incohérent.");
   ids.add(id);
  }
 }
 return [...ids].sort();
}
async function run(){
 const [archive,cert,fingerprint,mode,keyFile]=process.argv.slice(2);
 const journal=mode==="retraits"&&Boolean(keyFile)&&process.argv.length===7;
 if(!archive||!cert||!fingerprint||(!journal&&process.argv.length!==5)||!process.env.NETLIFY_AUTH_TOKEN)throw Error("Accès opérateur existant et arguments de sauvegarde requis.");
 const store=getStore({siteID:"f67f9531-0b25-4748-8ef5-b8d475571472",token:process.env.NETLIFY_AUTH_TOKEN,name:"diploval-participation-privee-v1",region:"eu-central-1",consistency:"strong"});
 const ids=await inventory(store),records=[],etags=[];
 let total=0;
 for(const id of ids){
  const item=await store.getWithMetadata(prefix+id,{type:"json",consistency:"strong"});
  const envelope=item?.data;
  if(!item?.etag||envelope?.algorithm!=="AES-256-GCM"||envelope.version!==1||Object.keys(envelope).sort().join()!=="algorithm,iv,payload,tag,version")throw Error("Enveloppe manquante ou inattendue.");
  total+=Buffer.byteLength(JSON.stringify(envelope))+100;
  if(total>=63*1024*1024)throw Error("Lot trop volumineux pour cet outil.");
  etags.push(item.etag);
  if(reader){
   const current=await reader.getWithMetadata(prefix+id,{type:"json",consistency:"strong"});
   if(current?.etag!==item.etag||current.data.id!==id)throw Error("Objet modifié ou incohérent.");
   if(current.data.schemaVersion===1)continue;
   if(current.data.schemaVersion!==2||current.data.withdrawn!==true||current.data.contribution)throw Error("Preuve invalide.");
  }
  records.push({id,envelope});
 }
 for(let i=0;i<ids.length;i++){
  const meta=await store.getMetadata(prefix+ids[i],{consistency:"strong"});
  if(meta?.etag!==etags[i])throw Error("Écriture concurrente, export interrompu.");
 }
 if(JSON.stringify(ids)!==JSON.stringify(await inventory(store)))throw Error("Inventaire modifié.");
 const temp=await mkdtemp(join(tmpdir(),"dip-export-"));
 try{
  const path=join(temp,"enveloppes.json");await writeFile(path,JSON.stringify(records),{mode:0o600});
  console.log("Objets chiffrés :",records.length,"; empreinte :",await seal(path,archive,cert,fingerprint));
 }finally{await rm(temp,{recursive:true,force:true});}
}
run().catch(e=>{console.error("Export non confirmé.");process.exitCode=1;});
