import {applySpaceSEO} from './apply-space-seo.mjs';
import {generateTerritorialProjects} from './generate-territorial-projects.mjs';
import {generateDiplomaticRegister} from './generate-diplomatic-register.mjs';
import {generateEnglish} from './generate-english.mjs';
import {generateTerritoires} from './generate-territoires.mjs';
import {generateWorldWatch} from './generate-world-watch.mjs';
import {generateArticles} from './articles.mjs';
import articleFormat from '../article-format.js';
import {generateDico} from './generate-dico.mjs';
import {prepareConsultations,isPublic,publicationId} from './consultations.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename=fileURLToPath(import.meta.url);
const __dirname=path.dirname(__filename);
const root=path.resolve(__dirname,'..');
const SITE='https://diploval.fr';
const RELEASE='2026-10-16';
const readJson=(p,fallback)=>{try{return JSON.parse(fs.readFileSync(path.join(root,p),'utf8'))}catch{return fallback}};
const esc=(v='')=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const slugify=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,100);
const cleanText=v=>String(v||'').replace(/\s+/g,' ').trim();
const description=(custom,fallback)=>{const s=cleanText(custom||fallback);return s.length<=158?s:s.slice(0,155).replace(/\s+\S*$/,'')+'…'};
const abs=v=>!v?`${SITE}/assets/diploval-partage.jpg`:v.startsWith('http')?v:`${SITE}/${v.replace(/^\//,'')}`;
const paras=v=>String(v||'').split(/\n\s*\n/).filter(Boolean).map(p=>`<p>${esc(p).replace(/\n/g,'<br>')}</p>`).join('');
const ensureDir=p=>fs.mkdirSync(p,{recursive:true});
const write=(rel,html)=>{const p=path.join(root,rel);ensureDir(path.dirname(p));fs.writeFileSync(p,html)};
const safeDate=(d)=>{
  const raw=String(d??'').trim();
  const fr=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(raw);
  const iso=fr?`${fr[3]}-${fr[2]}-${fr[1]}`:raw.slice(0,10);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(iso))return '';
  const parsed=new Date(`${iso}T12:00:00Z`);
  return Number.isNaN(parsed.getTime())||parsed.toISOString().slice(0,10)!==iso?'':iso;
};
const frExactDate=v=>{const s=String(v||'').toLowerCase();const m=s.match(/(?:publication\s*:\s*)?(\d{1,2})\s+(janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)\s+(\d{4})/);if(!m)return'';const mm={janvier:'01','février':'02',mars:'03',avril:'04',mai:'05',juin:'06',juillet:'07','août':'08',septembre:'09',octobre:'10',novembre:'11','décembre':'12'};return `${m[3]}-${mm[m[2]]}-${String(m[1]).padStart(2,'0')}`};
const breadcrumb=items=>({'@type':'BreadcrumbList','itemListElement':items.map(([name,item],i)=>({'@type':'ListItem','position':i+1,name,item}))});
const org={'@type':'Organization','@id':`${SITE}/#organization`,'name':'Diploval','url':`${SITE}/`,'logo':{'@type':'ImageObject','url':`${SITE}/assets/diploval-logo-institutionnel-bleu-or.webp`},'image':`${SITE}/assets/diploval-partage.jpg`,'email':'contact@diploval.fr','sameAs':['https://www.facebook.com/share/1JWdnWXggv/','https://bsky.app/profile/diploval.bsky.social','https://epsilon.social/@diploval'],'founder':{'@type':'Person','name':'Souix Nathorod','alternateName':'Franck Saubin'}};
const website={'@type':'WebSite','@id':`${SITE}/#website`,'url':`${SITE}/`,'name':'Diploval','inLanguage':'fr-FR','publisher':{'@id':`${SITE}/#organization`}};

function head({title,desc,url,image,type='website',author='Diploval',jsonld,articleDate=''}){return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#0a2745"><title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1"><meta name="author" content="${esc(author)}"><link rel="canonical" href="${esc(url)}"><link rel="alternate" hreflang="fr-FR" href="${esc(url)}"><link rel="alternate" hreflang="x-default" href="${esc(url)}"><link rel="icon" href="/assets/favicon.png" type="image/png"><meta property="og:locale" content="fr_FR"><meta property="og:site_name" content="Diploval"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="${esc(type)}"><meta property="og:url" content="${esc(url)}"><meta property="og:image" content="${esc(image)}"><meta property="og:image:alt" content="${esc(title)}">${articleDate?`<meta property="article:published_time" content="${articleDate}">`:''}<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${esc(image)}"><link rel="stylesheet" href="/styles.css?v=39"><link rel="stylesheet" href="/dico.css?v=2"><script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g,'\\u003c')}</script></head><body class="seo-detail-page">`}
function header(){return `<a class="skip-link" href="#main">Aller au contenu</a><header class="site-header"><div class="header-inner"><a class="brand" href="/" aria-label="Diploval, retour à l’accueil"><img src="/assets/diploval-logo-institutionnel-bleu-or.webp" alt="Diploval" width="280" height="140"></a><div class="header-actions"><a class="header-contact" href="/#contact">Nous contacter</a><button aria-controls="main-nav" aria-expanded="false" aria-label="Ouvrir le menu" class="menu-toggle" type="button"><span></span><span></span><span></span></button></div><nav aria-label="Navigation principale" class="main-nav" id="main-nav"><a href="/#travaux">Dossiers</a><a href="/points-information">Points d’info</a><a href="/territoires/">Territoires</a><a href="/diplomatie/">Diplomatie</a><a href="/propositions-contributions">Participer</a><a href="/#services">Missions</a><a href="/#apropos">À propos</a><a href="/#contact">Contact</a></nav></div></header>`}
function footer(){return `<footer class="footer"><div><a class="footer-brand" href="/"><img alt="Diploval" src="/assets/diploval-logo-institutionnel-bleu-or.webp" width="280" height="140" loading="lazy" decoding="async"></a><p>Relier ce que nos décisions séparent.</p></div><nav aria-label="Navigation de pied de page"><a href="/#travaux">Travaux</a><a href="/communiques">Communiqués</a><a href="/points-information">Points d’information</a><a href="/#contact">Contact</a></nav><div><span>© 2026 Diploval</span><span>Au vivant qui nous unit.</span></div></footer><script src="/site.js?v=38"></script><script src="/pdf-viewer.js?v=3"></script><script src="/share-page.js?v=3"></script><script src="/dico-links.js?v=1" defer></script></body></html>`}
function shareBlock(title,url){return `<section class="dv-share-slot" data-dv-share data-share-title="${esc(title)}" data-share-url="${esc(url)}" aria-label="Partager cette page"></section>`}
function layout({back,eyebrow,title,lead,meta=[],body,side='',after=''}){return `${header()}<main id="main"><section class="seo-detail-hero"><div class="seo-detail-wrap"><a class="seo-detail-back" href="${back[1]}">← ${esc(back[0])}</a><p class="eyebrow">${esc(eyebrow)}</p><h1>${esc(title)}</h1><p class="seo-detail-lead">${esc(lead)}</p><div class="seo-detail-meta">${meta.filter(Boolean).map(x=>`<span>${esc(x)}</span>`).join('')}</div></div></section><section class="seo-detail-main"><div class="seo-detail-wrap"><div class="seo-detail-grid"><article class="seo-detail-body">${body}</article><aside class="seo-detail-side">${side}</aside></div>${after?`<div class="seo-detail-after">${after}</div>`:''}</div></section></main>${footer()}`}
function coverCard(c,title){return c?`<img class="seo-detail-cover" src="/${c.replace(/^\//,'')}" alt="Image de présentation : ${esc(title)}" loading="eager" decoding="async">`:''}
function actionCard(content){return `<div class="seo-detail-card"><div class="seo-detail-actions">${content}</div></div>`}
function pdfReader(pdf,title='Lire le document'){if(!pdf)return'';const src=`/${String(pdf).replace(/^\//,'')}`;return `<section class="seo-pdf-reader" id="lecteur-pdf" data-pdf-viewer data-pdf-src="${esc(src)}"><header class="seo-pdf-reader-head"><div><p class="eyebrow">Lecture en ligne</p><h2>${esc(title)}</h2></div><div class="seo-pdf-actions"><a class="button button-outline" href="${esc(src)}" target="_blank" rel="noopener">Ouvrir le PDF</a><a class="button button-document" href="${esc(src)}" download>Télécharger le PDF</a></div></header><div class="seo-pdf-frame-wrap"><div class="seo-pdf-status" data-pdf-status><span class="seo-pdf-spinner" aria-hidden="true"></span><span>Chargement du document…</span></div><iframe data-pdf-frame title="${esc(title)}" loading="lazy"></iframe></div></section>`}

const sitemap=[];const addMap=(url,lastmod='')=>sitemap.push({url,lastmod});
addMap(`${SITE}/`,RELEASE);addMap(`${SITE}/points-information`,RELEASE);addMap(`${SITE}/communiques`,RELEASE);addMap(`${SITE}/propositions-contributions`,RELEASE);addMap(`${SITE}/territoires/`,'2026-12-16');addMap(`${SITE}/diplomatie/`,'2026-12-18');addMap(`${SITE}/diplomatie/en.html`,'2026-12-18');

const pubs=readJson('content/publications.json',{publications:[]}).publications||[];
function relatedPublicationCard(entry) {
  if (!entry.related_publication) return '';
  const related = pubs.find(p => isPublic(p) && publicationId(p) === entry.related_publication);
  if (!related) return '';
  const href = '/publications/' + encodeURIComponent(publicationId(related)) + '/';
  const label = entry.related_publication_label || related.title;
  return `<div class="seo-detail-card seo-related-publication"><a href="${href}">${esc(label)}</a></div>`;
}
const consultationEntries=prepareConsultations(root,pubs);
for(const e of consultationEntries)addMap(SITE+e.url);
// Remove obsolete generated publication pages when an item is removed or hidden.
const activeIds=new Set(pubs.filter(isPublic).map(publicationId));
const pubDir=path.join(root,'publications');
if(fs.existsSync(pubDir))for(const entry of fs.readdirSync(pubDir,{withFileTypes:true})){const file=path.join(pubDir,entry.name,'index.html');if(entry.isDirectory()&&!activeIds.has(entry.name)&&fs.existsSync(file)&&fs.readFileSync(file,'utf8').includes('seo-detail-page'))fs.unlinkSync(file);}

for(const p of pubs.filter(isPublic)){const id=publicationId(p);const url=`${SITE}/publications/${encodeURIComponent(id)}/`;const img=abs(p.social_image||p.cover);const desc=description(p.seo_description,p.summary||p.short_summary);const dp=frExactDate(p.date_label);const graph={'@context':'https://schema.org','@graph':[org,website,{'@type':'Report','@id':url+'#work',url,'headline':p.title,'description':desc,...(dp?{'datePublished':dp}:{}),...(p.version?{'version':p.version}:{}),'inLanguage':'fr-FR','isAccessibleForFree':true,'author':{'@id':`${SITE}/#organization`},'publisher':{'@id':`${SITE}/#organization`},'image':img,'mainEntityOfPage':url,...(p.pdf?{'encoding':{'@type':'MediaObject','contentUrl':abs(p.pdf),'encodingFormat':'application/pdf'}}:{})},breadcrumb([['Accueil',`${SITE}/`],['Travaux',`${SITE}/#travaux`],[p.title,url]])]};const editorialNote=id==='accord-cadre-ukraine-russie-v01' ? '<p class="seo-detail-correction"><strong>Note éditoriale (20 novembre 2026).</strong> À la page 4 du PDF V01, l’intitulé « Matrice de consolidation avant publication » correspond à une étape de préparation et est resté dans la première édition publique. Ce libellé n’affecte ni le statut public ni le contenu de la proposition. Le PDF original reste accessible pour la traçabilité.</p>' : '';
const complementaryDocuments=[['Synthèse publique',p.summary_pdf],['Livret citoyen',p.citizen_pdf]].filter(([,v])=>v).map(([label,v])=>'<p><a class="button button-outline" href="/'+esc(v.replace(/^\//,''))+'" target="_blank" rel="noopener">Lire : '+esc(label)+' (PDF)</a> <a href="/'+esc(v.replace(/^\//,''))+'" download>Télécharger</a></p>').join('');
const body=`<h2 id="resume-publication">Présentation</h2><p>${esc(p.summary||p.short_summary||'')}</p>${editorialNote}${p.details?`<h2>À propos de ce document</h2>${paras(p.details)}`:''}${complementaryDocuments?'<h2>Documents complémentaires</h2>'+complementaryDocuments:''}`;let actions='';if(p.pdf)actions+=`<a class="button button-outline" href="#resume-publication">Lire le résumé</a>`;if(p.pdf)actions+=`<a class="button button-document" href="${p.embed_pdf!==false?'#lecteur-pdf':'/'+p.pdf.replace(/^\//,'')}" data-pdf-native-href="/${p.pdf.replace(/^\//,'')}">${p.embed_pdf!==false?'Lire le PDF sur cette page':'Ouvrir le PDF'} →</a><a class="button button-outline" href="/${p.pdf.replace(/^\//,'')}" download>Télécharger le PDF</a>`;if(Array.isArray(p.pdf_translations))for(const t of p.pdf_translations){if(!t.lang||!t.label||!/^assets\/documents\/[a-zA-Z0-9._-]+\.pdf$/.test(t.pdf||''))continue;actions+=`<a class="button button-outline" href="/${esc(t.pdf)}" lang="${esc(t.lang)}" target="_blank" rel="noopener">${esc(t.label)} (PDF)</a>`;}if(p.participation_enabled&&p.participation_url)actions+=`<a class="button button-copper" href="${esc(p.participation_url)}">${esc(p.participation_status||'Contribuer')} →</a>`;actions+=`<a class="button button-outline" href="mailto:contact@diploval.fr?subject=${encodeURIComponent('À propos du document — '+p.title)}">Contacter Diploval</a>`;const side=`${coverCard(p.cover,p.title)}${actionCard(actions)}${relatedPublicationCard(p)}<div class="seo-detail-card"><h3>Repères</h3><p>${esc([p.status,p.version,p.date_label,p.scope,p.format].filter(Boolean).join(' · '))}</p></div>`;const reader=p.pdf&&p.embed_pdf!==false?pdfReader(p.pdf,'Lire le document'):'';const html=head({title:`${p.title} — Diploval`,desc,url,image:img,type:'article',jsonld:graph,articleDate:dp})+layout({back:['Tous les travaux','/#travaux'],eyebrow:p.type||'Publication',title:p.title,lead:p.short_summary||p.summary||'',meta:[p.status,p.version,p.date_label,p.scope,p.format],body,side,after:reader+shareBlock(p.title,url)});write(`publications/${id}/index.html`,html);addMap(url,dp)}


const points=readJson('content/points-information.json',{points:[]}).points||[];
// Versions éditoriales issues des commits GitHub, rendues consultables même sans JavaScript.
const previousVersions=readJson('content/points-information-versions.json',{versions:[]}).versions||[];
const pointChronology=entries=>(entries||[]).slice().sort((a,b)=>
  String(b.event_date||b.datetime||'').slice(0,10).localeCompare(String(a.event_date||a.datetime||'').slice(0,10))
  ||String(b.datetime||'').localeCompare(String(a.datetime||'')));
const pointEntryDate=u=>u.event_label||u.event_date||String(u.datetime||'').replace('T',' ');
const pointEntrySources=u=>{
  const refs=(Array.isArray(u.sources)?u.sources:[]).filter(s=>{try{const url=new URL(s.url);return typeof s.label==='string'&&s.label.trim()&&url.protocol==='https:'&&!url.username&&!url.password}catch{return false}});
  return refs.length?'<p><strong>Sources associées à cette entrée :</strong></p><ul>'+refs.map(s=>'<li><a href="'+esc(s.url)+'">'+esc(s.label)+'</a>'+(s.note?' — '+esc(s.note):'')+'</li>').join('')+'</ul>':'<p><small>Aucune source directement associée à cette entrée historique ; consulter les références générales du suivi.</small></p>';
};
const pointDisplayDate=v=>{const m=String(v||'').match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);return m?m[3]+'/'+m[2]+'/'+m[1]+' à '+m[4]+' h '+m[5]:String(v||'')};
const pointEntriesHtml=entries=>{
  const ups=pointChronology(entries);
  if(!ups.length)return'<p>Aucune étape enregistrée dans cette édition.</p>';
  return '<div class="seo-timeline">'+ups.map(u=>
    '<article><time>Faits : '+esc(pointEntryDate(u))+'</time>'
    +(u.datetime?'<p><small>Ajouté au suivi : '+esc(pointDisplayDate(u.datetime))+'</small></p>':'')
    +'<h3>'+esc(u.title||'Mise à jour')+'</h3>'+paras(u.body||'')
    +(u.correction?'<p><strong>Correction substantielle signalée.</strong></p>':'')+pointEntrySources(u)
    +'</article>').join('')+'</div>';
};
function pointHistoryHtml(id){
  const versions=previousVersions.filter(v=>v.point_slug===id&&v.point)
    .sort((a,b)=>String(b.recorded_at||'').localeCompare(String(a.recorded_at||'')));
  const introductory='<section id="historique-versions" class="dv-history" aria-labelledby="dv-history-heading">'
    +'<div class="dv-history__header"><p class="dv-history__eyebrow">Traçabilité éditoriale</p>'
    +'<h2 id="dv-history-heading">Historique des versions</h2>'
    +'<p>Retrouver ce que Diploval publiait à chaque étape. Cliquer sur une date pour déplier l’ancienne édition et faire défiler son contenu.</p>'
    +'<p class="dv-history__hint">Les dates correspondent aux enregistrements dans GitHub, pas nécessairement à la mise en ligne effective.</p></div>';
  if(!versions.length)return introductory+'<p>Aucune édition antérieure conservée pour ce suivi.</p></section>';
  const views=versions.map(v=>{
    const old=v.point,notes=pointChronology(old.updates),refs=(old.sources||[]).filter(x=>x.label&&x.url);
    const github='https://github.com/DiplovalOfficiel/diploval-site/blob/'+encodeURIComponent(v.commit_sha)
      +'/Diploval_Site_Complet_v20_2_Inscription_Zoom/content/points-information.json';
    let when=String(v.recorded_at||'');
    try{when=new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(v.recorded_at))}catch{}
    const entryLabel=notes.length+' étape'+(notes.length>1?'s':'');
    return '<details class="dv-history__edition" name="dv-history-'+esc(id)+'">'
      +'<summary><span class="dv-history__summary-main"><strong class="dv-history__date">'+esc(when)+'</strong>'
      +'<span class="dv-history__subtitle">'+esc(v.label||'Édition conservée')
      +' · Niveau '+esc(old.level||'non classé')+' · '+entryLabel+'</span></span>'
      +'<span class="dv-history__chevron" aria-hidden="true">+</span></summary>'
      +'<div class="dv-history__body"><h3>Synthèse de cette édition</h3>'+paras(old.summary||'')
      +'<h4>Pourquoi ce niveau à cette date ?</h4>'+paras(old.why_level||'')
      +'<details class="dv-history__subdetails"><summary>Lire les '+entryLabel+' de cette édition</summary>'
      +'<div class="dv-history__subbody">'+pointEntriesHtml(notes)+'</div></details>'
      +(refs.length?'<details class="dv-history__subdetails"><summary>Consulter les sources ('+refs.length+')</summary>'
        +'<div class="dv-history__subbody"><ul class="seo-source-list">'
        +refs.map(x=>'<li><a href="'+esc(x.url)+'" rel="noopener noreferrer" target="_blank">'+esc(x.label)+'</a></li>').join('')
        +'</ul></div></details>':'')
      +'<p class="dv-history__footer"><a href="'+esc(github)+'" target="_blank" rel="noopener noreferrer">'
      +'Voir le fichier original de cette version sur GitHub</a></p>'
      +'</div></details>';
  }).join('');
  return introductory+'<div class="dv-history__list" aria-label="Éditions antérieures">'+views+'</div></section>';
}
for(const p of points.filter(x=>x.visible!==false)){
  const id=p.slug||slugify(p.title);
  const url=SITE+'/points-information/'+encodeURIComponent(id)+'/';
  const img=abs(p.social_image),desc=description(p.seo_description,p.summary);
  const dp=safeDate(p.opened_at),dm=safeDate(p.last_update)||dp;
  const graph={'@context':'https://schema.org','@graph':[org,website,
    {'@type':'Article','@id':url+'#article',url,'headline':p.title,'description':desc,
      ...(dp?{'datePublished':dp}:{}),...(dm?{'dateModified':dm}:{}),
      'inLanguage':'fr-FR','author':{'@id':SITE+'/#organization'},
      'publisher':{'@id':SITE+'/#organization'},
      'image':img,'mainEntityOfPage':url},
    breadcrumb([['Accueil',SITE+'/'],['Points d’information',SITE+'/points-information'],[p.title,url]])]};
  const timeline=p.updates?.length?'<h2>Chronologie des faits</h2>'+pointEntriesHtml(p.updates):'';
  const body='<h2>Situation suivie</h2>'+paras(p.summary||'')
    +'<p class="dv-history__quicklink"><a href="#historique-versions">Consulter les versions précédentes</a></p>'
    +(p.why_level?'<h2>Éléments d’appréciation</h2>'+paras(p.why_level):'')
    +timeline;
  const sources=(p.sources||[]).filter(s=>s.label&&s.url);
  const side=relatedPublicationCard(p)
    +'<div class="seo-detail-card"><h3>Statut</h3><p>'+esc([p.status,p.level&&p.level!=='aucun'?'Niveau '+p.level:'',p.last_update?'Dernière actualité enregistrée : '+pointDisplayDate(p.last_update):''].filter(Boolean).join(' · '))+'</p></div>'
    +(sources.length?'<div class="seo-detail-card"><h3>Sources principales</h3><ul class="seo-source-list">'+sources.map(s=>'<li><a href="'+esc(s.url)+'" rel="noopener noreferrer">'+esc(s.label)+'</a></li>').join('')+'</ul></div>':'');
  const html=head({title:p.title+' — Point d’information Diploval',desc,url,image:img,type:'article',jsonld:graph,articleDate:dp})
    .replace('</head>','<link rel="stylesheet" href="/points-history.css?v=1"></head>')
    +layout({back:['Tous les points d’information','/points-information'],eyebrow:p.category||'Point d’information',
      title:p.title,lead:p.summary||'',meta:[p.status,p.level&&p.level!=='aucun'?'Niveau '+p.level:'',p.last_update?'Dernière actualité enregistrée : '+pointDisplayDate(p.last_update):''],
      body,side,after:pointHistoryHtml(id)+shareBlock(p.title,url)});
  write('points-information/'+id+'/index.html',html);
  addMap(url,dm);
}

const comms=readJson('content/communiques.json',{communiques:[]}).communiques||[];
for(const c of comms.filter(x=>x.visible!==false && x.status!=='Brouillon')){const id=c.id||slugify(c.title);const url=`${SITE}/communiques/${encodeURIComponent(id)}/`;const img=abs(c.social_image||c.cover);const desc=description(c.seo_description,c.summary);const dp=safeDate(c.date);const pres=c.type==='presidence';const author=pres?{'@type':'Person','name':'Souix Nathorod','alternateName':'Franck Saubin','jobTitle':'Fondateur de Diploval'}:{'@id':`${SITE}/#organization`};const graph={'@context':'https://schema.org','@graph':[org,website,{'@type':'Article','@id':url+'#article',url,'headline':c.title,'description':desc,...(dp?{'datePublished':dp,'dateModified':dp}:{}),'inLanguage':'fr-FR','author':author,'publisher':{'@id':`${SITE}/#organization`},'image':img,'articleSection':pres?'Communication du fondateur':'Communiqué de Diploval','mainEntityOfPage':url},breadcrumb([['Accueil',`${SITE}/`],['Communiqués',`${SITE}/communiques`],[c.title,url]])]};const sig=c.signature|| (pres?'Souix Nathorod\nFondateur de Diploval\nFranck Saubin à l’état civil':'Diploval\nCommunication de Diploval');const body=`<div class="article-prose communique-prose">${articleFormat.renderEditorial(c.body||'')}</div>${c.correction_note?`<div class="communique-correction"><strong>Correction / mise à jour :</strong> ${esc(c.correction_note)}</div>`:''}<p class="seo-signature">${esc(sig).replace(/\n/g,'<br>')}</p>`;let actions='';if(c.pdf)actions+=`<a class="button button-document" href="${c.embed_pdf!==false?'#lecteur-pdf':'/'+c.pdf.replace(/^\//,'')}" data-pdf-native-href="/${c.pdf.replace(/^\//,'')}">${c.embed_pdf!==false?'Lire le PDF sur cette page':'Ouvrir le PDF officiel'} →</a><a class="button button-outline" href="/${c.pdf.replace(/^\//,'')}" download>Télécharger le PDF</a>`;const side=`${relatedPublicationCard(c)}${coverCard(c.cover,c.title)}${actions?actionCard(actions):''}<div class="seo-detail-card"><h3>Statut du texte</h3><p>${esc(pres?'Communication du fondateur de Diploval':'Communiqué de Diploval')}</p></div>`;const reader=c.pdf&&c.embed_pdf!==false?pdfReader(c.pdf,'Document officiel'):'';const html=head({title:c.seo_title||`${c.title} — ${pres?'Fondateur de Diploval':'Diploval'}`,desc,url,image:img,type:'article',author:pres?'Souix Nathorod':'Diploval',jsonld:graph,articleDate:dp}).replace('</head>','<link rel="stylesheet" href="/article.css?v=1"></head>')+layout({back:['Tous les communiqués','/communiques'],eyebrow:pres?'Communication du fondateur':'Communiqué de Diploval',title:c.title,lead:c.summary||'',meta:[dp?new Intl.DateTimeFormat('fr-FR',{dateStyle:'long',timeZone:'UTC'}).format(new Date(dp)):c.date,c.scope],body,side,after:reader+shareBlock(c.title,url)});write(`communiques/${id}/index.html`,html);addMap(url,dp)}

const arts=readJson('content/articles.json',{articles:[]}).articles||[];
generateArticles(root,arts,{head,layout,org,website,breadcrumb,abs,description,addMap});
// Le Dico: pages indexables, recherche alphabétique et fiches depuis les entrées approuvées.
generateDico(root,{head,layout,org,website,breadcrumb,addMap});

const eps=readJson('content/podcasts.json',{episodes:[]}).episodes||[];
for(const e of eps.filter(x=>x.visible!==false)){const id=e.id||slugify(e.title);const url=`${SITE}/podcasts/${encodeURIComponent(id)}/`;const img=abs(e.social_image||e.cover);const desc=description(e.seo_description,e.summary);const dp=safeDate(e.date);const graph={'@context':'https://schema.org','@graph':[org,website,{'@type':'PodcastEpisode','@id':url+'#episode',url,'name':e.title,'description':desc,...(dp?{'datePublished':dp}:{}),'inLanguage':'fr-FR','partOfSeries':{'@type':'PodcastSeries','name':'Les Voix du Vivant','url':`${SITE}/#ecouter`},...(e.number?{'episodeNumber':Number(e.number)}:{}),...(e.audio?{'associatedMedia':{'@type':'MediaObject','contentUrl':abs(e.audio)}}:{})},breadcrumb([['Accueil',`${SITE}/`],['Les Voix du Vivant',`${SITE}/#ecouter`],[e.title,url]])]};const body=`<h2>À propos de cet épisode</h2><p>${esc(e.summary||'')}</p>${e.transcript?`<h2>Transcription</h2>${paras(e.transcript)}`:''}`;let actions='';if(e.audio)actions+=`<audio controls preload="metadata" src="/${e.audio.replace(/^\//,'')}"></audio>`;const side=`${coverCard(e.cover,e.title)}${actions?`<div class="seo-detail-card">${actions}</div>`:''}`;const html=head({title:`${e.title} — Les Voix du Vivant · Diploval`,desc,url,image:img,type:'article',jsonld:graph,articleDate:dp})+layout({back:['Écouter Diploval','/#ecouter'],eyebrow:e.format||'Les Voix du Vivant',title:e.title,lead:e.summary||'',meta:[e.date,e.duration,e.number?`Épisode ${e.number}`:''],body,side});write(`podcasts/${id}/index.html`,html);addMap(url,dp)}

// Structured Event data on the homepage, but only for genuinely future, visible events.
const agenda=readJson('content/agenda.json',{events:[]}).events||[];const today=new Date().toISOString().slice(0,10);const future=agenda.filter(e=>e.visible!==false&&safeDate(e.date)>=today&&!['archive','termine','annule'].includes(e.status)).map(e=>({...e,date:safeDate(e.date)}));
try{const p=path.join(root,'index.html');let h=fs.readFileSync(p,'utf8');const orgGraph=[org,website,{'@type':'WebPage','@id':`${SITE}/#webpage`,'url':`${SITE}/`,'name':'Diploval — Analyse, aide à la décision et ingénierie institutionnelle','isPartOf':{'@id':`${SITE}/#website`},'about':{'@id':`${SITE}/#organization`},'inLanguage':'fr-FR','dateModified':RELEASE},...future.map(e=>({'@type':'Event','name':e.title,'description':e.summary||'', 'startDate':`${e.date}${e.start_time?`T${e.start_time}:00+02:00`:''}`,...(e.end_time?{'endDate':`${e.date}T${e.end_time}:00`}:{}),'eventAttendanceMode':e.mode==='online'?'https://schema.org/OnlineEventAttendanceMode':e.mode==='hybrid'?'https://schema.org/MixedEventAttendanceMode':'https://schema.org/OfflineEventAttendanceMode','eventStatus':'https://schema.org/EventScheduled','organizer':{'@id':`${SITE}/#organization`},...(e.online_url?{'location':{'@type':'VirtualLocation','url':e.online_url}}:e.venue?{'location':{'@type':'Place','name':e.venue,'address':[e.address,e.city].filter(Boolean).join(', ')}}:{})}))];const data=JSON.stringify({'@context':'https://schema.org','@graph':orgGraph}).replace(/</g,'\\u003c');h=h.replace(/<script[^>]+id="seo-jsonld"[^>]*>[\s\S]*?<\/script>/,`<script type="application/ld+json" id="seo-jsonld">${data}</script>`);fs.writeFileSync(p,h)}catch(e){console.warn('Index JSON-LD',e.message)}

generateWorldWatch(root,{head,header,footer,org,website,breadcrumb,addMap});
generateTerritorialProjects(root);
generateTerritoires(root);
generateDiplomaticRegister(root);
const {unifyPublicLayout}=await import('./unify-public-layout.mjs');
unifyPublicLayout(root);
applySpaceSEO(root);
generateEnglish(root,{addMap,publicPages:sitemap.slice()});
const xml=`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap.map(x=>`  <url><loc>${x.url.replace(/&/g,'&amp;')}</loc>${x.lastmod?`<lastmod>${x.lastmod}</lastmod>`:''}</url>`).join('\n')}\n</urlset>\n`;fs.writeFileSync(path.join(root,'sitemap.xml'),xml);
console.log(`SEO pages generated: ${sitemap.length} URLs`);


