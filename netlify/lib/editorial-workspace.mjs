// Inactive composition root. Never expose raw storage or accept client roles.
import {createEditorialRepository} from './editorial-storage.mjs';
import {createEditorialAccess} from './editorial-access.mjs';
import {createEncryptedStore,decodeEncryptionKey} from './dialogue-encrypted-store.mjs';
export function createEditorialWorkspace({store,editorialEncryptionKey,verifySession,loadGrants}={}){
 const key=decodeEncryptionKey(editorialEncryptionKey);
 const access=createEditorialAccess({verifySession,loadGrants});
 const repository=createEditorialRepository({store:createEncryptedStore({store,key}),authorize:access.authorize,actor:access.actor});
 return Object.freeze({
  async load(request){const p=await access.authenticate(request);if(!p)throw Error('Accès interdit');return repository.load(p)},
  async save(request,data){const p=await access.authenticate(request);if(!p)throw Error('Accès interdit');return repository.save(p,data)},
  async transition(request,data){const p=await access.authenticate(request);if(!p)throw Error('Accès interdit');return repository.transition(p,data)},
  async decideProposal(request,data){const p=await access.authenticate(request);if(!p)throw Error('Accès interdit');return repository.decideProposal(p,data)}
 });
}
