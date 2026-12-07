// Internal analysis prototype. No public release, no storage, no raw text in output.
import {validateConfig,evaluate} from "./engine.mjs";
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
export function aggregateInternal(config,records){
 validateConfig(config);
 if(!Array.isArray(records))throw Error("Records must be an array");
 const paths=new Map(config.paths.map(p=>{
  const questions=p.modules.flatMap(m=>m.questions.map(q=>({
   questionId:q.id,label:q.label,moduleKind:m.kind,type:q.type,eligible:0,answered:0,omitted:0,notShown:0,
   options:q.type==="text"?[]:q.options.map(o=>({id:o.id,label:o.label,count:0}))
  })));
  return [p.id,{pathId:p.id,label:p.label,contributions:0,questions}];
 }));
 const seen=new Set();let total=0;
 for(const row of records){
  if(!row||typeof row.id!=="string"||!row.id.trim()||seen.has(row.id))throw Error("Missing or repeated internal record ID");
  seen.add(row.id);
  if(row.dossierId!==config.dossierId||row.referenceVersion!==config.referenceVersion||row.questionnaireVersion!==config.questionnaireVersion)throw Error("Version or dossier mismatch");
  // An upstream authorized reviewer must select one current eligible record per submission.
  // This flag is NOT an authorization mechanism.
  if(row.analysisState!=="accepted")throw Error("Record not approved for analysis");
  const p=paths.get(row.pathId);if(!p)throw Error("Unknown path");
  const r=evaluate(config,row.pathId,row.answers);
  if(!r.valid||Object.keys(row.answers).some(k=>!own(r.answers,k)))throw Error("Invalid or hidden answer");
  total++;p.contributions++;
  for(const q of p.questions){
   if(!r.visible.includes(q.questionId)){q.notShown++;continue}
   q.eligible++;
   if(!own(r.answers,q.questionId)){q.omitted++;continue}
   q.answered++;
   if(q.type!=="text"){
    const selected=Array.isArray(r.answers[q.questionId])?r.answers[q.questionId]:[r.answers[q.questionId]];
    for(const o of q.options)if(selected.includes(o.id))o.count++;
   }
  }
 }
 return {dossierId:config.dossierId,referenceVersion:config.referenceVersion,questionnaireVersion:config.questionnaireVersion,unit:"contributions-not-unique-persons",representative:false,total,paths:[...paths.values()]};
}
