// Inactive server-side session reader. No HTTP route or OAuth issuance.
import {createHash} from 'node:crypto';
export function createStaffSessionReader({store,now=Date.now}={}){
 if(typeof store?.getWithMetadata!=='function')throw Error('Stockage de sessions requis');
 return async function loadSession(request){
  const cookie=request?.headers?.get?.('cookie');
  if(typeof cookie!=='string'||cookie.length>8192)return null;
  const matches=cookie.split(';').map(s=>s.trim()).filter(s=>s.startsWith('__Host-diploval_staff='));
  if(matches.length!==1)return null;
  const token=matches[0].slice('__Host-diploval_staff='.length);
  if(!/^[A-Za-z0-9_-]{43}$/.test(token))return null;
  const key='staff-session/'+createHash('sha256').update(token).digest('hex');
  try{
   const record=await store.getWithMetadata(key,{type:'json',consistency:'strong'});
   const s=record?.data;
   if(!s||s.revoked!==false||!Number.isFinite(s.expiresAt)||s.expiresAt<=now()||typeof s.accessToken!=='string'||!s.accessToken)return null;
   return {accessToken:s.accessToken,expiresAt:s.expiresAt};
  }catch{return null}
 };
}
