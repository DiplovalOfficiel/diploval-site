import fs from 'node:fs';
import path from 'node:path';
const areas=new Set(['paix','institutionnelle','vivant']);
const docTypes=new Set(['Publication','Communiqué']),eventTypes=new Set(['Publication','Travaux','Transmission','Réception','Coopération']);
const safeURL=x=>!x||/^\/(?:assets|diplomatie|communiques|publications)\//.test(x)||/^https:\/\/[^/\s]+(?:\/|$)/.test(x);
export function generateDiplomaticRegister(root){
 const register=JSON.parse(fs.readFileSync(path.join(root,'content/diplomatie-public.json'),'utf8'));
 for(const group of ['documents','events']){
  if(!Array.isArray(register[group])||register[group].some(x=>x.publication_authorized!==true))throw Error('Diplomatic register must contain only explicitly authorised public entries: '+group);
 }
 const seen=new Set();
 const pick=(list,type)=>list.filter(x=>x.publication_authorized===true).map(x=>{
  if(!x.id||seen.has(type+':'+x.id)||!areas.has(x.area)||!x.title||!x.summary||!x.date||!x.url||!safeURL(x.url)||!safeURL(x.enUrl)||!(type==='documents'?docTypes.has(x.kind):eventTypes.has(x.type)))throw Error('Invalid public diplomatic entry: '+x.id);
  seen.add(type+':'+x.id);
  const fields=['id','title','enTitle','summary','enSummary','date','area','url','enUrl',...(type==='documents'?['kind','version','status']:['type'])];
  const y=Object.fromEntries(fields.filter(k=>x[k]!==undefined).map(k=>[k,x[k]]));y.enTitle||=y.title;y.enSummary||=y.summary;return y;
 });
 const docs=pick(register.documents,'documents'),events=pick(register.events,'events');
 const safe=v=>JSON.stringify(v,null,2).replace(/</g,'\\u003c');
 fs.writeFileSync(path.join(root,'diplomatie/data.js'),'const documents = '+safe(docs)+';\nconst events = '+safe(events)+';\n');
}

