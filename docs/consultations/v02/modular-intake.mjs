// Raccordement privé expérimental. Pas de route HTTP, pas de stockage réel.
import {admitDraft} from "./admission.mjs";
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const fail=code=>{throw Object.assign(new Error("Contribution indisponible ou invalide."),{code})};
const canonical=v=>Array.isArray(v)?v.map(canonical):v!==null&&typeof v==="object"?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const equal=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
export function createModularIntake({enabled=false,privateStore,now}={}){
 if(enabled!==true)return async()=>fail("disabled");
 if(!privateStore||typeof privateStore.set!=="function"||typeof privateStore.getWithMetadata!=="function"||typeof now!=="function")fail("configuration");
 return async({config,policy,payload,requestId}={})=>{
  if(typeof requestId!=="string"||!UUID.test(requestId))fail("request-id");
  const stamp=now();
  if(!(stamp instanceof Date)||!Number.isFinite(stamp.getTime()))fail("clock");
  // Dates de consultation : jour civil Europe/Paris. Horodatage stocké UTC.
  const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Paris",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(stamp);
  const part=k=>parts.find(p=>p.type===k).value;
  const today=part("year")+"-"+part("month")+"-"+part("day");
  const admitted=admitDraft({config,policy,payload,today});
  const {privacy,...contribution}=admitted;
  const key="modular-v1/"+contribution.dossierId+"/"+contribution.questionnaireVersion+"/"+requestId;
  const record={schemaVersion:1,id:requestId,receivedAt:stamp.toISOString(),analysisState:"pending",contribution,...(privacy?{privacy:{...privacy,grantedAt:stamp.toISOString()}}:{})};
  const confirm=async()=>{
   let existing;try{existing=await privateStore.getWithMetadata(key,{type:"json",consistency:"strong"})}catch{fail("storage-unconfirmed")}
   if(!existing||!existing.etag)fail("storage-unconfirmed");
   if(existing.data?.schemaVersion!==1||existing.data.id!==requestId||!equal(existing.data.contribution,contribution)||!equal(existing.data.privacy?{consentVersion:existing.data.privacy.consentVersion,explicitConsent:existing.data.privacy.explicitConsent,withdrawalHash:existing.data.privacy.withdrawalHash}:undefined,privacy))fail("request-conflict");
   return {accepted:true,receipt:requestId};
  };
  // Ecriture conditionnelle : aucune modification d'un dossier existant.
  // Une erreur réseau peut survenir après écriture ; seule la relecture forte
  // du même contenu permet d'émettre un accusé de réception.
  try{await privateStore.set(key,JSON.stringify(record),{onlyIfNew:true})}catch{}
  return confirm();
 };
}
