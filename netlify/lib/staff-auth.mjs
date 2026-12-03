// Inactive shared authentication composition. No HTTP endpoint.
import {createEncryptedStore,decodeEncryptionKey} from './dialogue-encrypted-store.mjs';
import {createStaffSessionReader} from './staff-session.mjs';
import {createGithubIdentity} from './staff-github-identity.mjs';
import {createStaffSessionIssuer} from './staff-session-issuer.mjs';
import {createStaffSessionRevoker} from './staff-session-revoker.mjs';
export function createStaffAuth({sessionStore,sessionEncryptionKey,fetchImpl=globalThis.fetch}={}){
 const store=createEncryptedStore({store:sessionStore,key:decodeEncryptionKey(sessionEncryptionKey)});
 const loadSession=createStaffSessionReader({store});
 const verifySession=createGithubIdentity({loadSession,fetchImpl});
 // issueSession must only be invoked after OAuth and staff authorization.
 const issueSession=createStaffSessionIssuer({store});
 const revokeSession=createStaffSessionRevoker({store});
 return Object.freeze({verifySession,issueSession,revokeSession});
}
