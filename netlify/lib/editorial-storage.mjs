// Experimental server-only workspace. No HTTP endpoint.
export function createEditorialRepository({store,authorize}={}){
 if(!store||typeof store.getWithMetadata!=='function'||typeof store.set!=='function'||typeof authorize!=='function')throw Error('Stockage et autorisation obligatoires');
 const key='editorial-v1/workspace';
 const access=async(p,a)=>{if(await authorize(p,a)!==true)throw Error('Accès interdit')};
 const read=async()=>{const r=await store.getWithMetadata(key,{type:'json',consistency:'strong'});if(r&&(!r.etag||!Number.isSafeInteger(r.data?.revision)))throw Error('Stockage incohérent');return r};
 const clone=x=>JSON.parse(JSON.stringify(x));
 async function load(p){await access(p,'read');const r=await read();return r?clone(r.data):{revision:0,events:[],proposals:[]}}
 async function save(p,{expectedRevision,events,proposals}={}){
 await access(p,'write');
 if(!Number.isSafeInteger(expectedRevision)||expectedRevision<0||!Array.isArray(events)||!Array.isArray(proposals))throw Error('Format invalide');
 const clean=events.map(e=>{if(!e||typeof e.id!=='string'||typeof e.title!=='string'||typeof e.summary!=='string'||!Array.isArray(e.sources)||!Array.isArray(e.dossier_ids))throw Error('Brouillon invalide');return {id:e.id,title:e.title,summary:e.summary,event_date:String(e.event_date||''),sources:e.sources.map(String),dossier_ids:e.dossier_ids.map(String),regional_scope:String(e.regional_scope||''),contradiction:String(e.contradiction||''),status:'draft'}});
 if(new Set(clean.map(e=>e.id)).size!==clean.length)throw Error('Identifiants dupliqués');
 const next={revision:expectedRevision+1,events:clean,proposals:proposals.map(p=>{if(!p||typeof p.scope!=='string'||!['1','2','3'].includes(p.proposed)||typeof p.justification!=='string'||!Array.isArray(p.sources))throw Error('Proposition invalide');return {scope:p.scope,proposed:p.proposed,justification:p.justification,sources:p.sources.map(String),status:'pending_review'}})};
 const payload=JSON.stringify(next);if(encodeURIComponent(payload).replace(/%[0-9A-F]{2}/g,'x').length>1024*1024)throw Error('Espace trop volumineux');
 const old=await read();if((old?.data.revision||0)!==expectedRevision)throw Error('Conflit de version');
 const result=await store.set(key,payload,old?{onlyIfMatch:old.etag}:{onlyIfNew:true});
 if(!result?.modified||!result.etag)throw Error('Écriture non confirmée');
 const confirmed=await read();if(confirmed?.etag!==result.etag||JSON.stringify(confirmed.data)!==payload)throw Error('Écriture non confirmée');
 return clone(next)
 }
 return Object.freeze({load,save})
}
