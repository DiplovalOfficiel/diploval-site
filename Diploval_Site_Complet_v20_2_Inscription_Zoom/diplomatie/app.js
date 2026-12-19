"use strict";
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const escapeHTML=(v)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const extLink=(url,label,classes="text-link")=>url?'<a class="'+classes+'" href="'+escapeHTML(encodeURI(url))+'" target="_blank" rel="noopener">'+label+'</a>':"";
const normalize=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[–—-]/g," ");
const charterUrl=d=>LANG!=="fr"&&["en","es","pt"].includes(LANG)&& d.url==="https://diploval.fr/assets/documents/charte-fondamentaux-vivant-v0.2.pdf"?d.url.replace(".pdf","-"+LANG+".pdf"):"";
const localizedPdf=d=>d[LANG+"Url"]||charterUrl(d);
const pdfUrl=d=>localizedPdf(d)||(EN&&d.enUrl?d.enUrl:d.url);
const pdfLabels={fr:"Lire le PDF",en:"Read PDF (English)",es:"Leer PDF (español)",pt:"Ler PDF (português)"};
const pdfLabel=d=>localizedPdf(d)?pdfLabels[LANG]:tr("Lire le PDF",d.enUrl?"Read PDF (English)":"Read PDF (French)");
function docHTML(d){return '<article class="document"><div><div class="meta">'+escapeHTML(localLabel(d.kind))+' · '+escapeHTML(localDate(d.date))+(d.version?" · "+escapeHTML(localLabel(d.version)):"")+' · '+escapeHTML(localLabel(d.status))+'</div><h3>'+escapeHTML(tr(d.title,d.enTitle))+'</h3><details><summary>'+tr("Résumé","Summary")+'</summary><p>'+escapeHTML(tr(d.summary,d.enSummary))+'</p></details></div>'+extLink(pdfUrl(d),pdfLabel(d),"button secondary")+'</article>'}
function eventHTML(e){return '<article class="event"><div class="event-date">'+escapeHTML(localDate(e.date))+'</div><div class="event-content"><span class="tag">'+escapeHTML(localLabel(e.type))+'</span><h3>'+escapeHTML(tr(e.title,e.enTitle))+'</h3><details><summary>'+tr("Consulter le détail","View details")+'</summary><p>'+escapeHTML(tr(e.summary,e.enSummary))+'</p>'+extLink(localizedPdf(e)||e.url,localizedPdf(e)?pdfLabels[LANG]:tr("Source publique (PDF)","Public source (original PDF)"))+'</details></div></article>'}
const pageSize=5;
const monthsFr=["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"];
function dateOrder(value){
 if(/^\d{4}-\d{2}-\d{2}$/.test(value))return value;
 const parts=value.toLowerCase().split(" "), day=parts.length===3?parts[0]:"01", month=monthsFr.indexOf(parts.at(-2))+1;
 return parts.at(-1)+"-"+String(month).padStart(2,"0")+"-"+String(day).padStart(2,"0");
}
// The unfinished V01 is retained as a chronological milestone, not as a downloadable portal document.
const withdrawnArchiveUrl="https://diploval.fr/assets/uploads/diploval-accord-cadre-ukraine-russie-v01.pdf";
for(let i=documents.length-1;i>=0;i--)if(documents[i].url===withdrawnArchiveUrl)documents.splice(i,1);
for(const event of events)if(event.url===withdrawnArchiveUrl)delete event.url;
documents.sort((a,b)=>dateOrder(b.date).localeCompare(dateOrder(a.date)));
function scopeBar(group,area){
 const living=area==="vivant", scoped=area!=="all", view=group==="docs"?"publications":"actions";
 $("#"+view).dataset.scope=living?"living":scoped?"institutional":"all";
 $("#"+group+"-scope").hidden=!scoped;
 $("#"+group+"-scope-label").textContent=living?tr("Diplomatie du vivant","Diplomacy of the living world"):tr("Diplomatie institutionnelle","Institutional diplomacy");
 $("#"+group+"-scope-back").href=living?"#vivant":"#institutionnelle";
}
const matchesArea=(record,area)=>area==="all"||(area==="institutions"?(record.area==="institutionnelle"||record.area==="paix"):record.area===area);
let docPage=1, eventPage=1;
function pager(container,current,total,onPage,list){
  const max=Math.max(1,Math.ceil(total/pageSize));container.innerHTML="";
  if(max<=1)return;
  const btn=(label,target,disabled)=>{const b=document.createElement("button");b.type="button";b.textContent=label;b.disabled=disabled;b.onclick=()=>{onPage(target);list.scrollIntoView({block:"start",behavior:"smooth"});};return b};
  const page=document.createElement("span");page.textContent="Page "+current+tr(" sur "," of ")+max;page.setAttribute("aria-live","polite");
  container.append(btn(tr("Précédent","Previous"),current-1,current<=1),page,btn(tr("Suivant","Next"),current+1,current>=max));
}
function updateLanguageLink(){
 const [page,query=""]=(location.hash.slice(1)||"accueil").split("?");
 const params=new URLSearchParams(query);
 if(page==="publications"){params.set("filtre",$("#filter").value);params.set("kind",$("#kind").value);if($("#search").value)params.set("recherche",$("#search").value);else params.delete("recherche");}
 if(page==="actions"){params.set("domaine",$("#action-domain").value);params.set("type",$("#action-filter").value);}
 const queryString=params.toString();$$(".language-menu a[hreflang]").forEach(a=>{const lang=a.hreflang;const path=lang==="fr"?"/diplomatie/":"/diplomatie/"+lang+".html";a.href=path+"#"+page+(queryString?"?"+queryString:"");});
}
function renderDocs(){
 const search=normalize($("#search").value.trim()), filter=$("#filter").value, kind=$("#kind").value;
 const found=documents.filter(d=>matchesArea(d,filter)&&(kind==="all"||d.kind===kind)&&(!search||normalize(d.title+" "+d.summary+" "+d.enTitle+" "+d.enSummary+" "+tr(d.title,d.enTitle)+" "+tr(d.summary,d.enSummary)).includes(search)));
 scopeBar("docs",filter);
 docPage=Math.max(1,Math.min(docPage,Math.ceil(found.length/pageSize)||1));
 $("#count").textContent=found.length+" "+tr(found.length===1?"document":"documents",found.length===1?"document":"documents")+(found.length>pageSize?" · "+((docPage-1)*pageSize+1)+"–"+Math.min(docPage*pageSize,found.length):"");
 $("#publication-list").innerHTML=found.length?found.slice((docPage-1)*pageSize,docPage*pageSize).map(docHTML).join(""):'<div class="callout">'+tr("Aucun document ne correspond. Essayez un autre mot-clé ou modifiez les filtres.","No matching documents. Try another keyword or change the filters.")+'</div>';
 pager($("#docs-pager"),docPage,found.length,n=>{docPage=n;renderDocs()},$("#publication-list"));updateLanguageLink();
}
function renderEvents(){
 const t=$("#action-filter").value,domain=$("#action-domain").value,found=events.filter(e=>matchesArea(e,domain)&&(t==="all"||e.type===t));
 scopeBar("events",domain);
 const relevant=events.filter(e=>matchesArea(e,domain));
 $$("[data-register-count]").forEach(el=>{el.textContent=relevant.filter(e=>e.type===el.dataset.registerCount).length;});
 $$("[data-action-type]").forEach(el=>el.setAttribute("aria-pressed",String(el.dataset.actionType===t)));
 $("#action-count").textContent=found.length+" "+tr(found.length===1?"démarche":"démarches",found.length===1?"activity":"activities");
 eventPage=Math.max(1,Math.min(eventPage,Math.ceil(found.length/pageSize)||1));
 $("#actions-timeline").innerHTML=found.length?found.slice((eventPage-1)*pageSize,eventPage*pageSize).map(eventHTML).join(""):'<div class="callout">'+tr("Aucune action publique ne correspond à ces filtres.","No publicly documented activity matches these filters.")+'</div>';
 pager($("#events-pager"),eventPage,found.length,n=>{eventPage=n;renderEvents()},$("#actions-timeline"));updateLanguageLink();
}
function renderPeace(id,records,render,page=1){
 const list=$("#"+id), filtered=records.filter(r=>r.area==="paix");
 list.innerHTML=filtered.slice((page-1)*pageSize,page*pageSize).map(render).join("");
 pager($("#"+id+"-pager"),page,filtered.length,n=>renderPeace(id,records,render,n),list);
}
renderPeace("peace-documents",documents,docHTML);
renderPeace("peace-timeline",events,eventHTML);
const resetDocPage=()=>{docPage=1;renderDocs()};
$("#search").addEventListener("input",resetDocPage);$("#filter").addEventListener("change",resetDocPage);$("#kind").addEventListener("change",resetDocPage);
$("#reset-filters").addEventListener("click",()=>{$("#search").value="";$("#filter").value="all";$("#kind").value="all";resetDocPage()});
$$("[data-action-type]").forEach(el=>{el.addEventListener("click",()=>{$("#action-filter").value=$("#action-filter").value===el.dataset.actionType?"all":el.dataset.actionType;eventPage=1;renderEvents()});});
$("#action-filter").addEventListener("change",()=>{eventPage=1;renderEvents()});$("#action-domain").addEventListener("change",()=>{eventPage=1;renderEvents()});renderDocs();renderEvents();
const dossierTabs=$$(".dossier-tabs [role=tab]");
function showDossierTab(button,focus=false){
  dossierTabs.forEach(b=>{const active=b===button;b.setAttribute("aria-selected",String(active));b.tabIndex=active?0:-1;document.getElementById(b.getAttribute("aria-controls")).hidden=!active});
  if(focus)button.focus();
}
dossierTabs.forEach((b,i)=>{b.addEventListener("click",()=>showDossierTab(b));b.addEventListener("keydown",e=>{let selected;if(e.key==="ArrowLeft")selected=dossierTabs[(i+dossierTabs.length-1)%dossierTabs.length];if(e.key==="ArrowRight")selected=dossierTabs[(i+1)%dossierTabs.length];if(e.key==="Home")selected=dossierTabs[0];if(e.key==="End")selected=dossierTabs.at(-1);if(selected){e.preventDefault();showDossierTab(selected,true)}})});
showDossierTab(dossierTabs[0]);
const validRoutes=$$(".view").map(v=>v.id);
const navToggle=$(".menu-button");navToggle.onclick=()=>{const open=navToggle.getAttribute("aria-expanded")!=="true";navToggle.setAttribute("aria-expanded",open);$("#navigation").classList.toggle("open",open);};
function route(){
 const [raw,query=""]=(location.hash.slice(1)||"accueil").split("?");
 if(raw==="main"){document.getElementById("main").focus();return;}
 const page=validRoutes.includes(raw)?raw:"accueil";
 $$(".view").forEach(v=>{v.hidden=v.id!==page;});
 $$("nav a").forEach(a=>{const target=page==="paix"?"institutionnelle":page;if(a.hash==="#"+target)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");});
 navToggle.setAttribute("aria-expanded","false");$("#navigation").classList.remove("open");
 if(page==="publications"){const params=new URLSearchParams(query);$("#filter").value=["all","institutions","paix","institutionnelle","vivant"].includes(params.get("filtre"))?params.get("filtre"):"all";$("#kind").value=["Publication","Communiqué"].includes(params.get("kind"))?params.get("kind"):"all";$("#search").value=params.get("recherche")||"";docPage=1;renderDocs();}
 if(page==="actions"){const params=new URLSearchParams(query),domain=params.get("domaine");$("#action-domain").value=["institutions","vivant"].includes(domain)?domain:"all";$("#action-filter").value=["Publication","Transmission","Réception","Travaux","Coopération"].includes(params.get("type"))?params.get("type"):"all";eventPage=1;renderEvents();}
 if(page==="vivant"){const axis=new URLSearchParams(query).get("axe"),valid=["droit","dialogue","cooperation"].includes(axis);$("#living-dashboard").hidden=valid;["droit","dialogue","cooperation"].forEach(item=>{$("#topic-"+item).hidden=!valid||item!==axis;});}
 if(page==="paix"){showDossierTab(dossierTabs[0]);renderPeace("peace-documents",documents,docHTML);renderPeace("peace-timeline",events,eventHTML);}
 if(page==="rendez-vous"){const scope=new URLSearchParams(query).get("domaine");$("#rendez-vous").dataset.scope=scope==="vivant"?"living":scope==="institutions"?"institutional":"all"; const list=$("#appointment-form").querySelector("select[name=subject]");if(scope==="vivant")list.selectedIndex=2;else if(scope==="institutions")list.selectedIndex=0;if(scope){$("#draft-panel").hidden=true;$("#appointment-message").textContent="";}}
 const h=document.getElementById(page).querySelector("h1");const brandName=tr("Diploval – Espace diplomatique","Diploval – Diplomatic Space");document.title=page==="accueil"?(document.querySelector('meta[name="dv-home-title"]')?.content||brandName):h.textContent.trim()+" | "+brandName;updateLanguageLink();window.scrollTo({top:0,behavior:"instant"});
}
window.addEventListener("hashchange",route);
$$('a[href^="#"]').forEach(a=>a.addEventListener("click",()=>{if(a.hash===location.hash)route()}));
route();

$("#appointment-form").addEventListener("submit",e=>{
 e.preventDefault();const msg=$("#appointment-message");
 const data=new FormData(e.target), subject=tr("Demande de rendez-vous – ","Appointment request – ")+data.get("subject");
 const body=tr("Bonjour,\n\nJe souhaite solliciter un échange avec Diploval – Espace diplomatique.\n\nNom / organisation : ","Hello,\n\nI would like to request a discussion with Diploval – Diplomatic Space.\n\nName / organisation: ")+data.get("name")+tr("\nCourriel : ","\nEmail: ")+data.get("email")+tr("\nObjet : ","\nSubject: ")+data.get("subject")+tr("\nMode souhaité : ","\nPreferred format: ")+data.get("mode")+tr("\n\nMerci de me proposer une date et un horaire à convenir. Le rendez-vous devra être confirmé manuellement.\n\nBien cordialement,\n","\n\nPlease suggest a date and time to be agreed. The appointment will require manual confirmation.\n\nKind regards,\n")+data.get("name");
 $("#draft").value=subject+"\n\n"+body;$("#open-mail").href="mailto:contact@diploval.fr?subject="+encodeURIComponent(subject)+"&body="+encodeURIComponent(body);$("#draft-panel").hidden=false;msg.textContent=tr("Brouillon préparé localement. Aucun message envoyé.","Draft prepared locally. No message sent.");
});
$("#appointment-form").addEventListener("input",e=>{if(e.target.id!=="draft"){ $("#draft-panel").hidden=true;$("#appointment-message").textContent=""; }});
$("#copy-draft").addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("#draft").value);$("#appointment-message").textContent=tr("Brouillon copié. Aucun message envoyé.","Draft copied. No message sent.");}catch{ $("#draft").focus();$("#draft").select();$("#appointment-message").textContent=tr("Sélection du brouillon : utilisez la fonction de copie de votre appareil.","Draft selected: use your device’s copy function."); }});
