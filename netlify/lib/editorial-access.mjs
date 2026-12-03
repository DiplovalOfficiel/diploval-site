// Experimental server-side editorial authorization. No session provider or HTTP route.
const permissions={observer:['read'],redacteur:['read','write'],verificateur:['read','review'],responsable:['read','write','review','approve','publish']};
export function createEditorialAccess({verifySession,loadGrants}={}){
 if(typeof verifySession!=='function'||typeof loadGrants!=='function')throw Error('Authentification et habilitations requises');
 const issued=new WeakMap();
 async function resolve(request){const s=await verifySession(request);if(!s||typeof s.staffId!=='string'||!s.staffId.trim())return null;const g=await loadGrants(s.staffId);if(g?.active!==true||!Array.isArray(g.roles)||!g.roles.length||g.roles.some(r=>!Object.hasOwn(permissions,r)))return null;return {staffId:s.staffId,roles:g.roles}}
 async function authenticate(request){const s=await resolve(request);if(!s)return null;const p=Object.freeze({});issued.set(p,{request,staffId:s.staffId});return p}
 async function authorize(p,action){if(!p||typeof p!=='object')return false;const proof=issued.get(p);if(!proof)return false;const s=await resolve(proof.request);return !!s&&s.staffId===proof.staffId&&s.roles.some(r=>permissions[r].includes(action))}
 async function actor(p){const proof=p&&issued.get(p);if(!proof)return null;const s=await resolve(proof.request);return s&&s.staffId===proof.staffId?s.staffId:null}
 return Object.freeze({authenticate,authorize,actor})
}
