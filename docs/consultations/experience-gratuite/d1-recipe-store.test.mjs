import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {openD1RecipeStore} from "./d1-recipe-store.mjs";
import {createEncryptedStore} from "../../../netlify/lib/dialogue-encrypted-store.mjs";
function setup(permit=async()=>true){
 const sql=new DatabaseSync(":memory:");sql.exec(readFileSync(new URL("./d1-recipe-schema.sql",import.meta.url),"utf8"));
 // Double local de la surface D1 prepare/bind/all, SQLite réel.
 const db={prepare(q){return {bind(...args){return {async all(){return {success:true,results:sql.prepare(q).all(...args)}}}}}}};
 const raw=openD1RecipeStore({db,enabled:true,permit});
 const store=createEncryptedStore({store:raw,key:Buffer.alloc(32,42)});
 return {sql,db,raw,store};
}
const id=()=>crypto.randomUUID();
const path=(d="recette-droit",r=id())=>"modular-v1/"+d+"/v1/"+r;
test("création chiffrée, lecture, absence d'écrasement et outbox atomique",async()=>{
 const {sql,store}=setup(),p=path();
 const first=await store.set(p,JSON.stringify({answer:"TEMOIN FICTIF"}),{onlyIfNew:true});
 assert.equal(first.modified,true);
 assert.equal((await store.set(p,JSON.stringify({answer:"autre"}),{onlyIfNew:true})).modified,false);
 const row=await store.getWithMetadata(p);
 assert.equal(row.data.answer,"TEMOIN FICTIF");
 assert.equal(row.etag,first.etag);
 const out=sql.prepare("SELECT * FROM recipe_outbox").all();
 assert.equal(out.length,1);assert.ok(!out[0].envelope.includes("TEMOIN FICTIF"));
});
test("concurrence : ETag périmé refusé ; une modification, un événement",async()=>{
 const {store,sql}=setup(),p=path();
 const a=await store.set(p,'{"answer":1}',{onlyIfNew:true});
 const results=await Promise.all([store.set(p,'{"answer":2}',{onlyIfMatch:a.etag}),store.set(p,'{"answer":3}',{onlyIfMatch:a.etag})]);
 assert.equal(results.filter(x=>x.modified).length,1);
 assert.equal(sql.prepare("SELECT COUNT(*) n FROM recipe_outbox").get().n,2);
});
test("échec de l'outbox : aucune écriture de la contribution",async()=>{
 const {store,sql}=setup(),p=path();
 sql.exec("CREATE TRIGGER fail_outbox BEFORE INSERT ON recipe_outbox BEGIN SELECT RAISE(ABORT,'fixture'); END;");
 await assert.rejects(store.set(p,'{"answer":1}',{onlyIfNew:true}));
 assert.equal(await store.getWithMetadata(p),null);
});
test("retrait local remplace la réponse, anciennes versions chiffrées en attente de purge",async()=>{
 const {store,sql}=setup(),p=path();
 const a=await store.set(p,'{"answer":"SECRET FICTIF"}',{onlyIfNew:true});
 await store.set(p,'{"withdrawn":true}',{onlyIfMatch:a.etag});
 assert.deepEqual((await store.getWithMetadata(p)).data,{withdrawn:true});
 assert.equal(sql.prepare("SELECT COUNT(*) n FROM recipe_outbox").get().n,2);
});
test("dossiers isolés et pagination bornée",async()=>{
 const {raw,store}=setup();
 const a=[id(),id()].sort();for(const r of a)await store.set(path("recette-a",r),'{"fixture":true}',{onlyIfNew:true});
 await store.set(path("recette-b",a[0]),'{"fixture":true}',{onlyIfNew:true});
 assert.deepEqual(await raw.listReceiptIds({dossierId:"recette-a",version:"v1",limit:1}),{ids:[a[0]],hasMore:true});
 assert.deepEqual(await raw.listReceiptIds({dossierId:"recette-a",version:"v1",limit:1,page:2}),{ids:[a[1]],hasMore:false});
});
test("refus sans budget, hors recette, sans précondition, et sans enveloppe",async()=>{
 const {db,store,raw,sql}=setup(async()=>false);
 assert.throws(()=>openD1RecipeStore({db,permit:()=>true}));
 await assert.rejects(store.set(path("le-pouvoir-face-au-droit"),'{}',{onlyIfNew:true}));
 await assert.rejects(store.set(path(),'{}',{onlyIfNew:true}));
 await assert.rejects(raw.set(path(),'{"answer":"clair"}',{onlyIfNew:true}));
 await assert.rejects(store.set(path(),'{}'));
 assert.equal(sql.prepare("SELECT COUNT(*) n FROM recipe_envelopes").get().n,0);
});
