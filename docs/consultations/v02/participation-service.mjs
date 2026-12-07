// Composition du circuit privé. Inactif par défaut. Aucune route publique.
import {createModularIntake} from "./modular-intake.mjs";
import {createModularReview} from "./modular-review.mjs";
import {aggregateInternal} from "./analysis.mjs";
import {createModeratorAccess} from "../../../netlify/lib/dialogue-moderator-access.mjs";
import {createEncryptedStore} from "../../../netlify/lib/dialogue-encrypted-store.mjs";
const ID=/^[a-z][a-z0-9-]{0,63}$/;
const fail=code=>{throw Object.assign(Error("Service indisponible."),{code})};
export function createParticipationService({enabled=false,store,key,verifySession,loadGrants,loadConfiguration,now}={}){
 const unavailable=async()=>fail("disabled");
 if(enabled!==true)return Object.freeze({submit:unavailable,read:unavailable,review:unavailable,analyze:unavailable});
 if(typeof loadConfiguration!=="function"||typeof now!=="function")fail("configuration");
 const privateStore=createEncryptedStore({store,key});
 const access=createModeratorAccess({verifySession,loadGrants});
 const intake=createModularIntake({enabled:true,privateStore,now});
 const reviewer=createModularReview({enabled:true,privateStore,access,now});
 async function configFor(dossierId,version){
  if(typeof dossierId!=="string"||!ID.test(dossierId)||typeof version!=="string"||!ID.test(version))fail("identity");
  const entry=await loadConfiguration(dossierId,version);
  if(!entry?.config||entry.config.dossierId!==dossierId||entry.config.questionnaireVersion!==version)fail("configuration");
  return entry;
 }
 async function authenticate(request){
  const who=await access.authenticate(request);
  if(!who)fail("forbidden");
  return who.principal;
 }
 async function submit({dossierId,version,payload,requestId}={}){
  const {config,policy}=await configFor(dossierId,version);
  return intake({config,policy,payload,requestId});
 }
 async function read({request,dossierId,version,id}={}){
  const principal=await authenticate(request);
  const {config}=await configFor(dossierId,version);
  return reviewer.read({principal,config,id});
 }
 async function review({request,dossierId,version,id,expectedEtag,state,reason}={}){
  const principal=await authenticate(request);
  const {config}=await configFor(dossierId,version);
  return reviewer.review({principal,config,id,expectedEtag,state,reason});
 }
 async function analyze({request,dossierId,version,ids}={}){
  const principal=await authenticate(request);
  const {config}=await configFor(dossierId,version);
  if(await access.authorize(principal,"read_private",{consultationId:dossierId})!==true)fail("forbidden");
  // Sélection explicite : résultat interne partiel, jamais présenté comme exhaustif.
  if(!Array.isArray(ids)||ids.length>250||new Set(ids).size!==ids.length)fail("selection");
  const records=[];
  for(const id of ids)records.push(await reviewer.forAnalysis({principal,config,id}));
  return {...aggregateInternal(config,records),coverage:"explicit-selection",publicationAuthorized:false};
 }
 return Object.freeze({submit,read,review,analyze});
}
