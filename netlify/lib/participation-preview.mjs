import {createHash, webcrypto} from "node:crypto";
import candidate from "../../docs/consultations/v04/droit-candidat-v1.json" with {type:"json"};
import {prepareCitizenSubmission} from "../../docs/consultations/v04/citizen-submit.mjs";
import {createPublicIntakeHandler, createPublicWithdrawalHandler} from "../../docs/consultations/v02/public-intake-handler.mjs";
import {createModularIntake} from "../../docs/consultations/v02/modular-intake.mjs";
import {createCitizenWithdrawal} from "../../docs/consultations/v02/citizen-withdrawal.mjs";
import {createEncryptedStore} from "./dialogue-encrypted-store.mjs";

export const previewPath = "/recette-pr71";
const origin = "https://deploy-preview-71--melodic-mermaid-1857d7.netlify.app";
const siteId = "f67f9531-0b25-4748-8ef5-b8d475571472";
const config = {...candidate,scope:"Recette fictive des huit axes"};
const policy = {enabled:true,status:"open",opens:"2026-01-01",closes:null,
  dossierId:config.dossierId,questionnaireVersion:config.questionnaireVersion,
  referenceVersion:config.referenceVersion,noticeVersion:"fixture",consentVersion:"fixture",requireExplicitConsent:true};
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const reply = (value,status=200,type="text/plain; charset=utf-8") => new Response(value,{status,headers:{
  "Content-Type":type,"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer","X-Robots-Tag":"noindex","X-Content-Type-Options":"nosniff"}});
const recordKey = id => ["modular-v1",config.dossierId,config.questionnaireVersion,id].join("/");
const encryptionKey = code => createHash("sha256").update("pr71-fixture-only:"+code).digest();
function requestFor(body,path) {
  return new Request(origin+path,{method:"POST",headers:{origin,"content-type":"application/json","x-diploval-participation":"1"},body});
}
const client = `
const result=document.querySelector("output");
const button=document.querySelector("#cycle");
const probe=document.querySelector("#probe");
let pending;
button.onclick=async()=>{
 button.disabled=true;
 try {
  if(!pending){
   const sent=await fetch(location.pathname,{method:"POST",headers:{"X-Recette":"creation"}});
   if(sent.status!==202)throw Error("Création HTTP "+sent.status);
   pending=await sent.json();
  }
  const removed=await fetch(location.pathname,{method:"POST",headers:{"X-Recette":"retrait","X-Reference":pending.receipt,"X-Fixture":pending.code}});
  if(removed.status!==200)throw Error("Retrait ou nettoyage HTTP "+removed.status);
  pending=null;
  result.textContent="Envoi 202, répétition confirmée, retrait 200, absence de la fixture vérifiée. ";
 }catch(e){result.textContent=e.message;}finally{button.disabled=false;}
};
probe.onclick=async()=>{
 probe.disabled=true;
 try{
  for(let i=0;i<18;i++){
   if(i>=10)await new Promise(resolve=>setTimeout(resolve,2000));
   const check=await fetch(location.pathname+"?sonde",{cache:"no-store"});
   if(check.status===429){result.textContent="Limitation HTTP 429 observée à la requête "+(i+1)+".";return;}
   if(check.status!==200||await check.text()!=="sonde-pr71"){result.textContent="Sonde non confirmée : HTTP "+check.status;return;}
  }
  result.textContent="Aucun 429 observé sur 18 contrôles sans écriture.";
 }catch(e){result.textContent=e.message;}finally{probe.disabled=false;}
};`;
const page='<!doctype html><html lang="fr"><meta charset="utf-8"><title>Recette privée PR 71</title><h1>Recette privée PR 71</h1><p>Une réponse fictive sera créée, retirée puis supprimée. Le contrôle anti-abus est indépendant et effectue au plus dix-huit lectures.</p><button id="cycle">Exécuter la recette fictive</button> <button id="probe">Vérifier la limitation</button> <output aria-live="polite"></output><script src="?script"></script></html>';

export async function preview(request,context,getDeployStore){
 const url=new URL(request.url);
 if(url.origin!==origin||url.pathname!==previewPath||context.site?.id!==siteId||
    context.deploy?.context!=="deploy-preview"||context.deploy.published!==false||!context.deploy.id)return reply(null,404);
 if(request.method==="GET"&&url.search==="?script")return reply(client,200,"application/javascript");
 if(request.method==="GET"&&url.search==="?sonde")return reply("sonde-pr71");
 if(url.search)return reply(null,404);
 if(request.method==="GET")return reply(page,200,"text/html; charset=utf-8");
 if(request.method==="HEAD")return reply(null,204);
 if(request.method!=="POST"||request.headers.get("origin")!==origin||request.body)return reply(null,403);
 const rateLimit=async()=>Boolean(context.ip);
 const mode=request.headers.get("x-recette");
 if(mode!=="creation"&&mode!=="retrait")return reply(null,400);
 try {
  const raw=getDeployStore({name:"pr71-fixtures",region:"eu-central-1",consistency:"strong"});
  const now=()=>new Date();
  if(mode==="creation"){
   const fixture=await prepareCitizenSubmission({config,pathId:"avis",answers:{"avis-egalite":"rather-insufficient"},
     noticeVersion:"fixture",consentVersion:"fixture",explicitConsent:true,noticeRead:true,cryptoProvider:webcrypto});
   const privateStore=createEncryptedStore({store:raw,key:encryptionKey(fixture.withdrawalCode)});
   const intake=createModularIntake({enabled:true,privateStore,now});
   const handler=createPublicIntakeHandler({enabled:true,origin,rateLimit,service:{submit: args=>intake({...args,config,policy})}});
   const key=recordKey(fixture.receipt);
   try {
    for(let i=0;i<2;i++){
     const response=await handler(requestFor(fixture.body,"/api/participation"));
     if(response.status!==202||(await response.json()).receipt!==fixture.receipt)throw Error();
    }
    const envelope=await raw.get(key,{type:"json",consistency:"strong"});
    if(envelope?.algorithm!=="AES-256-GCM")throw Error();
    return reply(JSON.stringify({receipt:fixture.receipt,code:fixture.withdrawalCode}),202,"application/json");
   } catch {
    await raw.delete(key);
    return reply(null,503);
   }
  }
  const receipt=request.headers.get("x-reference"),code=request.headers.get("x-fixture");
  if(!uuid.test(receipt)||!/^[a-f0-9]{64}$/.test(code))return reply(null,400);
  const privateStore=createEncryptedStore({store:raw,key:encryptionKey(code)});
  const withdraw=createCitizenWithdrawal({enabled:true,privateStore,now});
  const handler=createPublicWithdrawalHandler({enabled:true,origin,rateLimit,withdraw});
  const response=await handler(requestFor(JSON.stringify({dossierId:config.dossierId,version:config.questionnaireVersion,receipt,withdrawalCode:code}),"/api/participation/retrait"));
  if(response.status!==200)return reply(null,response.status);
  const key=recordKey(receipt);
  const saved=await privateStore.getWithMetadata(key);
  if(saved?.data?.withdrawn!==true||saved.data.contribution)return reply(null,503);
  await raw.delete(key);
  return reply(null,await raw.get(key,{consistency:"strong"})===null?200:503);
 }catch{return reply(null,503);}
}

// Browser exercise of the real citizen controls. Only one fixed synthetic answer is admitted.
export async function previewCitizen(request,context,getDeployStore){
 const url=new URL(request.url);
 if(url.origin!==origin||context.site?.id!==siteId||context.deploy?.context!=="deploy-preview"||
    context.deploy.published!==false||!context.deploy.id||url.search)return reply(null,404);
 const rateLimit=async()=>Boolean(context.ip);
 const matches=({dossierId,version})=>dossierId===config.dossierId&&version===config.questionnaireVersion;
 const storage=hash=>{
  const raw=getDeployStore({name:"pr71-citizen-fixtures",region:"eu-central-1",consistency:"strong"});
  return {raw,privateStore:createEncryptedStore({store:raw,key:encryptionKey(hash)})};
 };
 if(url.pathname==="/api/participation"){
  const submit=async args=>{
   const p=args.payload;
   if(!matches(args)||p.pathId!=="avis"||Object.keys(p.answers||{}).length!==1||
     p.answers["avis-egalite"]!=="rather-insufficient"||!/^[a-f0-9]{64}$/.test(p.withdrawalHash))throw Object.assign(Error(),{code:"answers"});
   const {privateStore}=storage(p.withdrawalHash);
   return createModularIntake({enabled:true,privateStore,now:()=>new Date()})({...args,config,policy});
  };
  return createPublicIntakeHandler({enabled:true,origin,rateLimit,service:{submit}})(request);
 }
 if(url.pathname!=="/api/participation/retrait")return reply(null,404);
 const withdraw=async args=>{
  if(!matches(args))throw Object.assign(Error(),{code:"unverified"});
  const hash=createHash("sha256").update(args.withdrawalCode).digest("hex");
  const {raw,privateStore}=storage(hash);
  const result=await createCitizenWithdrawal({enabled:true,privateStore})(args);
  const key=recordKey(args.receipt);
  const saved=await privateStore.getWithMetadata(key);
  if(saved?.data?.withdrawn!==true||saved.data.contribution)throw Error();
  await raw.delete(key);
  if(await raw.get(key,{consistency:"strong"})!==null)throw Error();
  return result;
 };
 return createPublicWithdrawalHandler({enabled:true,origin,rateLimit,withdraw})(request);
}
