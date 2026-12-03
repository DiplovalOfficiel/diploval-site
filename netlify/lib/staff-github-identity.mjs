// Inactive identity adapter. Requires a server-managed OAuth session.
// Never accepts a browser-supplied identity or role.
export function createGithubIdentity({loadSession,fetchImpl=globalThis.fetch}={}){
 if(typeof loadSession!=='function'||typeof fetchImpl!=='function')throw Error('Configuration de session requise');
 return async function verifySession(request){
  const session=await loadSession(request);
  if(!session||typeof session.accessToken!=='string'||!session.accessToken||!Number.isFinite(session.expiresAt)||session.expiresAt<=Date.now())return null;
  try{
   const response=await fetchImpl('https://api.github.com/user',{headers:{Authorization:'Bearer '+session.accessToken,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},redirect:'error',signal:AbortSignal.timeout(5000)});
   if(!response.ok)return null;
   const user=await response.json();
   if(!Number.isSafeInteger(user.id)||user.id<=0)return null;
   return {staffId:'github:'+user.id};
  }catch{return null}
 };
}
