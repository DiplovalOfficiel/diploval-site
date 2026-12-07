// Pure configuration engine — prototype, no persistence or network.
const ID=/^[a-z][a-z0-9-]{0,63}$/;
const TYPES=new Set(["single","multiple","text"]);
const MODULES=new Set(["questionnaire","experience","proposal","assessment","argument","source","territory","specialist"]);
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const plain=o=>o!==null&&typeof o==="object"&&!Array.isArray(o);
const nonempty=s=>typeof s==="string"&&s.trim().length>0;
const validId=s=>typeof s==="string"&&ID.test(s);
function fail(s){throw new Error(s)}
export function validateConfig(c){
 if(!plain(c)||c.schemaVersion!==1||!validId(c.dossierId)||!nonempty(c.referenceVersion)||!validId(c.questionnaireVersion)||!nonempty(c.title)||!nonempty(c.objective)||!nonempty(c.scope))fail("Invalid consultation identity or scope");
 if(!Array.isArray(c.paths)||!c.paths.length)fail("At least one participation path required");
 const paths=new Set(),ids=new Set();
 for(const p of c.paths){
  if(!plain(p)||!validId(p.id)||paths.has(p.id)||!nonempty(p.label)||!Array.isArray(p.modules)||!p.modules.length)fail("Invalid path");
  paths.add(p.id);const prior=new Map(),moduleIds=new Set();
  for(const m of p.modules){
   if(!plain(m)||!validId(m.id)||moduleIds.has(m.id)||!MODULES.has(m.kind)||!nonempty(m.label)||!Array.isArray(m.questions)||!m.questions.length)fail("Invalid module");
   moduleIds.add(m.id);
   for(const q of m.questions){
    if(!plain(q)||!validId(q.id)||ids.has(q.id)||!TYPES.has(q.type)||!nonempty(q.label)||typeof q.required!=="boolean")fail("Invalid or duplicate question");
    for(const field of ["theme","help"]){if(own(q,field)&&(!nonempty(q[field])||q[field].length>(field==="theme"?200:2000)))fail("Invalid question presentation metadata");}
    ids.add(q.id);
    if(q.type==="text"){
     if(!Number.isInteger(q.maxLength)||q.maxLength<1||q.maxLength>4000||own(q,"options"))fail("Invalid text limits");
    }else{
     if(!Array.isArray(q.options)||q.options.length<2||q.options.length>30)fail("Invalid choice options");
     const seen=new Set();
     for(const o of q.options){if(!plain(o)||!validId(o.id)||seen.has(o.id)||!nonempty(o.label))fail("Invalid or duplicate option");seen.add(o.id)}
    }
    if(own(q,"when")){
     const w=q.when,prev=plain(w)?prior.get(w.question):null;
     if(!prev||prev.type!=="single"||!prev.options.some(o=>o.id===w.equals))fail("Condition must reference an earlier single choice in same path");
    }
    prior.set(q.id,q);
   }
  }
 }
 return c;
}
function questions(c,pathId){const p=c.paths.find(p=>p.id===pathId);if(!p)fail("Unknown path");return p.modules.flatMap(m=>m.questions)}
function validAnswer(q,v){
 if(q.type==="text")return typeof v==="string"&&v.trim().length>0&&v.length<=q.maxLength;
 if(q.type==="single")return typeof v==="string"&&q.options.some(o=>o.id===v);
 return Array.isArray(v)&&v.length>0&&new Set(v).size===v.length&&v.every(x=>typeof x==="string"&&q.options.some(o=>o.id===x));
}
export function evaluate(c,pathId,answers={}){
 validateConfig(c);if(!plain(answers))fail("Answers must be an object");
 const qs=questions(c,pathId),known=new Set(qs.map(q=>q.id)),visible=[],clean=Object.create(null),errors=[];
 for(const k of Object.keys(answers))if(!known.has(k))errors.push({question:k,code:"unknown"});
 for(const q of qs){
  if(q.when&&clean[q.when.question]!==q.when.equals)continue;
  visible.push(q.id);const v=own(answers,q.id)?answers[q.id]:undefined;
  const empty=v===undefined||v===null||(typeof v==="string"&&!v.trim())||(Array.isArray(v)&&!v.length);
  if(empty){if(q.required)errors.push({question:q.id,code:"required"});continue}
  if(!validAnswer(q,v)){errors.push({question:q.id,code:"invalid"});continue}
  clean[q.id]=q.type==="text"?v.trim():Array.isArray(v)?[...v]:v;
 }
 if(!Object.keys(clean).length)errors.push({question:null,code:"empty"});
 return {visible,answers:clean,errors,valid:!errors.length};
}
export function prepareContribution(c,pathId,answers){
 const r=evaluate(c,pathId,answers);if(!r.valid)fail("Invalid contribution");
 return {dossierId:c.dossierId,referenceVersion:c.referenceVersion,questionnaireVersion:c.questionnaireVersion,pathId,answers:r.answers};
}
