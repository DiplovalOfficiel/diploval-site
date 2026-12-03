'use strict';
const $=id=>document.getElementById(id);
let workspace=null,editing=null,busy=false;
const lines=s=>s.split('\n').map(x=>x.trim()).filter(Boolean);
const value=(form,name)=>form.elements.namedItem(name).value;
const message=s=>{$('message').textContent=s};
function clear(){workspace=null;editing=null;$('workspace').hidden=true;for(const id of ['draft','transition','proposal','decision'])$(id).reset();for(const id of ['events','proposals'])$(id).replaceChildren();$('revision').textContent='';$('transition').elements.event.replaceChildren();$('decision').elements.index.replaceChildren()}
async function api(action,payload){
 const response=await fetch('/.netlify/functions/staff-editorial',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload===undefined?{action}:{action,payload})});
 if(response.status===403){clear();throw Error('Accès refusé. Reconnectez-vous si nécessaire.')}
 if(response.status===409)throw Error('Une autre modification a eu lieu. Rechargez avant de réessayer.');
 if(!response.ok){let detail;try{detail=(await response.json()).error}catch{}throw Error(detail||'Opération non confirmée.')}
 const body=await response.json();if(body.ok!==true)throw Error('Réponse non confirmée.');return body.data;
}
async function run(fn){if(busy)return;busy=true;const controls=[...document.querySelectorAll('button')];controls.forEach(b=>b.disabled=true);try{await fn()}catch(e){message(e.message||'Opération non confirmée.')}finally{busy=false;controls.forEach(b=>b.disabled=false)}}
function reset(){editing=null;$('draft').reset()}
function option(select,id,label){const o=document.createElement('option');o.value=id;o.textContent=label;select.append(o)}
function show(){
 $('workspace').hidden=false;$('revision').textContent='Révision serveur : '+workspace.revision;
 const list=$('events'),select=$('transition').elements.event;list.replaceChildren();select.replaceChildren();
 for(const e of workspace.events){const li=document.createElement('li');li.textContent=e.title+' — '+e.event_date+' — '+e.status;const details=document.createElement('details'),summary=document.createElement('summary'),p=document.createElement('pre');summary.textContent='Résumé, sources et historique';p.textContent=[e.summary,...e.sources,e.contradiction||'',...(e.history||[]).map(h=>h.at+' · '+h.staffId+' · '+h.from+' → '+h.to+' · '+h.reason)].join('\n');details.append(summary,p);li.append(details);if(e.status==='draft'){const b=document.createElement('button');b.type='button';b.textContent='Modifier';b.onclick=()=>{if(busy)return;editing=e.id;const f=$('draft');for(const [k,v] of Object.entries({title:e.title,date:e.event_date,summary:e.summary,dossiers:e.dossier_ids.join(', '),scope:e.regional_scope||'',sources:e.sources.join('\n'),contradiction:e.contradiction||''}))f.elements.namedItem(k).value=v;f.scrollIntoView({block:'start'})};li.append(b)}list.append(li);option(select,e.id,e.title+' — '+e.status)}
 const ps=$('proposals'),ds=$('decision').elements.index;ps.replaceChildren();ds.replaceChildren();workspace.proposals.forEach((p,i)=>{const li=document.createElement('li');li.textContent=p.scope+' — niveau '+p.proposed+' — '+p.status+' — '+p.justification;ps.append(li);if(p.status==='pending_review')option(ds,String(i),p.scope+' — '+p.proposed)});
}
$('reload').onclick=()=>run(async()=>{workspace=await api('load');reset();show();message('Espace privé chargé.')});
$('logout').onclick=()=>run(async()=>{await api('logout');clear();message('Déconnexion confirmée.')});
$('new').onclick=reset;
$('draft').onsubmit=e=>{e.preventDefault();run(async()=>{if(!workspace)return;const f=e.currentTarget||$('draft');const next={id:editing||crypto.randomUUID(),title:value(f,'title'),event_date:value(f,'date'),summary:value(f,'summary'),dossier_ids:value(f,'dossiers').split(',').map(x=>x.trim()).filter(Boolean),regional_scope:value(f,'scope'),sources:lines(value(f,'sources')),contradiction:value(f,'contradiction'),status:'draft'};const events=editing?workspace.events.map(x=>x.id===editing?next:x):[...workspace.events,next];workspace=await api('save',{expectedRevision:workspace.revision,events,proposals:workspace.proposals});reset();show();message('Brouillon enregistré sur le serveur.')})};
$('transition').onsubmit=e=>{e.preventDefault();run(async()=>{if(!workspace)return;const f=$('transition');workspace=await api('transition',{expectedRevision:workspace.revision,id:value(f,'event'),to:value(f,'to'),reason:value(f,'reason')});reset();f.reset();show();message('Décision enregistrée.')})};
$('proposal').onsubmit=e=>{e.preventDefault();run(async()=>{if(!workspace)return;const f=$('proposal');const proposal={scope:value(f,'scope'),proposed:value(f,'level'),justification:value(f,'reason'),sources:lines(value(f,'sources'))};workspace=await api('save',{expectedRevision:workspace.revision,events:workspace.events,proposals:[...workspace.proposals,proposal]});f.reset();show();message('Proposition enregistrée.')})};
$('decision').onsubmit=e=>{e.preventDefault();run(async()=>{if(!workspace)return;const f=$('decision');if(value(f,'index')==='')throw Error('Sélectionnez une proposition.');workspace=await api('decideProposal',{expectedRevision:workspace.revision,index:Number(value(f,'index')),decision:value(f,'decision'),reason:value(f,'reason')});f.reset();show();message('Décision enregistrée.')})};
if(new URLSearchParams(location.search).get('connexion')==='refusee')message('Connexion refusée ou expirée.');else run(async()=>{workspace=await api('load');show();message('Espace privé chargé.')});
window.addEventListener('pagehide',clear);
