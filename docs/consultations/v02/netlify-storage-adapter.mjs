// Adaptateur Netlify Blobs : aucune ouverture implicite de production.
const REGION="eu-central-1";
const names=Object.freeze({test:"diploval-participation-recette-v1",restore:"diploval-participation-restauration-v1",production:"diploval-participation-privee-v1"});
const ID=/^[a-z][a-z0-9-]{0,63}$/;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const fail=()=>{throw Error("Stockage modulaire non autorisé ou indisponible.")};
export function openParticipationStore({getStore,mode,region,productionApproved=false}={}){
 if(typeof getStore!=="function"||!Object.hasOwn(names,mode)||region!==REGION||(mode==="production"&&productionApproved!==true))fail();
 const raw=getStore({name:names[mode],region:REGION,consistency:"strong"});
 if(!raw||!["getWithMetadata","set","list"].every(k=>typeof raw[k]==="function"))fail();
 // Ne jamais exposer cet adaptateur au navigateur. Les autorisations par
 // dossier sont vérifiées par le service avant tout appel à listReceiptIds.
 const validKey=k=>typeof k==="string"&&/^modular-v1\/[a-z][a-z0-9-]{0,63}\/[a-z][a-z0-9-]{0,63}\/[0-9a-f-]{36}$/.test(k)&&UUID.test(k.split("/").at(-1));
 const getWithMetadata=(k,options={})=>{if(!validKey(k))fail();return raw.getWithMetadata(k,{type:"json",consistency:"strong"})};
 const set=(k,value,options={})=>{if(!validKey(k)||!options||Object.keys(options).some(k=>!["onlyIfNew","onlyIfMatch"].includes(k))||!(options.onlyIfNew===true&&options.onlyIfMatch===undefined||typeof options.onlyIfMatch==="string"&&options.onlyIfMatch.length>0&&options.onlyIfNew===undefined))fail();return raw.set(k,value,options)};
 async function listReceiptIds({dossierId,version,page=1,limit=25}={}){
  if(typeof dossierId!=="string"||!ID.test(dossierId)||typeof version!=="string"||!ID.test(version)||!Number.isInteger(page)||page<1||page>100||!Number.isInteger(limit)||limit<1||limit>25)fail();
  const prefix="modular-v1/"+dossierId+"/"+version+"/",offset=(page-1)*limit;
  const ids=[];let skipped=0;const seen=new Set();
  for await(const batch of raw.list({prefix,paginate:true})){
   if(!Array.isArray(batch?.blobs))fail();
   for(const item of batch.blobs){
    if(typeof item?.key!=="string"||!item.key.startsWith(prefix)||!validKey(item.key))fail();
    const id=item.key.slice(prefix.length);
    if(seen.has(id))fail();seen.add(id);
    if(skipped<offset){skipped++;continue}
    if(ids.length===limit)return {ids,hasMore:true};
    ids.push(id);
   }
  }
  return {ids,hasMore:false};
 }
 return Object.freeze({getWithMetadata,set,listReceiptIds});
}
