// Contrôleur HTTP interne, sans route Netlify exportée. Désactivé par défaut.
const ID=/^[a-z][a-z0-9-]{0,63}$/;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const MAX=32768;
const plain=v=>v!==null&&typeof v==="object"&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
const fail=(status)=>{throw Object.assign(Error("Contribution non confirmée."),{httpStatus:status})};
const headers={"Content-Type":"application/json; charset=utf-8","Cache-Control":"private, no-store, max-age=0","X-Robots-Tag":"noindex, nofollow","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","Vary":"Origin"};
const respond=(body,status,extra={})=>new Response(JSON.stringify(body),{status,headers:{...headers,...extra}});
async function readBounded(request,kind="submit"){
 if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type")||""))fail(415);
 const declared=request.headers.get("content-length");
 if(declared!==null&&(!/^\d+$/.test(declared)||Number(declared)>MAX))fail(413);
 if(!request.body)fail(400);
 const reader=request.body.getReader(),decoder=new TextDecoder("utf-8",{fatal:true});let size=0,raw="";
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX){await reader.cancel();fail(413)}raw+=decoder.decode(value,{stream:true})}raw+=decoder.decode()}catch(e){if(e.httpStatus)throw e;fail(400)}finally{reader.releaseLock()}
 let body;try{body=JSON.parse(raw)}catch{fail(400)}
 if(kind==="withdraw"){if(!plain(body)||Object.keys(body).some(k=>!["dossierId","version","receipt","withdrawalCode"].includes(k))||typeof body.dossierId!=="string"||!ID.test(body.dossierId)||typeof body.version!=="string"||!ID.test(body.version)||typeof body.receipt!=="string"||!UUID.test(body.receipt)||typeof body.withdrawalCode!=="string"||!/^[a-f0-9]{64}$/.test(body.withdrawalCode))fail(400);return body;}
 if(!plain(body)||Object.keys(body).some(k=>!["dossierId","version","requestId","payload"].includes(k)))fail(400);
 if(typeof body.dossierId!=="string"||!ID.test(body.dossierId)||typeof body.version!=="string"||!ID.test(body.version)||typeof body.requestId!=="string"||!UUID.test(body.requestId)||!plain(body.payload))fail(400);
 return body;
}
export function createPublicIntakeHandler({enabled=false,origin,service,rateLimit}={}){
 if(enabled!==true)return async()=>respond({error:"Collecte modulaire non ouverte."},503);
 if(typeof origin!=="string"||!/^https:\/\/[^/?#]+$/.test(origin)||typeof service?.submit!=="function"||typeof rateLimit!=="function")throw Error("Configuration de collecte incomplète.");
 return async request=>{
  try{
   if(new URL(request.url).origin!==origin||request.headers.get("origin")!==origin)fail(403);
   if(request.method!=="POST")return respond({error:"Méthode non autorisée."},405,{Allow:"POST"});
   if(request.headers.get("x-diploval-participation")!=="1")fail(403);
   // Fournisseur distribué de confiance obligatoire, aucune limitation locale.
   if(await rateLimit({request})!==true)return respond({error:"Veuillez réessayer ultérieurement."},429);
   const body=await readBounded(request);
   const result=await service.submit(body);
   if(result?.accepted!==true||result.receipt!==body.requestId)fail(503);
   return respond({accepted:true,receipt:result.receipt},202);
  }catch(e){
   const code=e.httpStatus||({disabled:503,closed:409,calendar:503,"policy-version":503,notice:503,"notice-or-version":409,fields:400,consent:400,size:413,answers:400,"hidden-or-empty-answer":400,configuration:503,"request-conflict":409,"storage-unconfirmed":503}[e.code])||503;
   return respond({error:code===409?"Version, calendrier ou demande à vérifier.":code===413?"Contribution trop volumineuse.":code===400?"Contribution invalide.":"Contribution non confirmée."},code);
  }
 };
}

export function createPublicWithdrawalHandler({enabled=false,origin,withdraw,rateLimit}={}){
 if(enabled!==true)return async()=>respond({error:"Service de retrait indisponible."},503);
 if(typeof origin!=="string"||!/^https:\/\/[^/?#]+$/.test(origin)||typeof withdraw!=="function"||typeof rateLimit!=="function")throw Error("Configuration de retrait incomplète.");
 return async request=>{
  try{
   if(new URL(request.url).origin!==origin||request.headers.get("origin")!==origin||request.headers.get("x-diploval-participation")!=="1")fail(403);
   if(request.method!=="POST")return respond({error:"Méthode non autorisée."},405,{Allow:"POST"});
   if(await rateLimit({request})!==true)return respond({error:"Veuillez réessayer ultérieurement."},429);
   const body=await readBounded(request,"withdraw"),result=await withdraw(body);
   if(result?.withdrawn!==true||result.receipt!==body.receipt)fail(503);
   return respond({withdrawn:true,receipt:body.receipt},200);
  }catch(e){return respond({error:"Retrait non confirmé. Vérifiez la référence et le code, ou contactez Diploval."},e.httpStatus|| (e.code==="unverified"?404:503))}
 };
}
