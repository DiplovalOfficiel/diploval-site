import fs from 'node:fs';
import path from 'node:path';
import {isPublic,publicationId} from './consultations.mjs';
const categories={initiative:'Initiative locale',elu:'Contribution d’un élu',proposition:'Proposition citoyenne',problematique:'Problématique territoriale'};
const projectStates={"study":"À l’étude","planned":"Programmé / annoncé","ongoing":"En cours","difficulty":"En difficulté","suspended":"Suspendu","abandoned":"Abandonné","refused":"Refusé","restarted":"Relancé","completed":"Réalisé","unknown":"État actuel non confirmé"};
const projectObstacles={"financial":"Financier","administrative":"Administratif","legal":"Juridique","technical":"Technique","human":"Humain et social","environmental":"Environnemental"};
const bounds={"11":[1.44645,48.12054,3.55851,49.24131],"24":[0.05297,46.34719,3.12857,48.94105],"27":[2.84519,46.15594,7.14346,48.39939],"28":[-1.94808,48.17989,1.80268,50.07203],"32":[1.38065,48.83944,4.2557,51.089],"44":[3.38336,47.42022,8.23334,50.16912],"52":[-2.62341,46.26651,0.91665,48.56799],"53":[-5.14026,47.2784,-1.01577,48.90064],"75":[-1.79235,42.77752,2.61157,47.17576],"76":[-0.32717,42.33305,4.84555,45.04669],"84":[2.06291,44.11538,7.18589,46.80401],"93":[4.23028,42.98181,7.71881,45.12685],"94":[8.53514,41.33363,9.55996,43.02766],"01":[-61.80958,15.8321,-61.00208,16.51429],"02":[-61.22927,14.38867,-60.80949,14.87878],"03":[-54.60155,2.11132,-51.61907,5.74816],"04":[55.21653,-21.38936,55.83668,-20.87174],"06":[45.01833,-13.00526,45.29999,-12.63659]};
const overseas=['01','02','03','04','06'];
const extra=['COM-BL','COM-MF','COM-PM','COM-PF','COM-WF','NC'];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=d=>d?d.split('-').reverse().join('/'):'date de publication non précisée';
const iso=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!Number.isNaN(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
function url(s){const u=new URL(s);if(u.protocol!=='https:')throw Error('Source non HTTPS : '+s);return esc(u.href);}
function point(e){
  if(!bounds[e.region_code]||e.lat==null||e.lon==null)return null;
  let x,y;
  const i=overseas.indexOf(e.region_code);
  if(i>=0){const [a,b,c,d]=bounds[e.region_code];const scale=Math.min(60/(c-a),30/(d-b));x=45+i*97+(e.lon-(a+c)/2)*scale;y=452-(e.lat-(b+d)/2)*scale;}
  else{x=30+(e.lon+5.4)*28.3;y=12+(51.3-e.lat)*41;}
  return [x,y];
}
function attrs(e){return ' data-region-code="'+esc(e.region_code)+'" data-category="'+esc(e.category)+'" data-publication-date="'+esc(e.publication_date)+'" data-project-state="'+esc(e.project?.state||'none')+'" data-project-obstacles="'+esc((e.project?.obstacles||[]).join(' '))+'"';}
function source(s){return '<li><a href="'+url(s.url)+'" target="_blank" rel="noopener noreferrer">'+esc(s.label)+'</a> · '+(s.date?fmt(s.date):'consulté le '+fmt(s.consulted_date))+'</li>';}
function projectSummary(e){
  const p=e.project;if(!p)return '';
  return '<p class="t-record-status">Projet : '+esc(projectStates[p.state])+' · état documenté au '+fmt(p.as_of)+(p.historical?' · Dossier historique':'')+'</p>';
}
function projectDetails(e){
  const p=e.project;if(!p)return '';
  const fields={need:'Besoin territorial',history:'Historique documenté',constraints:'Difficultés documentées',funding:'Financement documenté',impacts:'Conséquences documentées'};
  let out=p.obstacles?.length?'<h4>Nature des obstacles documentés</h4><p>'+p.obstacles.map(k=>esc(projectObstacles[k])).join(' · ')+'</p>':'';
  for(const [k,label] of Object.entries(fields))if(p[k])out+='<h4>'+label+'</h4><p data-dico-text>'+esc(p[k])+'</p>';
  if(p.alternatives)out+='<h4>Pistes à explorer — analyse de Diploval</h4><p data-dico-text>'+esc(p.alternatives)+'</p>';
  if(p.previous_id)out+='<p><a href="#fiche-'+esc(p.previous_id)+'">Consulter le dossier précédent</a></p>';
  return out;
}
function card(e){return '<article class="t-record" data-dico-host id="fiche-'+esc(e.id)+'" tabindex="-1"'+attrs(e)+'><div class="t-record-meta"><span class="t-dot"></span>'+esc(categories[e.category])+' · '+esc(e.origin)+' · '+fmt(e.publication_date)+'</div><p class="t-record-place">'+esc(e.commune)+' · '+esc(e.department)+(e.department===e.region?'':' · '+esc(e.region))+'</p><h3>'+esc(e.title)+'</h3><p class="t-record-status">'+esc(e.theme)+' — '+esc(e.status)+'</p>'+projectSummary(e)+'<p data-dico-text>'+esc(e.facts)+'</p><details><summary>Analyse, suivi et sources</summary>'+projectDetails(e)+'<h4>Lecture de Diploval</h4><p data-dico-text>'+esc(e.analysis)+'</p><h4>À suivre</h4><p data-dico-text>'+esc(e.followup)+'</p><h4>Sources publiques</h4><ul>'+e.sources.map(source).join('')+'</ul>'+(e.geo_url?'<p><a href="'+url(e.geo_url)+'" target="_blank" rel="noopener noreferrer">Repère géographique : commune</a></p>':'')+'<div class="t-record-share-line"><button type="button" class="t-record-share" data-share-record="'+esc(e.id)+'">Copier le lien de cette fiche</button><span class="t-record-share-status" role="status"></span></div></details></article>';}
function replaceBlock(h,name,value){const start='<!--territory-'+name+':start-->',end='<!--territory-'+name+':end-->';const a=h.indexOf(start),b=h.indexOf(end);if(a<0||b<a)throw Error('Bloc territorial manquant : '+name);return h.slice(0,a+start.length)+value+h.slice(b);}

const territorialScopes=new Set(['local','departemental','regional','territorial']);
const fold=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const months=['janvier','fevrier','mars','avril','mai','juin','juillet','aout','septembre','octobre','novembre','decembre'];
function publicationDateKey(p){
  const value=fold(p.date_label);
  const iso=value.match(/(\d{4})-(\d{2})-(\d{2})/);
  if(iso)return Number(iso[1])*10000+Number(iso[2])*100+Number(iso[3]);
  const year=value.match(/\b(20\d{2})\b/);
  if(!year)return 0;
  const month=months.findIndex(m=>new RegExp('\\b'+m+'\\b').test(value));
  const day=value.match(/\b(\d{1,2})(?:er)?\s+([a-z]+)\s+20\d{2}\b/);
  return Number(year[1])*10000+(month+1)*100+(day?Number(day[1]):0);
}
export function territorialPublications(publications){
  return publications.filter(p=>isPublic(p)&&p.visible===true&&p.status==='Publié'&&
    (p.scope_filter==='territorial'||territorialScopes.has(fold(p.scope))||p.territory_relevant===true))
    .sort((a,b)=>publicationDateKey(b)-publicationDateKey(a));
}
function resourceCard(p){
  const id=publicationId(p);
  return '<a href="/publications/'+esc(encodeURIComponent(id))+'/"><strong>'+esc(p.title)+'</strong><span class="t-resource-meta">'+esc([p.scope,p.date_label].filter(Boolean).join(' · '))+'</span><span>'+esc(p.short_summary||p.summary||'')+'</span><span class="t-resource-action">Consulter la publication →</span></a>';
}
function resourcesMarkup(publications){
  const list=territorialPublications(publications);
  if(!list.length)return '<p class="t-note">Aucune publication territoriale n’est actuellement disponible.</p>';
  const grid=items=>'<div class="t-resource-grid">'+items.map(resourceCard).join('')+'</div>';
  if(list.length<=6)return grid(list);
  return grid(list.slice(0,6))+'<details class="t-resource-more"><summary>Consulter les '+(list.length-6)+' autres publications</summary>'+grid(list.slice(6))+'</details>';
}

const vigilanceKinds={
  eau:{label:'Pollution de l’eau',path:'M12 2C9 7 5 10 5 15a7 7 0 0 0 14 0c0-5-4-8-7-13Z M8 15c0 2 1 4 3 4'},
  air:{label:'Pollution de l’air',path:'M3 8h13a3 3 0 1 0-3-3 M2 12h18a2 2 0 1 1-2 2 M5 16h8a3 3 0 1 1-3 3'},
  autre:{label:'Autres pollutions',path:'M12 3 2 20h20L12 3Z M12 9v5 M12 17h0'},
  incendie:{label:'Incendies',path:'M12 2c1 6-5 7-5 12 0 4 2 7 5 7s6-3 6-7c0-3-2-5-4-6 0 3-2 3-2 3C14 6 12 2 12 2Z'},
  catastrophe:{label:'Catastrophes naturelles',path:'M2 7c2 0 3 3 5 3s3-3 5-3 3 3 5 3 3-3 5-3 M2 12c2 0 3 3 5 3s3-3 5-3 3 3 5 3 3-3 5-3 M2 17c2 0 3 3 5 3s3-3 5-3 3 3 5 3 3-3 5-3'},
  solidarite:{label:'Appels à la solidarité',path:'M12 20 4 12C-1 7 6 1 12 7c6-6 13 0 8 5l-8 8Z M8 12h8 M12 8v8'}
};
const instant=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().replace('.000Z','Z')===s;
const stamp=s=>new Intl.DateTimeFormat('fr-FR',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Paris'}).format(new Date(s));
function vigilanceAttributes(e){return ' data-alert-id="'+esc(e.id)+'" data-alert-kind="'+esc(e.kind)+'" data-region-code="'+esc(e.region_code)+'" data-alert-status="'+esc(e.status)+'" data-valid-until="'+esc(e.valid_until||'')+'" data-ends-at="'+esc(e.ends_at||'')+'"';}
function vigilanceIcon(kind){return '<svg class="t-vigilance-icon" data-alert-kind="'+esc(kind)+'" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="'+vigilanceKinds[kind].path+'" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';}
function vigilanceCard(e){
 const date=e.source_date?fmt(e.source_date):'date de source non précisée';
 return '<article class="t-vigilance-card" data-dico-host id="vigilance-'+esc(e.id)+'" tabindex="-1"'+vigilanceAttributes(e)+'><div class="t-vigilance-card-head">'+vigilanceIcon(e.kind)+'<span>'+esc(vigilanceKinds[e.kind].label)+' · '+esc(e.area)+'</span></div><h5>'+esc(e.title)+'</h5><p class="t-vigilance-state">Dernière vérification : '+stamp(e.last_verified_at)+' (Paris)</p><p>'+esc(e.description)+'</p><details><summary>Dates, contexte et sources</summary><p>Source : '+date+' · Première publication Diploval : '+fmt(e.first_published)+'.'+(e.ends_at?' Échéance annoncée : '+stamp(e.ends_at)+' (Paris).':'')+'</p>'+(e.status_note?'<p>'+esc(e.status_note)+'</p>':'')+(e.help?'<p class="t-vigilance-help"><strong>Comment aider :</strong> '+esc(e.help.text)+' <a href="'+url(e.help.url)+'" target="_blank" rel="noopener noreferrer">Consulter l’organisateur</a>.</p>':'')+'<ul>'+e.sources.map(source).join('')+'</ul>'+(e.geo_url?'<p><a href="'+url(e.geo_url)+'" target="_blank" rel="noopener noreferrer">Repère géographique : commune</a></p>':'')+'</details></article>';
}
function syncVigilance(root,h){
 const data=JSON.parse(fs.readFileSync(path.join(root,'content/territoires-vigilance.json'),'utf8'));
 if(data.version!==1||!Array.isArray(data.entries))throw Error('Registre de vigilance invalide');
 const ids=new Set();
 for(const e of data.entries){
  const validRegion=Object.hasOwn(bounds,e.region_code)||extra.includes(e.region_code)||e.region_code==='28';
  if(!/^[a-z0-9-]+$/.test(e.id)||ids.has(e.id)||!Object.hasOwn(vigilanceKinds,e.kind)||!validRegion||!['active','closed','unverified'].includes(e.status)||!iso(e.first_published)||!instant(e.last_verified_at)||e.source_date&&!iso(e.source_date))throw Error('Notice vigilance invalide : '+e.id);ids.add(e.id);
  for(const k of ['area','title','description'])if(typeof e[k]!=='string'||!e[k].trim())throw Error('Champ vigilance absent : '+e.id+' '+k);
  if(!Array.isArray(e.sources)||!e.sources.length)throw Error('Source vigilance absente : '+e.id);
  for(const s of e.sources){url(s.url);if(!s.label||!(s.date?iso(s.date):iso(s.consulted_date)))throw Error('Source vigilance invalide : '+e.id);}
  if(e.status==='active'&&(!instant(e.valid_until)||Date.parse(e.valid_until)<=Date.parse(e.last_verified_at)||Date.parse(e.valid_until)-Date.parse(e.last_verified_at)>48*3600000))throw Error('Validité vigilance >48h ou invalide : '+e.id);
  if(e.status!=='active'&&(!e.status_note||typeof e.status_note!=='string'))throw Error('Motif de clôture ou incertitude absent : '+e.id);
  if(e.ends_at&&!instant(e.ends_at))throw Error('Échéance vigilance invalide : '+e.id);
  if(e.help){if(e.kind!=='solidarite'||typeof e.help.text!=='string'||!e.help.text.trim()||!e.sources.some(s=>s.url===e.help.url))throw Error('Appel non sourcé : '+e.id);url(e.help.url);}
  if(e.geo_url)url(e.geo_url);
  if(e.lat!=null||e.lon!=null){if(!Number.isFinite(e.lat)||!Number.isFinite(e.lon)||!e.geo_url||Math.abs(e.lat)>90||Math.abs(e.lon)>180)throw Error('Coordonnées vigilance invalides : '+e.id);const b=bounds[e.region_code];if(b&&(e.lon<b[0]-.05||e.lon>b[2]+.05||e.lat<b[1]-.05||e.lat>b[3]+.05))throw Error('Coordonnées vigilance hors région : '+e.id);}
 }
 const entries=[...data.entries].sort((a,b)=>b.last_verified_at.localeCompare(a.last_verified_at));
 const markers=entries.filter(e=>e.status==='active').map(e=>{const p=point(e);if(!p)return '';const [x,y]=p;const label=esc(e.area+' — '+vigilanceKinds[e.kind].label+' — '+e.title);return '<g class="t-map-marker t-vigilance-marker" hidden'+vigilanceAttributes(e)+' role="button" tabindex="0" aria-label="'+label+'" transform="translate('+x.toFixed(1)+' '+y.toFixed(1)+')"><title>'+label+'</title><circle class="t-marker-hit" r="15"/><circle class="t-vigilance-marker-disc" r="11"/><g transform="translate(-8 -8) scale(.6667)" class="t-vigilance-marker-symbol"><path d="'+vigilanceKinds[e.kind].path+'" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g></g>';}).join('');
 h=replaceBlock(h,'vigilance-markers',markers);
 h=replaceBlock(h,'vigilance-records',entries.map(vigilanceCard).join('\n'));
 h=replaceBlock(h,'vigilance-legend',Object.entries(vigilanceKinds).map(([k,v])=>'<li>'+vigilanceIcon(k)+esc(v.label)+'</li>').join(''));
 console.log('Vigilance territoriale : '+entries.length+' notices sourcées.');
 return h;
}

function syncTerritoryFooter(root,h){
  const templates=path.join(root,'scripts/templates');
  const footer=fs.readFileSync(path.join(templates,'site-footer.template'),'utf8');
  const nav=footer.match(/<nav\b[^>]*>\s*([\s\S]*?)<\/nav>/i);
  if(!nav)throw Error('Navigation Diploval de pied de page introuvable');
  const navContent=nav[1].replace(/<a\b[^>]*href=["']\/territoires\/["'][^>]*>[\s\S]*?<\/a>/i,'');
  h=replaceBlock(h,'footer-nav','<nav aria-label="Navigation générale de Diploval">'+navContent+'</nav>');
  const home=fs.readFileSync(path.join(root,'index.html'),'utf8');
  const social=[...home.matchAll(/<a\b[^>]*class="[^"]*\bsocial-card\b[^"]*"[^>]*>[\s\S]*?<\/a>/gi)].map(m=>{
    const a=m[0],href=a.match(/\bhref="([^"]+)"/i)?.[1],label=a.match(/<small>([^<]+)<\/small>/i)?.[1];
    if(!href||!label)return '';
    try{return '<a href="'+url(href)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>';}catch{return '';}
  }).filter(Boolean);
  h=replaceBlock(h,'social',social.length?social.join(''):'<a href="/#reseaux">Tous les réseaux Diploval</a>');
  const dialogs=fs.readFileSync(path.join(templates,'site-dialogs.template'),'utf8').trim();
  if(!['legal-dialog','privacy-dialog','publication-dialog'].every(id=>dialogs.includes('id="'+id+'"')))throw Error('Mentions communes Diploval manquantes');
  h=replaceBlock(h,'dialogs',dialogs);
  return h;
}
export function generateTerritoires(root){
  const data=JSON.parse(fs.readFileSync(path.join(root,'content/territoires.json'),'utf8'));
  if(data.version!==1||!Array.isArray(data.entries))throw Error('Registre territorial invalide');
  const ids=new Set();
  for(const e of data.entries){
    if(!/^[a-z0-9-]+$/.test(e.id)||ids.has(e.id)||!iso(e.publication_date)||!Object.hasOwn(categories,e.category)||(!Object.hasOwn(bounds,e.region_code)&&!extra.includes(e.region_code)))throw Error('Fiche territoriale invalide : '+e.id);
    ids.add(e.id);
    for(const k of ['commune','department','region','origin','theme','title','status','facts','analysis','followup'])if(typeof e[k]!=='string'||!e[k].trim())throw Error('Champ absent : '+e.id+' '+k);
    if(!Array.isArray(e.sources)||!e.sources.length)throw Error('Source absente : '+e.id);
    for(const s of e.sources){url(s.url);if(!s.label||!(s.date?iso(s.date):iso(s.consulted_date)))throw Error('Source invalide : '+e.id);}
    if(e.geo_url)url(e.geo_url);
    if(e.lat!=null||e.lon!=null){if(!Number.isFinite(e.lat)||!Number.isFinite(e.lon)||Math.abs(e.lat)>90||Math.abs(e.lon)>180||!e.geo_url)throw Error('Coordonnées invalides : '+e.id);const b=bounds[e.region_code];if(b&&(e.lon<b[0]-.05||e.lon>b[2]+.05||e.lat<b[1]-.05||e.lat>b[3]+.05))throw Error('Coordonnées hors région : '+e.id);}
  }
  for(const e of data.entries){
    const p=e.project;if(p===undefined)continue;
    if(!p||typeof p!=='object'||Array.isArray(p)||!Object.hasOwn(projectStates,p.state)||!iso(p.as_of)||p.as_of>e.publication_date)throw Error('État de projet invalide : '+e.id);
    if(p.historical!==undefined&&typeof p.historical!=='boolean')throw Error('Mention historique invalide : '+e.id);
    if(p.obstacles!==undefined&&(!Array.isArray(p.obstacles)||new Set(p.obstacles).size!==p.obstacles.length||p.obstacles.some(k=>!Object.hasOwn(projectObstacles,k))))throw Error('Obstacles invalides : '+e.id);
    for(const k of ['need','history','constraints','funding','impacts','alternatives'])if(p[k]!==undefined&&(typeof p[k]!=='string'||!p[k].trim()))throw Error('Champ projet invalide : '+e.id+' '+k);
    if(p.obstacles?.length&&!p.constraints)throw Error('Obstacles sans explication documentée : '+e.id);
    if(p.previous_id!==undefined&&!data.entries.some(previous=>previous.id===p.previous_id&&previous.publication_date<e.publication_date))throw Error('Dossier précédent absent ou non antérieur : '+e.id);
  }
  const entries=[...data.entries].sort((a,b)=>b.publication_date.localeCompare(a.publication_date)||a.commune.localeCompare(b.commune,'fr'));
  const dates=[...new Set(entries.map(e=>e.publication_date))];
  const markers=entries.map(e=>{const p=point(e);if(!p)return '';const [x,y]=p;
    const label=esc(e.commune+' — '+categories[e.category]+' — '+e.title);
    return '<g class="t-map-marker" data-entry="'+esc(e.id)+'"'+attrs(e)+' role="button" tabindex="0" aria-label="'+label+'" transform="translate('+x.toFixed(1)+' '+y.toFixed(1)+')"><title>'+label+'</title><circle class="t-marker-hit" r="13"/><circle class="t-marker-dot" r="5.5"/></g>';}).join('');
  const file=path.join(root,'territoires/index.html');let h=fs.readFileSync(file,'utf8');
  h=replaceBlock(h,'markers',markers);
  h=replaceBlock(h,'records',entries.map(card).join('\n'));
  h=replaceBlock(h,'editions',dates.map(d=>'<option value="'+d+'">'+fmt(d)+'</option>').join(''));
  h=replaceBlock(h,'date',dates.length?'Dernière édition : '+fmt(dates[0])+' · '+entries.length+' fiche'+(entries.length===1?'':'s')+' au registre':'Aucune édition publiée.');
  const publicationData=JSON.parse(fs.readFileSync(path.join(root,'content/publications.json'),'utf8'));
  if(!Array.isArray(publicationData.publications))throw Error('Bibliothèque de publications invalide');
  h=replaceBlock(h,'publications',resourcesMarkup(publicationData.publications));
  h=syncVigilance(root,h);
  h=syncTerritoryFooter(root,h);
  fs.writeFileSync(file,h);
  console.log('Publications utiles aux territoires : '+territorialPublications(publicationData.publications).length);
  console.log('Registre territorial : '+entries.length+' fiches, '+dates.length+' éditions.');
}
