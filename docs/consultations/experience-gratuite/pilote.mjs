// Expérience isolée. Aucun accès réseau ni route HTTP.
export const schema = `
CREATE TABLE quota (
  metric TEXT PRIMARY KEY, used INTEGER NOT NULL CHECK(used >= 0),
  ceiling INTEGER NOT NULL CHECK(ceiling > 0)
);
CREATE TABLE alert (
  metric TEXT, threshold INTEGER, PRIMARY KEY(metric, threshold)
);
CREATE TABLE delta (
  seq INTEGER PRIMARY KEY AUTOINCREMENT, consultation TEXT NOT NULL,
  record TEXT NOT NULL, envelope TEXT NOT NULL
);
CREATE TABLE checkpoint (cursor INTEGER NOT NULL);
INSERT INTO checkpoint VALUES (0);
`;

// Une seule transaction réserve toutes les ressources avant l'opération.
// Les compteurs de l'expérience couvrent la période entière, sans remise à zéro.
export function reserve(db, costs, metrics, verifiedFree) {
  if (verifiedFree !== true || !metrics.length ||
      metrics.some(name => !Object.hasOwn(costs, name)) ||
      Object.keys(costs).length !== metrics.length) return false;
  db.exec('BEGIN IMMEDIATE');
  try {
    let allowed = true;
    const updated = [];
    for (const name of metrics) {
      const row = db.prepare('SELECT * FROM quota WHERE metric = ?').get(name);
      const cost = costs[name];
      if (!row || !Number.isSafeInteger(cost) || cost < 0) throw Error('Estimation inconnue');
      const projected = row.used + cost;
      if (!Number.isSafeInteger(projected)) throw Error('Estimation invalide');
      for (const threshold of [70, 90]) {
        if (projected * 100 >= row.ceiling * threshold)
          db.prepare('INSERT OR IGNORE INTO alert VALUES (?, ?)').run(name, threshold);
      }
      if (projected * 100 >= row.ceiling * 90) allowed = false;
      updated.push([projected, name]);
    }
    if (allowed)
      for (const pair of updated) db.prepare('UPDATE quota SET used=? WHERE metric=?').run(...pair);
    db.exec('COMMIT');
    return allowed;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

const utf8 = new TextEncoder();
const decode = new TextDecoder();
const context = row => utf8.encode(JSON.stringify([row.seq, row.consultation, row.record]));

export async function seal(row, key, value) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const body = await crypto.subtle.encrypt({name:'AES-GCM', iv, additionalData:context(row)}, key, utf8.encode(value));
  return JSON.stringify([Array.from(iv), Array.from(new Uint8Array(body))]);
}

async function unseal(row, key) {
  const [iv, body] = JSON.parse(row.envelope).map(bytes => Uint8Array.from(bytes));
  return decode.decode(await crypto.subtle.decrypt({name:'AES-GCM', iv, additionalData:context(row)}, key, body));
}

// Le magasin indépendant doit garantir putOnce idempotent, ou refuser tout conflit.
// Le contrôle budgétaire doit réserver chaque tentative, y compris les reprises.
export async function scheduledBackup(db, archive, permit) {
  const start = db.prepare('SELECT cursor FROM checkpoint').get().cursor;
  const rows = db.prepare('SELECT * FROM delta WHERE seq>? ORDER BY seq LIMIT 32').all(start);
  for (const row of rows) {
    if (!await permit(row)) throw Error('Réservation refusée');
    await archive.putOnce(row.seq, JSON.stringify(row));
    db.prepare('UPDATE checkpoint SET cursor=? WHERE cursor<?').run(row.seq, row.seq);
  }
  return rows.length;
}

// La source indépendante fournit le dernier inventaire complet des retraits et
// le dernier numéro archivé. Indisponibilité ou archive incomplète = refus.
export async function restore(archive, latest, key) {
  const manifest = await latest();
  if (!Number.isSafeInteger(manifest?.end) || manifest.end < 0 ||
      !(manifest.withdrawn instanceof Set)) throw Error('Registre indisponible');
  const results = new Map();
  for (let seq = 1; seq <= manifest.end; seq++) {
    const row = JSON.parse(await archive.read(seq));
    if (row.seq !== seq) throw Error('Séquence incorrecte');
    const id = JSON.stringify([row.consultation, row.record]);
    if (!manifest.withdrawn.has(id)) results.set(id, await unseal(row, key));
  }
  return results;
}
