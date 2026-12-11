// Client candidate, not linked by the published site.
import {evaluate} from "../v02/engine.mjs";
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
export async function prepareCitizenSubmission({config,pathId,answers,noticeVersion,consentVersion,noticeRead,explicitConsent,cryptoProvider=globalThis.crypto}){
 if(noticeRead!==true||explicitConsent!==true||!noticeVersion||!consentVersion)throw Error("Le consentement explicite et la notice sont nécessaires.");
 const evaluated=evaluate(config,pathId,answers);
 if(!evaluated.valid)throw Error("Vérifiez les réponses.");
 const requestId=cryptoProvider.randomUUID(),withdrawalCode=hex(cryptoProvider.getRandomValues(new Uint8Array(32)));
 const withdrawalHash=hex(new Uint8Array(await cryptoProvider.subtle.digest("SHA-256",new TextEncoder().encode(withdrawalCode))));
 const body=JSON.stringify({dossierId:config.dossierId,version:config.questionnaireVersion,requestId,payload:{questionnaireVersion:config.questionnaireVersion,pathId,answers:evaluated.answers,noticeVersion,noticeRead:true,consentVersion,explicitConsent:true,withdrawalHash}});
 // Keep this frozen request in memory for retries; the withdrawal secret is not transmitted.
 return Object.freeze({receipt:requestId,withdrawalCode,body});
}
export async function transmitCitizenSubmission(prepared,{fetcher=globalThis.fetch}={}){
 const r=await fetcher("/api/participation",{method:"POST",headers:{"Content-Type":"application/json","X-Diploval-Participation":"1"},credentials:"same-origin",cache:"no-store",body:prepared.body});
 if(r.status!==202)throw Error("Envoi non confirmé. Conservez votre référence et réessayez avec les mêmes réponses.");
 const result=await r.json();if(result.accepted!==true||result.receipt!==prepared.receipt)throw Error("Accusé non confirmé.");
 return {receipt:prepared.receipt,withdrawalCode:prepared.withdrawalCode};
}
