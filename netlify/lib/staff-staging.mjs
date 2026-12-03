// Staging-only assembly. This module is not a deployed Netlify function.
import {createHmac,hkdfSync} from 'node:crypto';
import {isIP} from 'node:net';
import {createStaffNetlifyRuntime} from './staff-netlify-runtime.mjs';
import {createStaffOAuth} from './staff-oauth.mjs';
import {createStaffEditorialHttp} from './staff-editorial-http.mjs';
import {createEncryptedStore,decodeEncryptionKey} from './dialogue-encrypted-store.mjs';

export function createStagingLimiter({store,key,now=Date.now}={}){
 if(typeof store?.getWithMetadata!=='function'||typeof store?.set!=='function'||!Buffer.isBuffer(key)||key.length!==32)throw Error('Limiteur invalide');
 const digest=value=>createHmac('sha256',key).update(value).digest('hex');
 async function consume(id,limit){
  const window=Math.floor(now()/600000),path='rate/'+window+'/'+digest(id);
  for(let i=0;i<5;i++){
   const old=await store.getWithMetadata(path,{type:'json',consistency:'strong'});
   const count=old?.data?.count??0;
   if(!Number.isSafeInteger(count)||count<0||(old&&!old.etag)||count>=limit)return false;
   const result=await store.set(path,JSON.stringify({count:count+1,expiresAt:(window+1)*600000}),old?{onlyIfMatch:old.etag}:{onlyIfNew:true});
   if(result?.modified&&result.etag)return true;
  }
  return false;
 }
 return async(ip,action)=>{
  if(typeof ip!=='string'||!isIP(ip)||!['start','callback','editorial'].includes(action))return false;
  const perIp=action==='editorial'?120:10,global=action==='editorial'?1000:100;
  // Bound record creation with a shared cap; no raw IP is persisted.
  return await consume('global:'+action,global)&&await consume(action+':'+ip,perIp);
 };
}
const denied=(status=404)=>new Response(null,{status,headers:{'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow'}});
export function createStaffStaging({env,getStore,fetchImpl=globalThis.fetch,now=Date.now}={}){
 // Fail closed on production and unapproved branches, even with partial config.
 if(env?.DIPLOVAL_STAFF_ENABLED!=='true'||env?.DIPLOVAL_STAFF_ENV!=='staging'||env?.DIPLOVAL_STAFF_BRANCH!=='consolidation-points-information-v1')return async()=>denied();
 const origin=env.DIPLOVAL_STAFF_ORIGIN;
 if(!origin||new URL(origin).origin!==origin||new URL(origin).protocol!=='https:')throw Error('Origine staging invalide');
 const service=createStaffNetlifyRuntime({env,getStore,fetchImpl});
 const root=decodeEncryptionKey(env.DIPLOVAL_STAFF_SESSION_KEY);
 const derived=label=>Buffer.from(hkdfSync('sha256',root,Buffer.from('diploval-staging-v1'),Buffer.from(label),32));
 const lazy=name=>{let actual;const open=()=>actual??=getStore({name,region:'eu-central-1',consistency:'strong'});return {getWithMetadata:(...args)=>open().getWithMetadata(...args),set:(...args)=>open().set(...args)}};
 const stateStore=createEncryptedStore({store:lazy('diploval-oauth-states-v1-staging'),key:derived('oauth-state')});
 const limiter=createStagingLimiter({store:lazy('diploval-staff-rate-v1-staging'),key:derived('rate-ip'),now});
 const editorial=createStaffEditorialHttp({service,origin});
 return async(request,context)=>{
  const url=new URL(request.url);
  if(context?.deploy?.context!=='branch-deploy'||url.origin!==origin)return denied();
  // context.ip must come from the Netlify platform, never browser headers.
  const allowAttempt=(_request,action)=>limiter(context?.ip,action);
  try{
   if(url.pathname==='/.netlify/functions/staff-editorial'){
    if(!await allowAttempt(request,'editorial'))return denied(429);
    return await editorial(request);
   }
   if(!['/.netlify/functions/staff-oauth-start','/.netlify/functions/staff-oauth-callback'].includes(url.pathname))return denied();
   const oauth=createStaffOAuth({origin,clientId:env.DIPLOVAL_STAFF_OAUTH_ID,clientSecret:env.DIPLOVAL_STAFF_OAUTH_SECRET,store:stateStore,service,allowAttempt,fetchImpl,now});
   return url.pathname.endsWith('-start')?await oauth.start(request):await oauth.finish(request);
  }catch{return denied(503)}
 };
}
