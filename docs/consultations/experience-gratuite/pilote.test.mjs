import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {schema, reserve, seal, scheduledBackup, restore} from './pilote.mjs';

function database() {
  const db = new DatabaseSync(':memory:');
  db.exec(schema);
  return db;
}
const metrics = ['requests','rowsRead','rowsWritten','dbBytes','accountBytes','backupBytes','downloadBytes','apiCalls'];
function budget() {
  const db = database();
  for (const name of metrics) db.prepare('INSERT INTO quota VALUES (?, 0, 100)').run(name);
  return db;
}
const cost = n => Object.fromEntries(metrics.map(name => [name,n]));
test('70 % puis 90 % : alertes uniques pour chaque quota, réservations atomiques', () => {
  const db = budget();
  assert.ok(reserve(db,cost(69),metrics,true));
  assert.equal(db.prepare('SELECT count(*) n FROM alert').get().n,0);
  assert.ok(reserve(db,cost(1),metrics,true));
  assert.equal(db.prepare('SELECT count(*) n FROM alert WHERE threshold=70').get().n,metrics.length);
  assert.ok(reserve(db,cost(19),metrics,true));
  for (let i=0;i<2;i++) assert.equal(reserve(db,cost(1),metrics,true),false);
  assert.equal(db.prepare('SELECT count(*) n FROM alert WHERE threshold=90').get().n,metrics.length);
  assert.equal(db.prepare('SELECT sum(used) n FROM quota').get().n,89*metrics.length);
});
test('offre inconnue, estimation absente ou négative : aucune réservation', () => {
  const db=budget();
  assert.equal(reserve(db,cost(1),metrics,false),false);
  assert.equal(reserve(db,{},metrics,true),false);
  assert.throws(()=>reserve(db,cost(-1),metrics,true));
  assert.equal(db.prepare('SELECT sum(used) n FROM quota').get().n,0);
});
async function fixture() {
  const db=database();
  const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  const objects=new Map();
  const archive={
    async putOnce(seq,value) {
      if(objects.has(seq)) assert.equal(objects.get(seq),value);
      objects.set(seq,value);
    },
    async read(seq) { if(!objects.has(seq)) throw Error('Archive absente'); return objects.get(seq); }
  };
  async function add(seq, consultation) {
    const row={seq,consultation,record:'fixture'};
    const envelope=await seal(row,key,'Réponse fictive '+seq);
    db.prepare('INSERT INTO delta VALUES (?,?,?,?)').run(seq,consultation,row.record,envelope);
  }
  await add(1,'pilote-a');
  return {db,key,objects,archive,add};
}
test('incrément automatique, reprise après accusé perdu et lot vide',async()=>{
  const {db,archive,objects,add}=await fixture();
  await assert.rejects(scheduledBackup(db,{async putOnce(...args){await archive.putOnce(...args);throw Error('réseau');}},()=>true));
  assert.equal(db.prepare('SELECT cursor FROM checkpoint').get().cursor,0);
  await scheduledBackup(db,archive,()=>true);
  await add(2,'pilote-b');
  assert.equal(await scheduledBackup(db,archive,()=>true),1);
  assert.equal(await scheduledBackup(db,archive,()=>true),0);
  assert.equal(objects.size,2);
  assert.ok(![...objects.values()].join('').includes('Réponse fictive'));
});
test('budget refusé : zéro appel au stockage indépendant',async()=>{
  const {db,archive,objects}=await fixture();
  await assert.rejects(scheduledBackup(db,archive,()=>false));
  assert.equal(objects.size,0);
});
test('restauration après retrait du même identifiant dans un seul dossier',async()=>{
  const {db,key,archive,add}=await fixture();
  await add(2,'pilote-b');
  await scheduledBackup(db,archive,()=>true);
  const withdrawn=new Set([JSON.stringify(['pilote-a','fixture'])]);
  const result=await restore(archive,async()=>({end:2,withdrawn}),key);
  assert.deepEqual([...result.values()],['Réponse fictive 2']);
});
test('registre indisponible, archive manquante ou altérée : restauration refusée',async()=>{
  const {db,key,archive,objects}=await fixture();
  await scheduledBackup(db,archive,()=>true);
  const manifest=end=>async()=>({end,withdrawn:new Set()});
  await assert.rejects(restore(archive,async()=>null,key));
  await assert.rejects(restore(archive,manifest(2),key));
  const row=JSON.parse(objects.get(1));row.consultation='autre';
  objects.set(1,JSON.stringify(row));
  await assert.rejects(restore(archive,manifest(1),key));
});
