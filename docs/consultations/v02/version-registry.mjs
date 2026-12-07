// Registre de versions approuvées, distinct des brouillons Decap.
import {validateConfig} from "./engine.mjs";
const clone=v=>JSON.parse(JSON.stringify(v));
const freeze=v=>{if(v&&typeof v==="object"){for(const x of Object.values(v))freeze(x);Object.freeze(v)}return v};
export function createVersionRegistry({snapshots=[],activation=[]}={}){
 if(!Array.isArray(snapshots)||!Array.isArray(activation))throw Error("Registre invalide.");
 const configs=new Map(),active=new Map();
 for(const input of snapshots){
  const c=validateConfig(clone(input)),id=c.dossierId+"/"+c.questionnaireVersion;
  if(configs.has(id))throw Error("Version déjà enregistrée.");
  if(c.questionnaireVersion.startsWith("prototype")||c.paths.some(p=>p.modules.some(m=>m.questions.some(q=>q.options?.some(o=>/^opt-\\d+$/.test(o.id))))))throw Error("Identifiants provisoires interdits.");
  configs.set(id,freeze(c));
 }
 // Seul le serveur fournit la politique d'activation, jamais le CMS public ni le navigateur.
 for(const p of activation){
  const c=configs.get(p.dossierId+"/"+p.questionnaireVersion);
  if(!c||p.enabled!==true||p.status!=="open"||p.referenceVersion!==c.referenceVersion||active.has(p.dossierId))throw Error("Activation invalide ou concurrente.");
  active.set(p.dossierId,freeze(clone(p)));
 }
 async function loadConfiguration(dossierId,version){
  const c=configs.get(dossierId+"/"+version);
  if(!c)return null;
  const p=active.get(dossierId);
  return {config:c,policy:p?.questionnaireVersion===version?p:{enabled:false}};
 }
 return Object.freeze({loadConfiguration});
}
