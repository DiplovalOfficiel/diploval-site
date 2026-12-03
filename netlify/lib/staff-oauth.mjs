// Inactive dedicated GitHub OAuth flow. Never reuse Decap repository tokens.
import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
const cookieName='__Host-diploval_oauth';
const random=()=>randomBytes(32).toString('base64url');
const hash=s=>createHash('sha256').update(s).digest('base64url');
const valid=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{43}$/.test(s);
const cookie=(value,age)=>cookieName+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+age;
const clear=cookie('',0);
function response(status,location,cookies=[]){
 const headers=new Headers({'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'});
 if(location)headers.set('Location',location);
 for(const c of cookies)headers.append('Set-Cookie',c);
 return new Response(null,{status,headers});
}
export function createStaffOAuth({origin,clientId,clientSecret,store,service,allowAttempt,fetchImpl=globalThis.fetch,now=Date.now}={}){
 const base=new URL(origin);
 if(base.protocol!=='https:'||base.origin!==origin||!clientId||!clientSecret||typeof store?.getWithMetadata!=='function'||typeof store?.set!=='function'||typeof service?.login!=='function'||typeof allowAttempt!=='function')throw Error('Configuration OAuth invalide');
 const callback=origin+'/.netlify/functions/staff-oauth-callback';
 const destination=origin+'/admin/atelier/';
 const failure=()=>response(303,destination+'?connexion=refusee',[clear]);
 async function start(request){
  if(request.method!=='POST'||new URL(request.url).origin!==origin||request.headers.get('origin')!==origin)return response(403);
  if(!await allowAttempt(request,'start'))return response(429);
  const state=random(),verifier=random(),nonce=random();
  const result=await store.set('oauth/'+hash(nonce),JSON.stringify({state,verifier,expiresAt:now()+600000,used:false}),{onlyIfNew:true});
  if(!result?.modified||!result.etag)return response(503);
  const url=new URL('https://github.com/login/oauth/authorize');
  url.search=new URLSearchParams({client_id:clientId,redirect_uri:callback,scope:'read:user',state,code_challenge:hash(verifier),code_challenge_method:'S256'}).toString();
  return response(303,url.href,[cookie(nonce,600)]);
 }
 async function finish(request){
  if(request.method!=='GET'||new URL(request.url).origin!==origin)return response(403);
  if(!await allowAttempt(request,'callback'))return response(429);
  const url=new URL(request.url);
  const matches=(request.headers.get('cookie')||'').split(';').map(s=>s.trim()).filter(s=>s.startsWith(cookieName+'='));
  const nonce=matches.length===1?matches[0].slice(cookieName.length+1):null;
  const state=url.searchParams.get('state'),code=url.searchParams.get('code');
  if(!valid(nonce)||!valid(state)||!code||code.length>1024||url.searchParams.has('error')||url.searchParams.getAll('state').length!==1||url.searchParams.getAll('code').length!==1)return failure();
  const key='oauth/'+hash(nonce);
  try{
   const record=await store.getWithMetadata(key,{type:'json',consistency:'strong'}),data=record?.data;
   if(!record?.etag||!data||data.used!==false||!Number.isFinite(data.expiresAt)||data.expiresAt<=now()||!valid(data.state)||!valid(data.verifier)||!timingSafeEqual(Buffer.from(state),Buffer.from(data.state)))return failure();
   const used=await store.set(key,JSON.stringify({used:true,expiresAt:data.expiresAt}),{onlyIfMatch:record.etag});
   if(!used?.modified||!used.etag)return failure();
   const tokenResponse=await fetchImpl('https://github.com/login/oauth/access_token',{method:'POST',headers:{Accept:'application/json','Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:clientId,client_secret:clientSecret,code,redirect_uri:callback,code_verifier:data.verifier}),redirect:'error',signal:AbortSignal.timeout(10000)});
   if(!tokenResponse.ok)return failure();
   const token=await tokenResponse.json();
   if(token.error||typeof token.access_token!=='string'||String(token.token_type).toLowerCase()!=='bearer'||typeof token.scope!=='string'||token.scope.split(',').map(s=>s.trim()).some(s=>s!==''&&s!=='read:user'))return failure();
   const session=await service.login({accessToken:token.access_token});
   if(typeof session?.cookie!=='string')return failure();
   return response(303,destination,[clear,session.cookie]);
  }catch{return failure()}
 }
 return Object.freeze({start,finish});
}
