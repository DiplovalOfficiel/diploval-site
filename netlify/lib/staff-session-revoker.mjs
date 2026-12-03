// Inactive revocation helper. Use only from a CSRF-protected logout endpoint.
import {createHash} from 'node:crypto';
export function createStaffSessionRevoker({store}={}){
 if(typeof store?.getWithMetadata!=='function'||typeof store?.set!=='function')throw Error('Stockage de sessions requis');
 const cookie='__Host-diploval_staff=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0';
 return async function revoke(request){
  const raw=request?.headers?.get?.('cookie');
  if(typeof raw!=='string'||raw.length>8192)return {cookie};
  const matches=raw.split(';').map(s=>s.trim()).filter(s=>s.startsWith('__Host-diploval_staff='));
  if(matches.length!==1)return {cookie};
  const token=matches[0].slice('__Host-diploval_staff='.length);
  if(!/^[A-Za-z0-9_-]{43}$/.test(token))return {cookie};
  const key='staff-session/'+createHash('sha256').update(token).digest('hex');
  for(let i=0;i<3;i++){
   const record=await store.getWithMetadata(key,{type:'json',consistency:'strong'});
   if(!record||record.data?.revoked===true)return {cookie};
   if(!record.etag)throw Error('Révision de session absente');
   const result=await store.set(key,JSON.stringify({revoked:true,expiresAt:0}),{onlyIfMatch:record.etag});
   if(result?.modified&&result.etag)return {cookie};
  }
  throw Error('Révocation non confirmée');
 };
}
