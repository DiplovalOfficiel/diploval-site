// Pure admission preflight, not an HTTP endpoint or consent/security certification.
import {validateConfig,prepareContribution} from "./engine.mjs";
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const plain=v=>v!==null&&typeof v==="object"&&!Array.isArray(v)&&[Object.prototype,null].includes(Object.getPrototypeOf(v));
const reject=code=>{throw Object.assign(new Error("Contribution indisponible ou invalide."),{code})};
const datePattern=/^\d{4}-\d{2}-\d{2}$/;
function date(v){if(typeof v!=="string"||!datePattern.test(v))return false;const d=new Date(v+"T00:00:00Z");return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v}
export function admitDraft({config,policy,payload,today}={}){
 // config, policy and today MUST come from a trusted server, never the request.
 if(!plain(policy)||policy.enabled!==true||policy.status!=="open")reject("disabled");
 if(!date(today)||!date(policy.opens)||(!date(policy.closes)&&policy.closes!==null))reject("calendar");
 if(policy.closes!==null&&policy.closes<policy.opens)reject("calendar");
 if(today<policy.opens||(policy.closes!==null&&today>policy.closes))reject("closed");
 validateConfig(config);
 if(policy.dossierId!==config.dossierId||policy.questionnaireVersion!==config.questionnaireVersion||policy.referenceVersion!==config.referenceVersion)reject("policy-version");
 if(typeof policy.noticeVersion!=="string"||!policy.noticeVersion.trim())reject("notice");
 const strict=policy.requireExplicitConsent===true;
 const allowed=["questionnaireVersion","pathId","answers","noticeVersion","noticeRead",...(strict?["consentVersion","explicitConsent","withdrawalHash"]:[])];
 if(!plain(payload)||Object.keys(payload).some(k=>!allowed.includes(k)))reject("fields");
 if(strict&&(typeof policy.consentVersion!=="string"||!policy.consentVersion.trim()||payload.consentVersion!==policy.consentVersion||payload.explicitConsent!==true||typeof payload.withdrawalHash!=="string"||!/^[a-f0-9]{64}$/.test(payload.withdrawalHash)))reject("consent");
 if(payload.questionnaireVersion!==config.questionnaireVersion||payload.noticeVersion!==policy.noticeVersion||payload.noticeRead!==true)reject("notice-or-version");
 if(!plain(payload.answers)||JSON.stringify(payload).length>30000)reject("size");
 let result;try{result=prepareContribution(config,payload.pathId,payload.answers)}catch{reject("answers")}
 if(Object.keys(payload.answers).some(k=>!own(result.answers,k)))reject("hidden-or-empty-answer");
 return {...result,noticeVersion:policy.noticeVersion,noticeRead:true,...(strict?{privacy:{consentVersion:policy.consentVersion,explicitConsent:true,withdrawalHash:payload.withdrawalHash}}:{})};
}
