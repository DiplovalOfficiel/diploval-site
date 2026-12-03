// Inactive shared authentication composition. No HTTP endpoint.
import {createEncryptedStore,decodeEncryptionKey} from './dialogue-encrypted-store.mjs';
import {createStaffSessionReader} from './staff-session.mjs';
import {createGithubIdentity} from './staff-github-identity.mjs';
export function createStaffAuth({sessionStore,sessionEncryptionKey,fetchImpl=globalThis.fetch}={}){
 const store=createEncryptedStore({store:sessionStore,key:decodeEncryptionKey(sessionEncryptionKey)});
 const loadSession=createStaffSessionReader({store});
 const verifySession=createGithubIdentity({loadSession,fetchImpl});
 return Object.freeze({verifySession});
}
