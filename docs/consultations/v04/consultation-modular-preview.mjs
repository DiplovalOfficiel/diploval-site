import {evaluate} from "./consultation-engine-preview.mjs";
const root=document.querySelector("#modular-preview");
if(root){
 const config=JSON.parse(root.querySelector("#mp-config").textContent);
 const paths=root.querySelector("#mp-paths"),stage=root.querySelector("#mp-stage");
 const releaseNode=root.querySelector("#mp-release"),release=releaseNode?JSON.parse(releaseNode.textContent):null;
 let locked=false;
 let selected=null,index=0,answers=Object.create(null);
 const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e};
 const button=(label,action,cls="button button-outline")=>{const b=make("button",label,cls);b.type="button";b.addEventListener("click",action);return b};
 const focus=e=>{e.tabIndex=-1;e.focus({preventScroll:true})};
 const current=()=>config.paths.find(p=>p.id===selected);
 const questions=()=>current().modules.flatMap(m=>m.questions);
 const visible=()=>{const r=evaluate(config,selected,answers);for(const k of Object.keys(answers))if(!r.visible.includes(k))delete answers[k];return questions().filter(q=>r.visible.includes(q.id))};
 function draw(){
  stage.replaceChildren();
  const qs=visible();index=Math.max(0,Math.min(index,qs.length-1));const q=qs[index];
  const h=make("h3",q.theme||current().label);stage.append(make("p","Question "+(index+1)+" sur "+qs.length),h);focus(h);
  const fields=make("fieldset");fields.style.minWidth="0";fields.style.border="0";fields.style.padding="0";const legend=make("legend",q.label+(q.required?" (obligatoire)":" (facultatif)"));fields.append(legend);
  if(q.help)fields.append(make("p",q.help,"dp-help"));
  const old=answers[q.id];
  if(q.type==="text"){
   const input=make("textarea");input.setAttribute("aria-label",q.label);input.maxLength=q.maxLength;input.value=old||"";input.rows=4;
   input.style.width="100%";input.addEventListener("input",()=>{answers[q.id]=input.value});fields.append(input);
  }else{
   for(const option of q.options){const label=make("label");label.style.display="block";label.style.padding=".65rem 0";const input=make("input");input.type=q.type==="single"?"radio":"checkbox";input.name=q.id;input.value=option.id;input.checked=q.type==="single"?old===option.id:(old||[]).includes(option.id);input.addEventListener("change",()=>{if(q.type==="single")answers[q.id]=option.id;else{const set=new Set(answers[q.id]||[]);if(input.checked)set.add(option.id);else set.delete(option.id);answers[q.id]=[...set]} });label.append(input,document.createTextNode(" "+option.label));fields.append(label)}
   fields.append(button("Effacer ma réponse",()=>{delete answers[q.id];draw()}));
  }
  stage.append(fields);const status=make("p");status.setAttribute("role","status");stage.append(status);
  const nav=make("div","","dp-actions");
  if(index>0)nav.append(button("Retour",()=>{index--;draw()}));
  nav.append(button("Continuer",()=>{const r=evaluate(config,selected,answers);if(r.errors.some(e=>e.question===q.id)){status.textContent="Vérifiez votre réponse avant de continuer.";return}const v=visible();if(index+1<v.length){index++;draw()}else recap()},"button button-copper"));stage.append(nav);
 }
 async function recap(){
  const qs=visible(),r=evaluate(config,selected,answers);stage.replaceChildren();
  const h=make("h3","Vérifier mes réponses");stage.append(h);focus(h);
  const dl=make("dl");for(const q of qs){const a=r.answers[q.id];let value="Non renseigné";if(a!==undefined)value=q.type==="text"?a:(Array.isArray(a)?a:[a]).map(id=>q.options.find(o=>o.id===id)?.label).join(" · ");dl.append(make("dt",q.theme? q.theme+" — "+q.label:q.label),make("dd",value))}stage.append(dl);
  if(!r.valid)stage.append(make("p","Aucune contribution complète à ce stade. Vous pouvez revenir aux questions."));
  const nav=make("div","","dp-actions");nav.append(button("Modifier mes réponses",()=>{index=0;draw()}));if(release){stage.append(nav);if(r.valid){const controls=await import("./consultation-citizen-controls.mjs");if(!stage.contains(nav))return;controls.mountSubmission(stage,{config,release,pathId:selected,answers:r.answers,lock:wrap=>{locked=true;stage.replaceChildren(wrap);paths.querySelectorAll("button").forEach(b=>b.disabled=true)},finish:()=>{locked=false;answers=Object.create(null);selected=null;index=0;paths.querySelectorAll("button").forEach(b=>{b.disabled=false;b.setAttribute("aria-pressed","false")})}})}return;}nav.append(button("Terminer l’essai",()=>{answers=Object.create(null);selected=null;index=0;stage.replaceChildren(make("p","Essai terminé. Aucune réponse n’a été transmise."));paths.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed","false"))}));stage.append(nav);
 }
 if(!release?.withdrawOnly)for(const p of config.paths){const b=button(p.label,()=>{if(locked)return;if(selected&&selected!==p.id&&!window.confirm("Changer de parcours effacera les réponses de cet essai. Continuer ?"))return;if(selected!==p.id){selected=p.id;answers=Object.create(null);index=0}paths.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));draw()},"dp-entry");b.setAttribute("aria-pressed","false");paths.append(b)}
 if(release)import("./consultation-citizen-controls.mjs").then(m=>m.mountWithdrawal(root.querySelector("#mp-withdraw-stage"),{config,release}));
}
