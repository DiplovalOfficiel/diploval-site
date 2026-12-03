// Inactive runtime factory. No HTTP endpoint and no automatic provisioning.
import {createStaffEditorialService} from './staff-editorial-service.mjs';
const roles=new Set(['observer','redacteur','verificateur','responsable']);
export function createStaffNetlifyRuntime({getStore,env,fetchImpl=globalThis.fetch}={}){
 if(typeof getStore!=='function'||!env)throw Error('Configuration Netlify requise');
 // Only explicit environments. Preview data must not share production stores.
 const suffix=env.DIPLOVAL_STAFF_ENV;
 if(!['production','staging'].includes(suffix))throw Error('Environnement éditorial non configuré');
 let grants;
 try{grants=JSON.parse(env.DIPLOVAL_STAFF_GRANTS??'')}catch{throw Error('Habilitations invalides')}
 if(!grants||typeof grants!=='object'||Array.isArray(grants)||!Object.keys(grants).length)throw Error('Habilitations requises');
 for(const [id,g] of Object.entries(grants)){
  if(!/^github:[1-9][0-9]*$/.test(id)||typeof g?.active!=='boolean'||!Array.isArray(g.roles)||!g.roles.length||g.roles.some(r=>!roles.has(r)))throw Error('Habilitations invalides');
 }
 const loadGrants=async id=>Object.hasOwn(grants,id)?structuredClone(grants[id]):null;
 const lazyStore=name=>{let actual;const open=()=>actual??=getStore({name,region:'eu-central-1',consistency:'strong'});return {getWithMetadata:(...args)=>open().getWithMetadata(...args),set:(...args)=>open().set(...args)}};
 return createStaffEditorialService({sessionStore:lazyStore('diploval-staff-sessions-v1-'+suffix),editorialStore:lazyStore('diploval-editorial-v1-'+suffix),sessionEncryptionKey:env.DIPLOVAL_STAFF_SESSION_KEY,editorialEncryptionKey:env.DIPLOVAL_EDITORIAL_KEY,loadGrants,fetchImpl});
}
