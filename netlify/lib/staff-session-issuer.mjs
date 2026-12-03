// Inactive session issuer. Call only after verified OAuth exchange and staff authorization.
import {randomBytes,createHash} from 'node:crypto';
export function createStaffSessionIssuer({store,now=Date.now,ttlMs=8*60*60*1000}={}){
 if(typeof store?.set!=='function'||!Number.isSafeInteger(ttlMs)||ttlMs<60000||ttlMs>86400000)throw Error('Configuration de session invalide');
 return async function issue({accessToken,providerExpiresAt}={}){
  if(typeof accessToken!=='string'||!accessToken.trim()||accessToken.length>4096)throw Error('Jeton invalide');
  const start=now(),expiresAt=Math.min(start+ttlMs,providerExpiresAt??Infinity);
  if(!Number.isFinite(expiresAt)||expiresAt-start<1000)throw Error('Session expirée');
  const token=randomBytes(32).toString('base64url');
  const key='staff-session/'+createHash('sha256').update(token).digest('hex');
  const result=await store.set(key,JSON.stringify({accessToken,expiresAt,revoked:false}),{onlyIfNew:true});
  if(!result?.modified||!result.etag)throw Error('Création de session non confirmée');
  return {cookie:'__Host-diploval_staff='+token+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+Math.floor((expiresAt-start)/1000),expiresAt};
 };
}
