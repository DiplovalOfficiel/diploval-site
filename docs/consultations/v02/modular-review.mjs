// Pont privé de modération — aucune route HTTP, aucun accès réel.
import {validateConfig,prepareContribution} from "./engine.mjs";
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const states=new Set(["pending","accepted","excluded"]);
const fail=code=>{throw Object.assign(Error("Opération indisponible."),{code})};
const canon=v=>Array.isArray(v)?v.map(canon):v!==null&&typeof v==="object"?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canon(v[k])])):v;
const equal=(a,b)=>JSON.stringify(canon(a))===JSON.stringify(canon(b));
export function createModularReview({enabled=false,privateStore,access,now}={}){
 if(enabled!==true)return {read:async()=>fail("disabled"),review:async()=>fail("disabled"),forAnalysis:async()=>fail("disabled")};
 if(!privateStore||typeof privateStore.getWithMetadata!=="function"||typeof privateStore.set!=="function"||!access||typeof access.authorize!=="function"||typeof access.resolveStaff!=="function"||typeof now!=="function")fail("configuration");
 // config vient du registre serveur, jamais directement du navigateur.
 async function permitted(principal,action,config){
  validateConfig(config);
  if(await access.authorize(principal,action,{consultationId:config.dossierId})!==true)fail("forbidden");
 }
 async function load({principal,config,id},action){
  await permitted(principal,action,config);
  if(typeof id!=="string"||!UUID.test(id))fail("id");
  const key="modular-v1/"+config.dossierId+"/"+config.questionnaireVersion+"/"+id;
  const found=await privateStore.getWithMetadata(key,{type:"json",consistency:"strong"});
  const r=found?.data,c=r?.contribution;
  if(found?.etag&&r?.schemaVersion===2&&r.id===id&&r.withdrawn===true)fail("withdrawn");
  if(!found?.etag||r?.schemaVersion!==1||r.id!==id||!states.has(r.analysisState)||!c||c.dossierId!==config.dossierId||c.questionnaireVersion!==config.questionnaireVersion||c.referenceVersion!==config.referenceVersion)fail("not-found");
  const clean=prepareContribution(config,c.pathId,c.answers);
  if(!equal(clean.answers,c.answers))fail("invalid-record");
  if(r.history!==undefined&&!Array.isArray(r.history))fail("invalid-record");
  return {key,record:r,etag:found.etag};
 }
 async function read(args){
  const found=await load(args,"read_private");
  const {privacy,...record}=found.record;
  return {record:{...record,...(privacy?{consent:{version:privacy.consentVersion,grantedAt:privacy.grantedAt}}:{})},etag:found.etag};
 }
 async function review(args){
  const {principal,config,expectedEtag,state,reason}=args;
  if(!states.has(state)||typeof reason!=="string"||reason.trim().length<4||reason.length>1000||typeof expectedEtag!=="string"||!expectedEtag)fail("decision");
  const {key,record,etag}=await load(args,"moderate");
  if(etag!==expectedEtag||record.analysisState===state)fail("conflict");
  const who=await access.resolveStaff(principal);
  if(!who||typeof who.staffId!=="string"||!who.staffId)fail("forbidden");
  const stamp=now();
  if(!(stamp instanceof Date)||!Number.isFinite(stamp.getTime()))fail("clock");
  const history=record.history||[];
  if(history.length>=100)fail("history-limit");
  const next={...record,analysisState:state,history:[...history,{from:record.analysisState,to:state,reason:reason.trim(),staffId:who.staffId,at:stamp.toISOString()}]};
  await permitted(principal,"moderate",config);
  try{await privateStore.set(key,JSON.stringify(next),{onlyIfMatch:etag})}catch{}
  const saved=await privateStore.getWithMetadata(key,{type:"json",consistency:"strong"});
  if(!saved?.etag||saved.etag===etag||!equal(saved.data,next))fail("write-unconfirmed");
  return {state,etag:saved.etag};
 }
 async function forAnalysis(args){
  const {record}=await load(args,"read_private");
  if(record.analysisState!=="accepted")fail("not-approved");
  const {dossierId,referenceVersion,questionnaireVersion,pathId,answers}=record.contribution;
  return {id:record.id,analysisState:record.analysisState,dossierId,referenceVersion,questionnaireVersion,pathId,answers};
 }
 return Object.freeze({read,review,forAnalysis});
}
