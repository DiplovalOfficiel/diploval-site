// Inactive composition root; no HTTP routes, no public data, no deployment.
import {createStaffAuth} from './staff-auth.mjs';
import {createStaffLogin} from './staff-login.mjs';
import {createEditorialWorkspace} from './editorial-workspace.mjs';
import {decodeEncryptionKey} from './dialogue-encrypted-store.mjs';

export function createStaffEditorialService({sessionStore,editorialStore,sessionEncryptionKey,editorialEncryptionKey,loadGrants,fetchImpl=globalThis.fetch}={}){
 if(typeof loadGrants!=='function')throw Error('Registre des habilitations requis');
 if(decodeEncryptionKey(sessionEncryptionKey).equals(decodeEncryptionKey(editorialEncryptionKey)))throw Error('Clés distinctes requises');
 const auth=createStaffAuth({sessionStore,sessionEncryptionKey,fetchImpl});
 const login=createStaffLogin({auth,loadGrants,fetchImpl});
 const workspace=createEditorialWorkspace({store:editorialStore,editorialEncryptionKey,verifySession:auth.verifySession,loadGrants});
 // Login/logout are internal only. Transport must verify OAuth provenance,
 // enforce CSRF/origin checks and rate limiting before invoking them.
 return Object.freeze({login,logout:auth.revokeSession,load:workspace.load,save:workspace.save,transition:workspace.transition,decideProposal:workspace.decideProposal});
}
