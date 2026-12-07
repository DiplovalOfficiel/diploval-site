// Adaptateur au tableau de bord historique. Aucun service réel activé ici.
const ID=/^[a-z][a-z0-9-]{0,63}$/;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const fail=(status,message)=>{throw Object.assign(Error(message),{status})};
const errors={disabled:503,forbidden:403,"not-found":404,withdrawn:410,conflict:409,"write-unconfirmed":409,"not-approved":409,configuration:503};
export function createModularAdminBridge({enabled=false,service,listVersions,listReceiptIds}={}){
 if(enabled!==true)return async({action})=>action==="modular-versions"?{enabled:false,versions:[]}:(()=>{throw Object.assign(Error("Collecte modulaire non activée."),{status:503})})();
 if(!service||!["read","review","analyze"].every(k=>typeof service[k]==="function")||typeof listVersions!=="function"||typeof listReceiptIds!=="function")fail(503,"Configuration modulaire incomplète.");
 return async({action,request,who,query,readBody})=>{
  if(!who?.user)fail(401,"Session privée requise.");
  try{
   // Catalogue privé, filtré par le fournisseur de droits de confiance.
   // Le service recontrôle ensuite chaque lecture et décision.
   const versions=await listVersions(request,who);
   if(!Array.isArray(versions)||versions.length>250)fail(503,"Catalogue indisponible.");
   const safe=versions.map(v=>({dossierId:v.dossierId,version:v.version,label:v.label}));
   if(action==="modular-versions"&&request.method==="GET")return {enabled:true,versions:safe};
   const dossierId=query.get("dossier"),version=query.get("version");
   if(!ID.test(dossierId||"")||!ID.test(version||"")||!safe.some(v=>v.dossierId===dossierId&&v.version===version))fail(403,"Dossier ou version non autorisé.");
   const args={request,dossierId,version};
   if(action==="modular-list"&&request.method==="GET"){
    const page=Number(query.get("page")||1);
    if(!Number.isInteger(page)||page<1||page>100)fail(400,"Page invalide.");
    const result=await listReceiptIds({...args,page,limit:25,who});
    if(!Array.isArray(result?.ids)||result.ids.length>25||new Set(result.ids).size!==result.ids.length||result.ids.some(id=>!UUID.test(id)))fail(503,"Liste indisponible.");
    const records=[];
    for(const id of result.ids){
     let x;try{x=await service.read({...args,id})}catch(e){if(e.code==="withdrawn")continue;throw e}
     records.push({id,receivedAt:x.record.receivedAt,state:x.record.analysisState,pathId:x.record.contribution.pathId});
    }
    return {records,hasMore:result.hasMore===true,page};
   }
   if(action==="modular-read"&&request.method==="GET"){
    const id=query.get("receipt");if(!UUID.test(id||""))fail(400,"Référence invalide.");
    return await service.read({...args,id});
   }
   if(action==="modular-review"&&request.method==="PUT"){
    const id=query.get("receipt");if(!UUID.test(id||""))fail(400,"Référence invalide.");
    const b=await readBody();
    if(!b||Object.keys(b).some(k=>!["expectedEtag","state","reason"].includes(k)))fail(400,"Décision invalide.");
    return await service.review({...args,id,expectedEtag:b.expectedEtag,state:b.state,reason:b.reason});
   }
   if(action==="modular-analyze"&&request.method==="POST"){
    const b=await readBody();
    if(!b||Object.keys(b).some(k=>k!=="ids")||!Array.isArray(b.ids)||b.ids.length>250||new Set(b.ids).size!==b.ids.length||b.ids.some(id=>!UUID.test(id)))fail(400,"Sélection invalide.");
    return await service.analyze({...args,ids:b.ids});
   }
   fail(404,"Opération inconnue.");
  }catch(e){if(e.status)throw e;fail(errors[e.code]||503,"Opération modulaire non confirmée.")}
 };
}
