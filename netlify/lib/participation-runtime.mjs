// Composition Netlify, collecte publique maintenue fermée.
import {createHash,randomUUID} from "node:crypto";
import {loadApprovedRelease,trustedReleaseEnvironment} from "./participation-release.mjs";
import {decodeEncryptionKey} from "./dialogue-encrypted-store.mjs";
import {createModeratorAccess} from "./dialogue-moderator-access.mjs";
import {createParticipationService} from "../../docs/consultations/v02/participation-service.mjs";
import {createModularAdminBridge} from "../../docs/consultations/v02/modular-admin-bridge.mjs";
import {openParticipationStore} from "../../docs/consultations/v02/netlify-storage-adapter.mjs";
import {createVersionRegistry} from "../../docs/consultations/v02/version-registry.mjs";
// Config is bundled via static JSON import; no editorial draft or browser data.
import candidate from "../../docs/consultations/v04/droit-candidat-v1.json" with {type:"json"};
const fail=()=>{throw Object.assign(Error("Configuration privée modulaire incomplète."),{status:503})};
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
export function createParticipationAdminRuntime({env,getStore,verifySession,now=()=>new Date()}={}){
 const mode=env?.DIPLOVAL_PARTICIPATION_ADMIN;
 const isRecipe=mode==="recette",isProduction=mode==="production";
 if(!isRecipe&&!isProduction)return null;
 const approved=isProduction&&loadApprovedRelease();
 if(isProduction&&(!approved||!trustedReleaseEnvironment(env)))return null;
 if(typeof getStore!=="function"||typeof verifySession!=="function"||env.DIPLOVAL_PARTICIPATION_REGION!=="eu-central-1")fail();
 let grants;try{grants=JSON.parse(env.DIPLOVAL_PARTICIPATION_GRANTS)}catch{fail()}
 if(!grants||typeof grants!=="object"||Array.isArray(grants)||!Object.keys(grants).length)fail();
 // Internal identifiers are derived from authenticated account names, never client input.
 // This also supports existing logins containing punctuation such as @.
 const internalId=user=>"staff-"+createHash("sha256").update(user,"utf8").digest("hex");
 const internalGrants=new Map(Object.keys(grants).map(user=>[internalId(user),grants[user]]));
 const verifyMappedSession=async request=>{
  const session=await verifySession(request);
  return session&&typeof session.staffId==="string"&&session.staffId.length>0?{...session,staffId:internalId(session.staffId)}:null;
 };
 const loadGrants=async staffId=>internalGrants.get(staffId)||null;
 const config=structuredClone(isRecipe?candidate:approved.config);
 // The only admitted submissions here are server-generated fixtures.
 const policy={enabled:true,status:"open",opens:"2026-12-07",closes:null,dossierId:config.dossierId,questionnaireVersion:config.questionnaireVersion,referenceVersion:config.referenceVersion,noticeVersion:"recette-fictive-v1"};
 const registry=createVersionRegistry({snapshots:[config],activation:isRecipe?[policy]:[]});
 const access=createModeratorAccess({verifySession:verifyMappedSession,loadGrants});
 let store,service;
 function ensure(){
  if(!service){
   const key=decodeEncryptionKey(isRecipe?env.DIPLOVAL_PARTICIPATION_TEST_KEY:env.DIPLOVAL_PARTICIPATION_KEY);
   try{store=openParticipationStore({getStore,mode:isRecipe?"test":"production",region:env.DIPLOVAL_PARTICIPATION_REGION,productionApproved:isProduction});
    service=createParticipationService({enabled:true,store,key,verifySession:verifyMappedSession,loadGrants,loadConfiguration:registry.loadConfiguration,now});
   }finally{key.fill(0)}
  }
  return service;
 }
 const canRead=async request=>{
  const who=await access.authenticate(request);
  return !!who&&await access.authorize(who.principal,"read_private",{consultationId:config.dossierId});
 };
 const bridge=createModularAdminBridge({enabled:true,service:{
  read:args=>ensure().read(args),review:args=>ensure().review(args),analyze:args=>ensure().analyze(args)
 },listVersions:async request=>await canRead(request)?[{dossierId:config.dossierId,version:config.questionnaireVersion,label:(isRecipe?"RECETTE FICTIVE — ":"")+config.title}]:[],
 listReceiptIds:async args=>{if(!await canRead(args.request)||args.dossierId!==config.dossierId||args.version!==config.questionnaireVersion)throw Object.assign(Error("Accès refusé."),{status:403});ensure();return store.listReceiptIds(args)}});
 return async args=>{
  if(args.action==="modular-versions"){
   const result=await bridge(args);
   const who=await access.authenticate(args.request);
   const canSubmit=isRecipe&&!!who&&await access.authorize(who.principal,"moderate",{consultationId:config.dossierId});
   return {...result,recipeSubmit:canSubmit};
  }
  if(args.action==="modular-read"){
   const result=await bridge(args);
   const path=config.paths.find(p=>p.id===result.record.contribution.pathId);
   const answers=result.record.contribution.answers;
   const presentation=path?path.modules.flatMap(m=>m.questions).filter(q=>Object.hasOwn(answers,q.id)).map(q=>({question:q.theme?q.theme+" — "+q.label:q.label,answer:q.type==="text"?answers[q.id]:(Array.isArray(answers[q.id])?answers[q.id]:[answers[q.id]]).map(v=>q.options.find(o=>o.id===v)?.label||v).join(" · ")})):[];
   const who=await access.authenticate(args.request);
   return {...result,presentation,pathLabel:path?.label||result.record.contribution.pathId,canReview:!!who&&await access.authorize(who.principal,"moderate",{consultationId:config.dossierId})};
  }
  if(args.action!=="modular-recipe-submit")return bridge(args);
  if(!isRecipe)throw Object.assign(Error("Recette fictive désactivée."),{status:403});
  if(args.request.method!=="POST")throw Object.assign(Error("Méthode non autorisée."),{status:405});
  const who=await access.authenticate(args.request);
  if(!who||!await access.authorize(who.principal,"moderate",{consultationId:config.dossierId}))throw Object.assign(Error("Accès refusé."),{status:403});
  if(args.query.get("dossier")!==config.dossierId||args.query.get("version")!==config.questionnaireVersion)throw Object.assign(Error("Version de recette incorrecte."),{status:400});
  const body=await args.readBody();
  if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).length)throw Object.assign(Error("Seules les réponses fictives prédéfinies sont admises."),{status:400});
  // No caller-supplied contribution, contact or personal data.
  const requestId=randomUUID();
  const result=await ensure().submit({dossierId:config.dossierId,version:config.questionnaireVersion,requestId,payload:{questionnaireVersion:config.questionnaireVersion,pathId:"avis",answers:{"avis-egalite":"rather-insufficient","avis-avis-libre":"RECETTE FICTIVE — contribution générée par le serveur."},noticeVersion:policy.noticeVersion,noticeRead:true}});
  return {...result,fictional:true};
 };
}
