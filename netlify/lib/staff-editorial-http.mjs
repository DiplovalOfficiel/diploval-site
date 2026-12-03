// Inactive HTTP adapter. No deployed function and no browser token exchange.
// Authentication must be established separately by a trusted OAuth flow.
const MAX_BODY=1024*1024;
const operations=new Set(['load','save','transition','decideProposal','logout']);
const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow'};
const reply=(status,data,extra={})=>new Response(JSON.stringify(data),{status,headers:{...headers,...extra}});
async function readJson(request){
 const declared=request.headers.get('content-length');
 if(declared!==null&&(!/^\d+$/.test(declared)||Number(declared)>MAX_BODY))throw new Error('size');
 if(!request.body)throw new Error('format');
 const reader=request.body.getReader(),chunks=[];let total=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>MAX_BODY){await reader.cancel();throw new Error('size')}chunks.push(Buffer.from(value))}}finally{reader.releaseLock()}
 try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)))}catch{throw new Error('format')}
}
export function createStaffEditorialHttp({service,origin}={}){
 const base=new URL(origin);
 if(base.protocol!=='https:'||base.origin!==origin||[...operations].some(k=>typeof service?.[k]!=='function'))throw Error('Configuration HTTP invalide');
 return async function handle(request){
  if(request.method!=='POST')return reply(405,{error:'Méthode interdite'},{Allow:'POST'});
  if(new URL(request.url).origin!==origin||request.headers.get('origin')!==origin||!['same-origin',null].includes(request.headers.get('sec-fetch-site')))return reply(403,{error:'Origine interdite'});
  if(!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(request.headers.get('content-type')||''))return reply(415,{error:'Format non pris en charge'});
  let body;try{body=await readJson(request)}catch(e){return reply(e.message==='size'?413:400,{error:'Requête invalide'})}
  if(!body||typeof body!=='object'||Array.isArray(body)||!operations.has(body.action)||Object.keys(body).some(k=>!['action','payload'].includes(k)))return reply(400,{error:'Opération invalide'});
  const {action,payload}=body;
  if(['load','logout'].includes(action)?payload!==undefined:(!payload||typeof payload!=='object'||Array.isArray(payload)))return reply(400,{error:'Paramètres invalides'});
  try{
   if(action==='logout'){const result=await service.logout(request);if(typeof result?.cookie!=='string')throw Error('Révocation non confirmée');return reply(200,{ok:true},{'Set-Cookie':result.cookie})}
   const data=await service[action](request,payload);
   return reply(200,{ok:true,data});
  }catch(e){
   if(e?.message==='Accès interdit')return reply(403,{error:'Accès interdit'});
   if(e?.message==='Conflit de version')return reply(409,{error:'Version obsolète. Recharger avant de réessayer.'});
   if(/^(Champ invalide|Format invalide|Brouillon invalide|Sources invalides|URL interdite|Dossiers invalides|Date invalide|Identifiants dupliqués|Proposition invalide|Propositions dupliquées|Proposition examinée non modifiable|Réouverture éditoriale requise avant modification|Suppression d’un événement non brouillon interdite|Version invalide|Transition interdite|Sources requises|Vérification contradictoire requise|Décision invalide|Proposition non disponible|Espace trop volumineux)$/.test(e?.message||''))return reply(400,{error:e.message});
   return reply(503,{error:'Opération non confirmée. Recharger avant toute nouvelle tentative.'});
  }
 };
}
