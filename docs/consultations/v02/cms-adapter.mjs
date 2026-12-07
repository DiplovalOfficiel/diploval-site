import {validateConfig} from "./engine.mjs";
// Draft only: no public rendering, no storage or collection.
const nonempty=v=>typeof v==="string"&&v.trim()!=="";
const empty=v=>v==null||v===""||(Array.isArray(v)&&v.length===0);
function list(v,name){if(!Array.isArray(v))throw Error(name+" : liste requise");return v}
function obj(v,name){if(!v||typeof v!=="object"||Array.isArray(v))throw Error(name+" : objet requis");return v}
export function fromPublicationDraft(publication){
 const p=obj(publication,"Publication"),d=p.participation_draft;
 if(d==null)return null;
 obj(d,"Brouillon");
 if(Object.values(d).every(empty))return null;
 const paths=list(d.paths,"Parcours").map(path=>{
  obj(path,"Parcours");return {id:path.id,label:path.label,modules:list(path.modules,"Modules").map(m=>{
   obj(m,"Module");return {id:m.id,label:m.label,kind:m.kind,questions:list(m.questions,"Questions").map(q=>{
    obj(q,"Question");const out={id:q.id,label:q.label,type:q.type,required:q.required??false};
    for(const field of ["theme","help"]){if(!empty(q[field]))out[field]=q[field];}
    if(q.type==="text"){
     if(!empty(q.options))throw Error("Un texte libre ne peut pas avoir d'options");
     out.maxLength=empty(q.maxLength)?1500:q.maxLength;
    }else{
     if(!empty(q.maxLength))throw Error("Longueur réservée au texte libre");
     out.options=q.options;
    }
    if(q.when!=null){
     obj(q.when,"Condition");const a=nonempty(q.when.question),b=nonempty(q.when.equals);
     if(a!==b)throw Error("Condition incomplète");
     if(a&&b)out.when={question:q.when.question,equals:q.when.equals};
    }
    return out;
   })};
  })};
 });
 return validateConfig({schemaVersion:1,dossierId:p.id,referenceVersion:p.version,title:p.title,questionnaireVersion:d.questionnaireVersion,objective:d.objective,scope:d.scope,paths});
}
