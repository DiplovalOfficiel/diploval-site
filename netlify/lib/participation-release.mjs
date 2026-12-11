import {decodeEncryptionKey} from "./dialogue-encrypted-store.mjs";
import {createHash} from "node:crypto";
import candidate from "../../docs/consultations/v04/droit-candidat-v1.json" with {type:"json"};
import manifest from "../../docs/consultations/v04/pilot-release.json" with {type:"json"};
const date=v=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+"T00:00:00Z"))&&new Date(v+"T00:00:00Z").toISOString().slice(0,10)===v;
export function questionnaireDigest(config){return createHash("sha256").update(JSON.stringify(config)).digest("hex")}
export function loadApprovedRelease({config=candidate,release=manifest}={}){
 if(release.approved!==true||release.dossierId!==config.dossierId||release.questionnaireVersion!==config.questionnaireVersion||release.referenceVersion!==config.referenceVersion||release.questionnaireSha256!==questionnaireDigest(config)||!date(release.opens)||(release.closes!==null&&(!date(release.closes)||release.closes<release.opens))||typeof release.noticeVersion!=="string"||!release.noticeVersion||typeof release.consentVersion!=="string"||!release.consentVersion||!Array.isArray(release.notice)||!release.notice.length||release.notice.some(t=>typeof t!=="string"||!t.trim()||/PROJET NON VALIDÉ/i.test(t))||typeof release.consentLabel!=="string"||!release.consentLabel.trim()||/provisoires|non publiées/i.test(config.scope))return null;
 return {config:structuredClone(config),release:structuredClone(release)};
}
export function trustedReleaseEnvironment(env){
 if (!env?.DIPLOVAL_PARTICIPATION_KEY) return false;
 let productionKey, testKey;
 try {
  productionKey = decodeEncryptionKey(env.DIPLOVAL_PARTICIPATION_KEY);
  if (env.DIPLOVAL_PARTICIPATION_TEST_KEY) {
   testKey = decodeEncryptionKey(env.DIPLOVAL_PARTICIPATION_TEST_KEY);
   if (productionKey.equals(testKey)) return false;
  }
 } catch {
  return false;
 } finally {
  productionKey?.fill(0);
  testKey?.fill(0);
 }
 return env?.DIPLOVAL_PARTICIPATION_REGION==="eu-central-1"&&env.DIPLOVAL_PARTICIPATION_RATE_VERIFIED==="OUI"&&env.DIPLOVAL_PARTICIPATION_PRIVACY_READY==="OUI"&&env.DIPLOVAL_PARTICIPATION_ADMIN==="production";
}
export function collectionAuthorized(env){return trustedReleaseEnvironment(env)&&env.DIPLOVAL_PARTICIPATION_LEGACY_CLOSED==="OUI"&&env.DIPLOVAL_PARTICIPATION_COLLECTION==="ouverte"&&env.DIPLOVAL_PARTICIPATION_RIGHTS==="actifs"}
