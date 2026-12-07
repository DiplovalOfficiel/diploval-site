// Extension du tableau privé existant. Invisible sans capacité serveur.
export function createModularDashboard({api,root}){
 let generation=0,versions=[],records=[],page=1,selected=null,dirty=false;
 const el=id=>root.querySelector("#"+id),node=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=String(text);return n};
 const btn=(label,fn)=>{const b=node("button",label);b.type="button";b.addEventListener("click",fn);return b};
 const status=t=>el("modular-status").textContent=t;
 const scope=()=>{const v=versions[Number(el("modular-version").value)];return v?{dossier:v.dossierId,version:v.version}:null};
 function reset(){generation++;versions=[];records=[];selected=null;dirty=false;root.hidden=true;el("modular-recipe").hidden=true;el("modular-recipe").disabled=false;el("modular-version").replaceChildren();el("modular-list").replaceChildren();el("modular-detail").replaceChildren();el("modular-pagination").replaceChildren();el("modular-summary").replaceChildren();status("")}
 async function open(){
  reset();const epoch=generation;
  try{const result=await api("modular-versions");if(epoch!==generation||!result.enabled||!Array.isArray(result.versions)||!result.versions.length)return;
   versions=result.versions;const select=el("modular-version");select.append(node("option","Choisir une version structurée"));select.firstChild.value="";
   versions.forEach((v,i)=>{const option=node("option",v.label+" · "+v.version);option.value=String(i);select.append(option)});root.hidden=false;el("modular-recipe").hidden=result.recipeSubmit!==true;
  }catch{if(epoch===generation)reset()}
 }
 function selectedScope(){return el("modular-version").value===""?null:scope()}
 async function load(next=1){
  if(dirty){status("Enregistrez ou annulez la décision avant de changer de sélection.");return}
  const scope=selectedScope(),epoch=++generation;records=[];selected=null;el("modular-detail").replaceChildren();el("modular-list").replaceChildren();el("modular-pagination").replaceChildren();el("modular-summary").replaceChildren();
  if(!scope)return;
  status("Lecture privée des contributions structurées…");
  try{
   const r=await api("modular-list",{...scope,page:String(next)});if(epoch!==generation)return;
   records=r.records;page=next;
   for(const record of records){const b=btn(record.receivedAt+" · "+record.pathId+" · "+record.state,()=>detail(record.id));b.className="record";el("modular-list").append(b)}
   if(!records.length)el("modular-list").append(node("p","Aucune contribution dans cette page."));
   const nav=el("modular-pagination");if(page>1)nav.append(btn("Page précédente",()=>load(page-1)));if(r.hasMore)nav.append(btn("Page suivante",()=>load(page+1)));
   status("Page "+page+" · "+records.length+" contribution(s).");
  }catch(e){if(epoch===generation)status(e.message)}
 }
 async function detail(id){
  if(dirty){status("Enregistrez ou annulez la décision en cours.");return}
  const epoch=++generation,scope=selectedScope();if(!scope)return;
  selected=id;const target=el("modular-detail");target.replaceChildren(node("p","Lecture…"));
  try{
   const r=await api("modular-read",{...scope,receipt:id});if(epoch!==generation)return;
   target.replaceChildren(node("h3","Contribution structurée"),node("p","Référence : "+id),node("p","Parcours : "+(r.pathLabel||r.record.contribution.pathId)));
   const dl=node("dl");
   for(const entry of r.presentation||Object.entries(r.record.contribution.answers).map(([question,answer])=>({question,answer}))){dl.append(node("dt",entry.question),node("dd",Array.isArray(entry.answer)?entry.answer.join(" · "):entry.answer))}
   target.append(dl);
   const form=node("form"),label=node("label","État d’instruction"),select=node("select");
   for(const [v,t] of [["pending","À examiner"],["accepted","Recevable pour analyse"],["excluded","Exclue de l’analyse"]]){const o=node("option",t);o.value=v;o.selected=r.record.analysisState===v;select.append(o)}
   label.append(select);const reasonLabel=node("label","Motif de décision"),reason=node("textarea");reason.required=true;reason.minLength=4;reason.maxLength=1000;reasonLabel.append(reason);
   const save=node("button","Enregistrer la décision");save.type="submit";const cancel=btn("Annuler",()=>{dirty=false;detail(id)});
   form.append(label,reasonLabel,save,cancel);form.addEventListener("input",()=>{dirty=true});
   form.addEventListener("submit",async e=>{e.preventDefault();save.disabled=true;cancel.disabled=true;try{await api("modular-review",{method:"PUT",...scope,receipt:id,data:{expectedEtag:r.etag,state:select.value,reason:reason.value}});if(epoch!==generation)return;dirty=false;await load(page);status("Décision confirmée. Aucune publication automatique.")}catch(e){if(epoch===generation){status(e.message);save.disabled=false;cancel.disabled=false}}});
   if(r.canReview!==false)target.append(form);else target.append(node("p","Consultation seule — aucune décision autorisée."));
   const history=node("details");history.append(node("summary","Historique des décisions"));for(const h of r.record.history||[])history.append(node("p",h.at+" · "+h.from+" → "+h.to+" · "+h.reason));target.append(history);
  }catch(e){if(epoch===generation){target.replaceChildren();status(e.message)}}
 }
 el("modular-version").addEventListener("change",()=>{if(dirty){el("modular-version").value=el("modular-version").dataset.previous||"";status("Enregistrez ou annulez la décision.");return}el("modular-version").dataset.previous=el("modular-version").value;load()});
 el("modular-recipe").addEventListener("click",async()=>{
  if(dirty||el("modular-recipe").hidden)return;
  const scope=selectedScope(),epoch=generation,b=el("modular-recipe");if(!scope){status("Choisissez la version de recette.");return}
  b.disabled=true;
  try{const r=await api("modular-recipe-submit",{method:"POST",...scope,data:{}});if(epoch!==generation)return;if(r.accepted!==true||r.fictional!==true||typeof r.receipt!=="string")throw Error("Recette non confirmée.");await load(1);status("Contribution fictive enregistrée — référence : "+r.receipt);}
  catch(e){if(epoch===generation)status(e.message)}
  finally{b.disabled=false}
 });
 el("modular-refresh").addEventListener("click",()=>load(page));
 el("modular-analyze").addEventListener("click",async()=>{if(dirty)return;const scope=selectedScope(),epoch=generation;if(!scope)return;const ids=records.filter(r=>r.state==="accepted").map(r=>r.id);try{const result=await api("modular-analyze",{method:"POST",...scope,data:{ids}});if(epoch!==generation)return;const target=el("modular-summary");target.replaceChildren(node("h3","Analyse interne de la page"),node("p",result.total+" contribution(s) recevable(s). Sélection partielle, non représentative. Aucune publication autorisée."));for(const p of result.paths){if(!p.contributions)continue;target.append(node("h4",p.label));for(const q of p.questions){if(!q.answered)continue;target.append(node("p",q.label+" — "+q.answered+" réponse(s)"));const ul=node("ul");for(const o of q.options)ul.append(node("li",o.label+" : "+o.count));if(q.options.length)target.append(ul)}}}catch(e){if(epoch===generation)status(e.message)}});
 return {open,reset,isDirty:()=>dirty};
}
