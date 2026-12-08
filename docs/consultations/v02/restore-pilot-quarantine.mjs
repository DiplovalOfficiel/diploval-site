// Outil de recette hors ligne. La destination doit être neuve, privée et isolée.
import {createHash} from "node:crypto";
import {createEncryptedStore} from "../../../netlify/lib/dialogue-encrypted-store.mjs";

const prefix = "modular-v1/le-pouvoir-face-au-droit/droit-modulaire-v1/";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const digest = data => createHash("sha256").update(data).digest("hex");

export async function restorePilotQuarantine({snapshot, withdrawals, key, destination, readCheckpoint}) {
  // Le point de contrôle provient d'une source indépendante, tenue à jour jusqu'à
  // la fin du contrôle. Le calculer depuis les fichiers à restaurer annule la garantie.
  const expected = await readCheckpoint();
  if (!expected || digest(snapshot) !== expected.snapshot || digest(withdrawals) !== expected.withdrawals)
    throw Error("Inventaire absent, périmé ou non authentifié.");

  const records = new Map();
  for (const [data, withdrawn] of [[snapshot, false], [withdrawals, true]]) {
    const seen = new Set();
    for (const {id, envelope} of JSON.parse(data)) {
      if (!uuid.test(id) || seen.has(id)) throw Error("Référence invalide ou dupliquée.");
      seen.add(id);
      // Un retrait postérieur remplace toujours la copie antérieure à ce retrait.
      records.set(id, {envelope, withdrawn});
    }
  }

  const restored = createEncryptedStore({store: destination, key});
  for (const [id, {envelope, withdrawn}] of records) {
    const path = prefix + id;
    const write = await destination.set(path, JSON.stringify(envelope), {onlyIfNew: true});
    if (write.modified !== true) throw Error("Destination déjà occupée.");
    const {data} = await restored.getWithMetadata(path);
    if (data.id !== id) throw Error("Référence restaurée incohérente.");
    if (withdrawn || data.schemaVersion === 2) {
      const fields = ["schemaVersion", "id", "withdrawn", "withdrawnAt", "withdrawalHash"];
      if (data.schemaVersion !== 2 || data.withdrawn !== true ||
          Object.keys(data).some(k => !fields.includes(k)) ||
          !Number.isFinite(Date.parse(data.withdrawnAt)) ||
          !/^[0-9a-f]{64}$/.test(data.withdrawalHash)) throw Error("Preuve de retrait invalide.");
    } else if (data.schemaVersion !== 1 || data.contribution?.dossierId !== "le-pouvoir-face-au-droit" ||
               data.contribution.questionnaireVersion !== "droit-modulaire-v1") {
      throw Error("Contribution hors périmètre.");
    }
  }
  const current = await readCheckpoint();
  if (current?.snapshot !== expected.snapshot || current?.withdrawals !== expected.withdrawals)
    throw Error("Inventaire modifié pendant la restauration.");
  return {verifiedObjects: records.size};
}
