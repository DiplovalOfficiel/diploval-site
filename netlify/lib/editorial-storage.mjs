// Experimental server-only workspace. No HTTP endpoint.
export function createEditorialRepository({store,authorize,actor}={}){
 if(!store||typeof store.getWithMetadata!=='function'||typeof store.set!=='function'||typeof authorize!=='function')throw Error('Stockage et autorisation obligatoires');
 const key='editorial-v1/workspace';
 const access=async(p,a)=>{if(await authorize(p,a)!==true)throw Error('Accès interdit')};
 const read=async()=>{const r=await store.getWithMetadata(key,{type:'json',consistency:'strong'});if(r&&(!r.etag||!Number.isSafeInteger(r.data?.revision)))throw Error('Stockage incohérent');return r};
 const clone=x=>JSON.parse(JSON.stringify(x));
 const str=(s,max,required=false)=>{if(typeof s!=='string'||s.length>max||(required&&!s.trim()))throw Error('Champ invalide');return s.trim()};
 const urls=a=>{if(!Array.isArray(a)||a.length>100)throw Error('Sources invalides');return [...new Set(a.map(s=>{const u=new URL(str(s,4096,true));if(!['http:','https:'].includes(u.protocol)||u.username||u.password)throw Error('URL interdite');return u.href}))]};
 const ids=a=>{if(!Array.isArray(a)||a.length>100||a.some(s=>typeof s!=='string'||! /^[A-Z]{3}-[0-9]{2,3}$/.test(s)))throw Error('Dossiers invalides');return [...new Set(a)]};
 const date=s=>{if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s)||!Number.isFinite(Date.parse(s))||new Date(s).toISOString().slice(0,10)!==s)throw Error('Date invalide');return s};
 async function load(p){await access(p,'read');const r=await read();return r?clone(r.data):{revision:0,events:[],proposals:[]}}
 async function save(p,{expectedRevision,events,proposals}={}){
 await access(p,'write');
 if(!Number.isSafeInteger(expectedRevision)||expectedRevision<0||!Array.isArray(events)||!Array.isArray(proposals))throw Error('Format invalide');
 const clean=events.map(e=>{if(!e||typeof e.id!=='string'||typeof e.title!=='string'||typeof e.summary!=='string'||!Array.isArray(e.sources)||!Array.isArray(e.dossier_ids))throw Error('Brouillon invalide');return {id:str(e.id,100,true),title:str(e.title,500,true),summary:str(e.summary,50000,true),event_date:date(e.event_date),sources:urls(e.sources),dossier_ids:ids(e.dossier_ids),regional_scope:str(e.regional_scope||'',200),contradiction:str(e.contradiction||'',20000),status:'draft'}});
 if(new Set(clean.map(e=>e.id)).size!==clean.length)throw Error('Identifiants dupliqués');
 const next={revision:expectedRevision+1,events:clean,proposals:proposals.map(p=>{if(!p||typeof p.scope!=='string'||!['1','2','3'].includes(p.proposed)||typeof p.justification!=='string'||!Array.isArray(p.sources)||!p.sources.length)throw Error('Proposition invalide');return {scope:str(p.scope,100,true),proposed:p.proposed,justification:str(p.justification,20000,true),sources:urls(p.sources),status:'pending_review'}})};
 const old=await read();if((old?.data.revision||0)!==expectedRevision)throw Error('Conflit de version');
 const proposalKey=p=>JSON.stringify([p.scope,p.proposed,p.justification,p.sources]);
 if(new Set(next.proposals.map(proposalKey)).size!==next.proposals.length)throw Error('Propositions dupliquées');
 const priorProposals=new Map((old?.data.proposals||[]).map(p=>[proposalKey(p),p]));
 for(const p of next.proposals){const prior=priorProposals.get(proposalKey(p));if(prior)Object.assign(p,clone(prior))}
 for(const prior of priorProposals.values())if((prior.status!=='pending_review'||prior.history?.length)&&!next.proposals.some(p=>proposalKey(p)===proposalKey(prior)))throw Error('Proposition examinée non modifiable');
 const previous=new Map((old?.data.events||[]).map(e=>[e.id,e]));
 for(const e of next.events){const prior=previous.get(e.id);if(!prior)continue;const fields=['id','title','summary','event_date','sources','dossier_ids','regional_scope','contradiction'];if(fields.every(k=>JSON.stringify(prior[k])===JSON.stringify(e[k]))){Object.assign(e,clone(prior))}else if(prior.status!=='draft'){throw Error('Réouverture éditoriale requise avant modification')}else if(prior.history){e.history=clone(prior.history)}}
 for(const prior of previous.values())if((prior.status!=='draft'||prior.history?.length)&&!next.events.some(e=>e.id===prior.id))throw Error('Suppression d’un événement non brouillon interdite');
 return persist(next,old,p,'write')
 }
 async function persist(next,old,p,action){
 const payload=JSON.stringify(next);if(encodeURIComponent(payload).replace(/%[0-9A-F]{2}/g,'x').length>1024*1024)throw Error('Espace trop volumineux');

 await access(p,action);
 const result=await store.set(key,payload,old?{onlyIfMatch:old.etag}:{onlyIfNew:true});
 if(!result?.modified||!result.etag)throw Error('Écriture non confirmée');
 const confirmed=await read();if(confirmed?.etag!==result.etag||JSON.stringify(confirmed.data)!==payload)throw Error('Écriture non confirmée');
 return clone(next)
 }
 async function transition(p,{expectedRevision,id,to,reason}={}){
 const rules={draft:{review:'write'},review:{validated:'approve',draft:'review'},validated:{draft:'approve'}};
 if(!Number.isSafeInteger(expectedRevision)||expectedRevision<1)throw Error('Version invalide');
 await access(p,'read');const old=await read();if(old?.data.revision!==expectedRevision)throw Error('Conflit de version');
 const next=clone(old.data),e=next.events.find(x=>x.id===id);if(!e||!Object.hasOwn(rules,e.status)||!Object.hasOwn(rules[e.status],to))throw Error('Transition interdite');
 await access(p,rules[e.status][to]);const justification=str(reason,20000,true);
 if(to==='review'&&!e.sources.length)throw Error('Sources requises');
 if(to==='validated'&&(!e.sources.length||!e.contradiction.trim()))throw Error('Vérification contradictoire requise');
 const staffId=typeof actor==='function'?await actor(p):null;if(typeof staffId!=='string'||!staffId.trim())throw Error('Auteur non authentifié');await access(p,rules[e.status][to]);
 e.history=[...(e.history||[]),{from:e.status,to,reason:justification,staffId,at:new Date().toISOString()}];e.status=to;next.revision++;return persist(next,old,p,rules[e.history.at(-1).from][to])
 }
 async function decideProposal(p,{expectedRevision,index,decision,reason}={}){
 await access(p,'approve');
 if(!Number.isSafeInteger(expectedRevision)||expectedRevision<1||!Number.isSafeInteger(index)||index<0||!['validated','rejected'].includes(decision))throw Error('Décision invalide');
 const old=await read();if(old?.data.revision!==expectedRevision)throw Error('Conflit de version');
 const next=clone(old.data),proposal=next.proposals[index];
 if(!proposal||proposal.status!=='pending_review')throw Error('Proposition non disponible');
 const justification=str(reason,20000,true);
 const staffId=typeof actor==='function'?await actor(p):null;if(typeof staffId!=='string'||!staffId.trim())throw Error('Auteur non authentifié');
 proposal.history=[...(proposal.history||[]),{from:proposal.status,to:decision,reason:justification,staffId,at:new Date().toISOString()}];
 proposal.status=decision;next.revision++;return persist(next,old,p,'approve')
 }
 return Object.freeze({load,save,transition,decideProposal})
}
