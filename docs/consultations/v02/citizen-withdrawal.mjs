// Candidate withdrawal service: not attached to any public route.
import {createHash,timingSafeEqual} from "node:crypto";
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const ID=/^[a-z][a-z0-9-]{0,63}$/;
const fail=code=>{throw Object.assign(Error("Retrait non confirmé."),{code})};
const hash=code=>createHash("sha256").update(code,"utf8").digest("hex");
function equal(a,b){return typeof a==="string"&&/^[a-f0-9]{64}$/.test(a)&&timingSafeEqual(Buffer.from(a,"hex"),Buffer.from(b,"hex"))}
export function createCitizenWithdrawal({enabled=false,privateStore,now=()=>new Date()}={}){
 if(!enabled)return async()=>fail("disabled");
 if(!privateStore||typeof privateStore.getWithMetadata!=="function"||typeof privateStore.set!=="function")fail("configuration");
 return async({dossierId,version,receipt,withdrawalCode}={})=>{
  if(!ID.test(dossierId||"")||!ID.test(version||"")||!UUID.test(receipt||"")||typeof withdrawalCode!=="string"||!/^[a-f0-9]{64}$/.test(withdrawalCode))fail("unverified");
  const path="modular-v1/"+dossierId+"/"+version+"/"+receipt,proof=hash(withdrawalCode);
  const old=await privateStore.getWithMetadata(path,{type:"json",consistency:"strong"});
  const data=old?.data;
  if(!old?.etag||data?.id!==receipt)fail("unverified");
  // A retry can confirm the same withdrawal without restoring any answers.
  if(data.schemaVersion===2&&data.withdrawn===true&&equal(data.withdrawalHash,proof))return {withdrawn:true,receipt};
  if(data.schemaVersion!==1||!equal(data.privacy?.withdrawalHash,proof))fail("unverified");
  const stamp=now();if(!(stamp instanceof Date)||!Number.isFinite(stamp.getTime()))fail("configuration");
  // Atomic replacement. The tombstone retains no responses or moderation history.
  // Keep the pseudonymous proof only until closure + backup purge to prevent replay.
  const tombstone={schemaVersion:2,id:receipt,withdrawn:true,withdrawnAt:stamp.toISOString(),withdrawalHash:proof};
  try{await privateStore.set(path,JSON.stringify(tombstone),{onlyIfMatch:old.etag})}catch{}
  const saved=await privateStore.getWithMetadata(path,{type:"json",consistency:"strong"});
  if(saved?.data?.schemaVersion!==2||saved.data.withdrawn!==true||saved.data.id!==receipt||!equal(saved.data.withdrawalHash,proof))fail("write-unconfirmed");
  return {withdrawn:true,receipt};
 };
}
