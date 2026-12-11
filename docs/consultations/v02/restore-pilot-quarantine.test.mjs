import test from "node:test";
import assert from "node:assert/strict";
import {createHash, randomBytes, randomUUID} from "node:crypto";
import {mkdtemp, mkdir, readdir, writeFile, readFile, rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createEncryptedStore} from "../../../netlify/lib/dialogue-encrypted-store.mjs";
import {createCitizenWithdrawal} from "./citizen-withdrawal.mjs";
import {restorePilotQuarantine} from "./restore-pilot-quarantine.mjs";

const digest = value => createHash("sha256").update(value).digest("hex");
const dossierId = "le-pouvoir-face-au-droit", version = "droit-modulaire-v1";
const path = id => "modular-v1/" + dossierId + "/" + version + "/" + id;

async function fixture(t) {
  const dir = await mkdtemp(join(tmpdir(), "diploval-fictif-"));
  t.after(() => rm(dir, {recursive:true, force:true}));
  // Adaptateur fichier mono-processus réservé à cette recette.
  async function store(name) {
    const folder = join(dir, name);
    await mkdir(folder);
    const file = k => join(folder, encodeURIComponent(k));
    async function getWithMetadata(k) {
      try {const raw = await readFile(file(k), "utf8"); return {data: JSON.parse(raw), etag: digest(raw)}}
      catch (error) {if (error.code === "ENOENT") return null; throw error}
    }
    return {getWithMetadata, async *list() {
      yield {blobs:(await readdir(folder)).map(name=>({key:decodeURIComponent(name)}))};
    }, async set(k, value, options) {
      if (options.onlyIfMatch && (await getWithMetadata(k))?.etag !== options.onlyIfMatch) return {modified:false};
      try {await writeFile(file(k), value, {flag:options.onlyIfNew ? "wx" : "w",mode:0o600});return {modified:true}}
      catch (error) {if (error.code === "EEXIST") return {modified:false}; throw error}
    }};
  }
  const key = randomBytes(32), code = randomBytes(32).toString("hex");
  const source = await store("source"), destination = await store("quarantaine");
  const active = createEncryptedStore({store:source,key});
  const ids = [randomUUID(),randomUUID()], entries = [];
  for (const id of ids) {
    const record = {schemaVersion:1,id,contribution:{dossierId,questionnaireVersion:version,answers:{texte:"FICTIF"}},
      privacy:{withdrawalHash:digest(code)}};
    await active.set(path(id), JSON.stringify(record), {onlyIfNew:true});
    entries.push({id,envelope:(await source.getWithMetadata(path(id))).data});
  }
  const snapshot = JSON.stringify(entries);
  await createCitizenWithdrawal({enabled:true, privateStore:active})({dossierId,version,receipt:ids[0],withdrawalCode:code});
  const withdrawals = JSON.stringify([{id:ids[0],envelope:(await source.getWithMetadata(path(ids[0]))).data}]);
  const checkpoint = {snapshot:digest(snapshot),withdrawals:digest(withdrawals)};
  return {key, snapshot, withdrawals, destination, readCheckpoint:async()=>checkpoint, ids};
}
test("copie antérieure au retrait : la quarantaine contient la preuve seule et conserve l’autre réponse", async t => {
  const f = await fixture(t);
  assert.deepEqual(await restorePilotQuarantine(f), {verifiedObjects:2});
  const restored = createEncryptedStore({store:f.destination,key:f.key});
  const removed = (await restored.getWithMetadata(path(f.ids[0]))).data;
  assert.equal(removed.withdrawn,true);
  assert.equal(removed.contribution,undefined);
  assert.equal((await restored.getWithMetadata(path(f.ids[1]))).data.contribution.answers.texte,"FICTIF");
  await assert.rejects(restorePilotQuarantine(f), /occupée/);
});
test("registre périmé ou point de contrôle absent : aucune écriture", async t => {
  const f = await fixture(t);
  await assert.rejects(restorePilotQuarantine({...f,withdrawals:"[]"}), /Inventaire/);
  await assert.rejects(restorePilotQuarantine({...f,readCheckpoint:async()=>null}), /Inventaire/);
  assert.equal(await f.destination.getWithMetadata(path(f.ids[0])),null);
});
test("retrait concurrent : la quarantaine ne reçoit aucun résultat de validation", async t => {
  const f=await fixture(t), initial=await f.readCheckpoint();
  let reads=0;
  await assert.rejects(restorePilotQuarantine({...f,readCheckpoint:async()=>++reads===1?initial:{...initial,withdrawals:"nouvelle version"}}),/pendant/);
});

test("objet hors inventaire : arrêt avant la première écriture", async t => {
  const f = await fixture(t);
  await f.destination.set("etranger", "{}", {onlyIfNew:true});
  await assert.rejects(restorePilotQuarantine(f), /occupée/);
  assert.equal(await f.destination.getWithMetadata(path(f.ids[1])), null);
});
