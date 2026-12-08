// Public UI candidate; preview mode cannot send real data.
import {prepareCitizenSubmission,transmitCitizenSubmission} from "./citizen-submit.mjs";
const node=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e};
const button=(text,fn)=>{const b=node("button",text);b.type="button";b.className="button button-outline";b.addEventListener("click",fn);return b};
const checkbox=(text)=>{const label=node("label"),input=node("input");input.type="checkbox";label.style.display="block";label.style.margin=".6rem 0";label.append(input,document.createTextNode(" "+text));return {label,input}};
const status=()=>{const p=node("p");p.setAttribute("role","status");return p};
function proof(parent,prepared){const dl=node("dl");for(const [title,value] of [["Référence de votre contribution",prepared.receipt],["Code personnel de retrait",prepared.withdrawalCode]]){const dd=node("dd",value);dd.style.overflowWrap="anywhere";dl.append(node("dt",title),dd)}parent.append(dl,node("p","Conservez ces deux éléments dans un endroit privé. Le code est indispensable pour retirer votre contribution. Diploval ne pourra pas vous le renvoyer."));}
export function mountSubmission(parent,{config,release,pathId,answers,lock,finish,onReceipt}){
 const wrap=node("section");wrap.className="dp-card";wrap.append(node("h3","Protection de vos données"));
 const notice=node("details");notice.open=true;notice.append(node("summary","Notice de traitement des contributions"));for(const line of release.notice)notice.append(node("p",line));wrap.append(notice);
 const read=checkbox("J’ai pris connaissance de la notice."),consent=checkbox(release.consentLabel),msg=status();wrap.append(read.label,consent.label,msg);
 let prepared=null,sending=false;
 const prepare=button("Préparer mon envoi",async()=>{
  if(sending)return;sending=true;prepare.disabled=true;
  try{
   prepared=await prepareCitizenSubmission({config,pathId,answers,noticeVersion:release.noticeVersion,consentVersion:release.consentVersion,noticeRead:read.input.checked,explicitConsent:consent.input.checked});
   if(!parent.contains(wrap))return;
   lock(wrap);wrap.replaceChildren(node("h3","Conserver mon justificatif"),node("p","Votre contribution n’a pas encore été envoyée."));proof(wrap,prepared);
   const sendStatus=status();const send=button("Envoyer ma contribution",async()=>{
    if(sending)return;sending=true;send.disabled=true;
    try{
     if(release.production)await transmitCitizenSubmission(prepared);
     else await transmitCitizenSubmission(prepared,{fetcher:async()=>new Response(JSON.stringify({accepted:true,receipt:prepared.receipt}),{status:202})});
     wrap.replaceChildren(node("h3",release.production?"Contribution enregistrée":"Recette terminée — aucun envoi réel"),node("p",release.production?"Votre enregistrement a été confirmé.":"L’accusé de réception est simulé dans cet aperçu."));proof(wrap,prepared);onReceipt?.(prepared.receipt,prepared.withdrawalCode);prepared=null;finish();
    }catch{sendStatus.textContent="Enregistrement non confirmé. Gardez votre référence et votre code, puis réessayez le même envoi. Ne créez pas une seconde contribution.";send.textContent="Réessayer le même envoi";send.disabled=false}finally{sending=false}
   });
   const cancel=button("Annuler avant l’envoi",()=>{if(sending||send.textContent!=="Envoyer ma contribution")return;prepared=null;wrap.replaceChildren(node("p","Envoi annulé avant transmission."));finish()});
   send.addEventListener("click",()=>{cancel.disabled=true});
   wrap.append(send,cancel,sendStatus);
  }catch{msg.textContent="Lisez la notice et cochez les deux cases pour préparer votre contribution.";prepare.disabled=false}finally{sending=false}
 });
 wrap.append(prepare);parent.append(wrap);
}
export function mountWithdrawal(parent,{config,release}){
 if(!parent)return;
 const form=node("form"),ref=node("input"),code=node("input"),label1=node("label","Référence de contribution"),label2=node("label","Code personnel de retrait"),msg=status();
 ref.required=true;ref.autocomplete="off";ref.maxLength=36;code.required=true;code.type="password";code.autocomplete="off";code.maxLength=64;
 label1.append(ref);label2.append(code);const send=node("button","Confirmer le retrait");send.type="submit";send.className="button button-outline";
 form.append(node("p","Le retrait efface les réponses du stockage actif. Les règles de sauvegarde et de conservation sont précisées dans la notice."),label1,label2,send,msg);
 form.addEventListener("submit",async e=>{e.preventDefault();if(!/^[a-f0-9-]{36}$/.test(ref.value.trim())||!/^[a-f0-9]{64}$/.test(code.value.trim())){msg.textContent="Vérifiez votre référence et votre code.";return}if(!window.confirm("Confirmer le retrait de cette contribution ?"))return;send.disabled=true;
  try{const receipt=ref.value.trim();if(release.production){const r=await fetch("/api/participation/retrait",{method:"POST",headers:{"Content-Type":"application/json","X-Diploval-Participation":"1"},credentials:"same-origin",cache:"no-store",body:JSON.stringify({dossierId:config.dossierId,version:config.questionnaireVersion,receipt,withdrawalCode:code.value.trim()})});const data=await r.json();if(r.status!==200||data.withdrawn!==true||data.receipt!==receipt)throw Error("Non confirmé")}
   form.reset();msg.textContent=release.production?"Retrait confirmé.":"Retrait fictif confirmé — aucun envoi réel.";
  }catch{msg.textContent="Retrait non confirmé. Vérifiez le code ou contactez consultations@diploval.fr."}finally{send.disabled=false}
 });parent.append(form);
 return (receipt,secret)=>{ref.value=receipt;code.value=secret};
}
