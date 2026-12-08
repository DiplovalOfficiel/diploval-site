import {evaluate} from "./consultation-essai-engine.mjs";
export function mountQuestionnaire(root, onRecap){
 const config=JSON.parse(root.querySelector("#mp-config").textContent);
 const paths=root.querySelector("#mp-paths"),stage=root.querySelector("#mp-stage");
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
  const reform=current().id==="proposals";
  const h=make("h3",q.theme||current().label,reform?"reform-heading":"");
  const parts=reform && q.theme?.match(/^(REF-\d+) · (.+)$/);
  if(parts)h.replaceChildren(make("span",parts[1],"reform-reference"),document.createTextNode(parts[2]));
  stage.append(make("p","Question "+(index+1)+" sur "+qs.length),h);focus(h);
  for(const [label, text] of [[q.introLabel, q.intro], ["Un exemple", q.example], ["Point de vigilance", q.caution]]){
   if(!text)continue;
   const paragraph=make("p");
   paragraph.append(make("strong",label),make("br"),document.createTextNode(text));
   stage.append(paragraph);
  }
  const fields=make("fieldset");fields.style.minWidth="0";fields.style.border="0";fields.style.padding="0";const legend=make("legend",q.label+(q.required?" (obligatoire)":" (facultatif)"));if(reform){
   legend.className="reform-question";
   legend.replaceChildren(document.createTextNode(q.label),make("small",q.required?"Obligatoire":"Facultatif"));
  }
  fields.append(legend);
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
 function recap(){
  const qs=visible(),r=evaluate(config,selected,answers);stage.replaceChildren();
  const h=make("h3","Vérifier mes réponses");stage.append(h);focus(h);
  const dl=make("dl");for(const q of qs){const a=r.answers[q.id];let value="Non renseigné";if(a!==undefined)value=q.type==="text"?a:(Array.isArray(a)?a:[a]).map(id=>q.options.find(o=>o.id===id)?.label).join(" · ");dl.append(make("dt",q.theme? q.theme+" — "+q.label:q.label),make("dd",value))}stage.append(dl);
  if(!r.valid)stage.append(make("p","Aucune contribution complète à ce stade. Vous pouvez revenir aux questions."));
  if(onRecap){
   stage.append(button("Modifier mes réponses",()=>{index=0;draw()}));
   if(r.valid)onRecap(stage,{config,pathId:selected,answers:r.answers,
    lock:section=>{for(const b of paths.querySelectorAll("button"))b.disabled=true;stage.replaceChildren(section)},
    finish:()=>{answers=Object.create(null);selected=null}});
   return;
  }
  const nav=make("div","","dp-actions");nav.append(button("Modifier mes réponses",()=>{index=0;draw()}),button("Terminer l’essai",()=>{answers=Object.create(null);selected=null;index=0;stage.replaceChildren(make("p","Essai terminé. Aucune réponse n’a été transmise ni enregistrée par Diploval. Pour participer réellement, revenez au dossier et utilisez le formulaire actuellement ouvert."));paths.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed","false"))}));stage.append(nav);
 }
 for(const p of config.paths){const b=button(p.label,()=>{if(selected&&selected!==p.id&&!window.confirm("Changer de parcours effacera les réponses de cet essai. Continuer ?"))return;if(selected!==p.id){selected=p.id;answers=Object.create(null);index=0}paths.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));draw()},"dp-entry");b.setAttribute("aria-pressed","false");paths.append(b)}
}

const demo=document.querySelector("#modular-preview");
if(demo)mountQuestionnaire(demo);
