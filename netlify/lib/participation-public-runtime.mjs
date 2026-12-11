// Candidate production composition. No configured release or activation in this branch.
import {loadApprovedRelease,trustedReleaseEnvironment,collectionAuthorized} from "./participation-release.mjs";
import {createEncryptedStore,decodeEncryptionKey} from "./dialogue-encrypted-store.mjs";
import {openParticipationStore} from "../../docs/consultations/v02/netlify-storage-adapter.mjs";
import {createModularIntake} from "../../docs/consultations/v02/modular-intake.mjs";
import {createCitizenWithdrawal} from "../../docs/consultations/v02/citizen-withdrawal.mjs";
import {createPublicIntakeHandler,createPublicWithdrawalHandler} from "../../docs/consultations/v02/public-intake-handler.mjs";
const unavailable=()=>new Response(JSON.stringify({error:"Service non ouvert ou indisponible."}),{status:503,headers:{"Content-Type":"application/json","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
export function createParticipationPublicRuntime({env,getStore,now=()=>new Date(),approved=loadApprovedRelease()}={}){
 return async(request,context)=>{
  const url=new URL(request.url),origin="https://diploval.fr",isSubmit=url.pathname==="/api/participation",isWithdraw=url.pathname==="/api/participation/retrait";
  // Exact path and published production deploy prevent bypass via function URL or preview.
  if(url.origin!==origin||(!isSubmit&&!isWithdraw)||url.search||context?.deploy?.context!=="production"||context.deploy.published!==true||!env?.DIPLOVAL_NETLIFY_SITE_ID||context.site?.id!==env.DIPLOVAL_NETLIFY_SITE_ID)return unavailable();
  if(!approved||!trustedReleaseEnvironment(env)||(isSubmit&&!collectionAuthorized(env))||(isWithdraw&&env.DIPLOVAL_PARTICIPATION_RIGHTS!=="actifs"))return unavailable();
  const {config,release}=approved;
  let privateStore;
  function storage(){
   if(!privateStore){const key=decodeEncryptionKey(env.DIPLOVAL_PARTICIPATION_KEY);try{const store=openParticipationStore({getStore,mode:"production",region:env.DIPLOVAL_PARTICIPATION_REGION,productionApproved:true});privateStore=createEncryptedStore({store,key})}finally{key.fill(0)}}
   return privateStore;
  }
  // The actual distributed rate limit is enforced by Netlify's exported function config.
  // This guard is not a counter: activation requires operator verification of that rule.
  const rateLimit=async()=>typeof context.ip==="string"&&context.ip.length>0;
  const policy={enabled:true,status:"open",opens:release.opens,closes:release.closes,dossierId:config.dossierId,questionnaireVersion:config.questionnaireVersion,referenceVersion:config.referenceVersion,noticeVersion:release.noticeVersion,consentVersion:release.consentVersion,requireExplicitConsent:true};
  const match=(d,v)=>d===config.dossierId&&v===config.questionnaireVersion;
  try{
   if(isSubmit)return await createPublicIntakeHandler({enabled:true,origin,rateLimit,service:{submit:async args=>{if(!match(args.dossierId,args.version))throw Object.assign(Error("Version indisponible."),{code:"configuration"});return createModularIntake({enabled:true,privateStore:storage(),now})({...args,config,policy})}}})(request);
   return await createPublicWithdrawalHandler({enabled:true,origin,rateLimit,withdraw:async args=>{if(!match(args.dossierId,args.version))throw Object.assign(Error("Référence invalide."),{code:"unverified"});return createCitizenWithdrawal({enabled:true,privateStore:storage(),now})(args)}})(request);
  }catch{return unavailable()}
 };
}
