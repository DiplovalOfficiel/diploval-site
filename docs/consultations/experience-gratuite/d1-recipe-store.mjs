// Adaptateur candidat D1, réservé à la recette. Aucun accès réseau autonome.
const ID=/^[a-z][a-z0-9-]{0,63}$/;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const MAX=128*1024;
const fail=()=>{throw Error("Stockage de recette indisponible.");};
const bytes=s=>new TextEncoder().encode(s).length;
function scope(dossier,version){
 if(typeof dossier!=="string"||!dossier.startsWith("recette-")||!ID.test(dossier)||typeof version!=="string"||!ID.test(version))fail();
}
function parse(path){
 if(typeof path!=="string")fail();
 const parts=path.split("/");
 if(parts.length!==4||parts[0]!=="modular-v1"||!UUID.test(parts[3]))fail();
 const [,dossier,version,receipt]=parts;scope(dossier,version);return {dossier,version,receipt};
}
function envelope(value){
 if(typeof value!=="string"||bytes(value)>MAX)fail();
 let e;try{e=JSON.parse(value)}catch{fail()}
 if(!e||Object.keys(e).sort().join(",")!=="algorithm,iv,payload,tag,version"||e.version!==1||e.algorithm!=="AES-256-GCM"||!/^[A-Za-z0-9_-]{16}$/.test(e.iv||"")||!/^[A-Za-z0-9_-]+$/.test(e.payload||"")||!/^[A-Za-z0-9_-]{22}$/.test(e.tag||""))fail();
 return e;
}
// Utilise le binding D1 direct (pas de Sessions ni de lecture répliquée).
// permit doit réserver le budget AVANT chaque opération. Les coûts sont des
// demandes de réservation, pas des mesures fournisseur ni une garantie de prix.
export function openD1RecipeStore({db,enabled=false,permit}={}){
 if(enabled!==true||typeof db?.prepare!=="function"||typeof permit!=="function")fail();
 async function run(sql,args,budget){
  if(await permit(Object.freeze(budget))!==true)fail();
  const result=await db.prepare(sql).bind(...args).all();
  if(result?.success!==true||!Array.isArray(result.results))fail();
  return result.results;
 }
 async function getWithMetadata(path){
  parse(path);
  const rows=await run("SELECT etag,envelope FROM recipe_envelopes WHERE path=?",[path],{operation:"read",queries:1,rowsRead:2,rowsWritten:0});
  if(!rows.length)return null;
  if(rows.length!==1||!UUID.test(rows[0].etag))fail();
  return {etag:rows[0].etag,data:envelope(rows[0].envelope)};
 }
 async function set(path,value,options={}){
  const {dossier,version,receipt}=parse(path);envelope(value);
  if(!options||Object.keys(options).some(k=>!["onlyIfNew","onlyIfMatch"].includes(k)))fail();
  const isNew=options.onlyIfNew===true&&options.onlyIfMatch===undefined;
  const isUpdate=options.onlyIfNew===undefined&&typeof options.onlyIfMatch==="string"&&UUID.test(options.onlyIfMatch);
  if(!isNew&&!isUpdate)fail();
  const etag=crypto.randomUUID();
  const budget={operation:"write",queries:1,rowsRead:8,rowsWritten:12,estimatedBytes:2*bytes(value)+4096};
  // Précondition et écriture indivisibles ; le trigger alimente l'outbox dans la
  // même transaction. Aucun SELECT puis UPDATE inconditionnel.
  const rows=isNew
    ?await run("INSERT INTO recipe_envelopes(path,dossier,version,receipt,etag,envelope) VALUES(?,?,?,?,?,?) ON CONFLICT(path) DO NOTHING RETURNING etag",[path,dossier,version,receipt,etag,value],budget)
    :await run("UPDATE recipe_envelopes SET etag=?,envelope=? WHERE path=? AND etag=? RETURNING etag",[etag,value,path,options.onlyIfMatch],budget);
  if(rows.length===0)return {modified:false};
  if(rows.length!==1||rows[0].etag!==etag)fail();
  return {modified:true,etag};
 }
 async function listReceiptIds({dossierId,version,page=1,limit=25}={}){
  scope(dossierId,version);
  if(!Number.isInteger(page)||page<1||page>100||!Number.isInteger(limit)||limit<1||limit>25)fail();
  const offset=(page-1)*limit;
  const rows=await run("SELECT receipt FROM recipe_envelopes WHERE dossier=? AND version=? ORDER BY receipt LIMIT ? OFFSET ?",[dossierId,version,limit+1,offset],{operation:"list",queries:1,rowsRead:offset+limit+2,rowsWritten:0});
  if(rows.some(r=>!UUID.test(r.receipt)))fail();
  return {ids:rows.slice(0,limit).map(r=>r.receipt),hasMore:rows.length>limit};
 }
 return Object.freeze({getWithMetadata,set,listReceiptIds});
}
