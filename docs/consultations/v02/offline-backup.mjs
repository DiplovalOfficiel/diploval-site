// Archives hors Netlify. Entrées : enveloppes déjà chiffrées du pilote.
import {spawn} from "node:child_process";
import {createHash,randomUUID,X509Certificate} from "node:crypto";
import {mkdtemp,open,readFile,link,unlink,readdir,rm,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {dirname,join} from "node:path";
import {pathToFileURL} from "node:url";
import {restorePilotQuarantine} from "./restore-pilot-quarantine.mjs";
import {decodeEncryptionKey} from "../../../netlify/lib/dialogue-encrypted-store.mjs";

const hash=b=>createHash("sha256").update(b).digest("hex");
const limit=64*1024*1024;
async function boundedFile(path){
 const f=await open(path,"r");
 try{const info=await f.stat();if(!info.isFile()||info.size>limit)throw Error("Fichier absent ou trop volumineux.");return await f.readFile();}
 finally{await f.close();}
}
function cms(args,input){
 return new Promise((resolve,reject)=>{
  const child=spawn("openssl",["cms",...args],{stdio:["pipe","pipe","ignore"]});
  let bytes=0;const chunks=[];
  child.on("error",reject);
  child.stdout.on("data",chunk=>{bytes+=chunk.length;if(bytes>limit)child.kill();else chunks.push(chunk)});
  child.stdin.on("error",()=>{});
  child.on("close",code=>code===0&&bytes<=limit?resolve(Buffer.concat(chunks)):reject(Error("Échec OpenSSL CMS, vérifier la clé et le support.")));
  child.stdin.end(input);
 });
}
async function publishNew(path,data){
 const temp=join(dirname(path),"."+randomUUID()+".partial");
 const f=await open(temp,"wx",0o600);
 try{
  try{await f.writeFile(data);await f.sync();}finally{await f.close();}
  await link(temp,path);
  const dir=await open(dirname(path),"r");
  try{await dir.sync();}finally{await dir.close();}
 }finally{await unlink(temp);}
}
export async function seal(inputFile,archive,certificateFile,fingerprint){
 const certificate=new X509Certificate(await boundedFile(certificateFile));
 const publicKey=certificate.publicKey;
 if(certificate.fingerprint256!==fingerprint||publicKey.asymmetricKeyType!=="rsa"||publicKey.asymmetricKeyDetails.modulusLength<3072)
  throw Error("Certificat de récupération ou empreinte invalide.");
 const input=await boundedFile(inputFile);
 const records=JSON.parse(input);
 if(!Array.isArray(records)||records.some(r=>r?.envelope?.algorithm!=="AES-256-GCM"))throw Error("Inventaire d’enveloppes chiffrées requis.");
 const dir=await mkdtemp(join(tmpdir(),"dip-cert-"));
 try{
  const verified=join(dir,"recipient.pem");await writeFile(verified,certificate.toString(),{mode:0o600});
  const bytes=await cms(["-encrypt","-binary","-outform","DER","-aes-256-gcm","-recip",verified,"-keyopt","rsa_padding_mode:oaep","-keyopt","rsa_oaep_md:sha256"],input);
  await publishNew(archive,bytes);
 }finally{await rm(dir,{recursive:true,force:true});}
 return hash(input);
}
export async function recover({archive,journal,checkpoint,keyFile,recoveryKey,parent}){
 const decrypt=async path=>(await cms(["-decrypt","-binary","-inform","DER","-inkey",recoveryKey,...(process.env.DIPLOVAL_BACKUP_PASSPHRASE_FILE?["-passin","file:"+process.env.DIPLOVAL_BACKUP_PASSPHRASE_FILE]:[])],await boundedFile(path))).toString("utf8");
 const snapshot=await decrypt(archive),withdrawals=await decrypt(journal);
 const key=decodeEncryptionKey((await boundedFile(keyFile)).toString().trim());
 try{
  const path=await mkdtemp(join(parent,"quarantaine-"));
  const file=k=>join(path,encodeURIComponent(k));
  const destination={
   async *list(){yield {blobs:(await readdir(path)).map(n=>({key:decodeURIComponent(n)}))};},
   async set(k,value,{onlyIfNew}){if(!onlyIfNew)throw Error("Écriture hors quarantaine.");await publishNew(file(k),value);return {modified:true};},
   async getWithMetadata(k){const raw=await readFile(file(k));return {data:JSON.parse(raw),etag:hash(raw)};}
  };
  const readCheckpoint=async()=>JSON.parse(await boundedFile(checkpoint));
  const report=await restorePilotQuarantine({snapshot,withdrawals,key,destination,readCheckpoint});
  return {...report,path};
 }finally{key.fill(0);}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [action,...args]=process.argv.slice(2);
 try{
  if(action==="archiver"&&args.length===4)console.log(await seal(...args));
  else if(action==="restaurer"&&args.length===6){
   const [archive,journal,checkpoint,keyFile,recoveryKey,parent]=args;
   const report=await recover({archive,journal,checkpoint,keyFile,recoveryKey,parent});
   console.log(report.verifiedObjects+" objets vérifiés. Quarantaine privée : "+report.path);
  }else throw Error("Voir la procédure SAUVEGARDE_HORS_NETLIFY.md.");
 }catch(e){console.error(e.message);process.exitCode=1;}
}
