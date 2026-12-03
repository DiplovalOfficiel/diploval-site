// Inactive OAuth-to-staff bridge. Invoke only from a protected server handler.
// The handler must enforce same-origin/CSRF, rate limits and no token logging.
export function createStaffLogin({auth,loadGrants,fetchImpl=globalThis.fetch}={}){
 if(typeof auth?.issueSession!=='function'||typeof loadGrants!=='function'||typeof fetchImpl!=='function')throw Error('Configuration OAuth requise');
 const roles=new Set(['observer','redacteur','verificateur','responsable']);
 return async function login({accessToken}={}){
  if(typeof accessToken!=='string'||accessToken.length>4096||!/^\S+$/.test(accessToken))return null;
  let user;
  try{
   const response=await fetchImpl('https://api.github.com/user',{headers:{Authorization:'Bearer '+accessToken,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},redirect:'error',signal:AbortSignal.timeout(5000)});
   if(!response.ok)return null;
   user=await response.json();
  }catch{return null}
  if(!Number.isSafeInteger(user?.id)||user.id<=0)return null;
  const staffId='github:'+user.id;
  const grants=await loadGrants(staffId);
  if(grants?.active!==true||!Array.isArray(grants.roles)||!grants.roles.length||grants.roles.some(role=>!roles.has(role)))return null;
  const session=await auth.issueSession({accessToken});
  return {staffId,cookie:session.cookie,expiresAt:session.expiresAt};
 };
}
