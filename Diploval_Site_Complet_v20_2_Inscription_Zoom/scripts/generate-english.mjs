import fs from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';
import articleState from '../article-state.js';
import articleFormat from '../article-format.js';
import {isPublic,publicationId} from './consultations.mjs';
const SITE='https://diploval.fr';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const decode=v=>String(v).replace(/&(?:amp|nbsp|quot|apos|lt|gt|#39|#160|#x27);/gi,x=>({'&amp;':'&','&nbsp;':' ','&quot;':'"','&apos;':"'",'&lt;':'<','&gt;':'>','&#39;':"'",'&#160;':' ','&#x27;':"'"})[x.toLowerCase()]??x);
const key=v=>decode(v).replace(/\s+/g,' ').trim();
const months={'janvier':'January','février':'February','mars':'March','avril':'April','mai':'May','juin':'June','juillet':'July','août':'August','septembre':'September','octobre':'October','novembre':'November','décembre':'December'};
const metaEnglish=(v,dict)=>String(v).split(' · ').map(s=>dict[key(s)]||s.replace(/\b(janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)\b/gi,m=>months[m.toLowerCase()]).replace(/Publication :/g,'Publication:').replace(/Rapport intégral/g,'Full report').replace(/\bpages?\b/g,'pages')).join(' · ');
const slug=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,100);
const sig=x=>{let h=2166136261;for(const ch of JSON.stringify(x))h=Math.imul(h^ch.charCodeAt(0),16777619);return (h>>>0).toString(16)};
const alternate=(fr,en)=>'<link rel="alternate" hreflang="fr" href="'+SITE+fr+'"><link rel="alternate" hreflang="en" href="'+SITE+en+'"><link rel="alternate" hreflang="x-default" href="'+SITE+fr+'">';
const cleanAlt=h=>h.replace(/<link[^>]*hreflang="(?:fr(?:-FR)?|en(?:-GB)?|x-default)"[^>]*>\s*/gi,'');
const translateHref=(v,routes)=>{const m=String(v).replace(/^https:\/\/diploval\.fr(?=\/)/,'').match(/^(\/[^?#]*)([?#][\s\S]*)?$/);if(!m)return v;const p=m[1],suffix=m[2]||'',target=routes[p]||routes[p.endsWith('/')?p:p+'/'];return target?target+suffix:v};
function translateMarkup(html,dict,routes){
  return html.split(/(<!--[\s\S]*?-->|<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>)/gi).map((part,i)=>{
    if(i%2)return part;
    return part.replace(/<(?:"[^"]*"|'[^']*'|[^'">])*?>|[^<]+/g,s=>{
      if(s.startsWith('<')){
        // Only human-facing attributes; never translate IDs, names, data attributes or submitted values.
        s=s.replace(/(\s(?:aria-label|title|placeholder|alt)=)(["'])(.*?)\2/gi,(m,p,q,v)=>{const t=dict[key(v)];return t?p+q+esc(t)+q:m});
        if(/^<a\b/i.test(s)&&!/\bdv-language\b/.test(s))s=s.replace(/(\shref=)(["'])(.*?)\2/i,(m,p,q,v)=>p+q+translateHref(v,routes)+q);
        return s;
      }
      const t=dict[key(s)];return t===undefined?s:s.replace(/\S(?:[\s\S]*\S)?/,esc(t));
    });
  }).join('');
}
function addBefore(h,tag,value){return h.replace(tag,value+tag)}
export function generateEnglish(root,{addMap}){
 const read=f=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));
 const base=read('content/ui-en.json'),tr=read('content/translations-en.json'),dict=Object.fromEntries(Object.entries(base).map(([k,v])=>[key(k),v]));
 const put=(f,e)=>{if(f&&e)dict[key(f)]=e};
 const pubs=read('content/publications.json').publications.filter(isPublic);
 const comms=read('content/communiques.json').communiques.filter(x=>x.visible!==false&&x.status!=='Brouillon');
 const articles=read('content/articles.json').articles.filter(x=>articleState.isPublic(x));
 const records=read('content/territoires.json').entries;
 const projects=read('content/territoires-projets.json').projects;
 const seo=read('content/seo-bilingual.json');
 const glossary=read('content/dictionnaire.json').entries.filter(x=>x.visible===true&&x.status==='Publié');
 const glossaryEN=read('content/dictionnaire-en.json');
 const glossaryRows=glossary.map(x=>{
  const t=glossaryEN[x.slug],ok=t?.source===createHash('sha256').update(JSON.stringify([x.term,x.definition])).digest('hex')&&typeof t.term==='string'&&typeof t.definition==='string';
  return {...x,enTerm:ok?t.term:x.term,enDefinition:ok?t.definition:x.definition,translated:!!ok};
 });
 const pages=[];const routes={'/':'/en/','/territoires/':'/en/territoires/','/diplomatie/':'/diplomatie/en.html'};
 const glossaryIndexTitle='Diploval Glossary — terms and expressions explained';
 const glossaryIndexDescription='Explore definitions of law, diplomacy, institutions, economics and the living world. Search in English or French.';
 routes['/dico/']='/en/dico/';
 const glossLabels={'Le Dico Diploval':'Diploval Glossary','Ressources pour comprendre':'Resources for understanding','Des définitions accessibles, des références et, lorsque c’est pertinent, le regard de Diploval sur les conditions du vivant.':'Accessible definitions, references and, where relevant, Diploval’s perspective on the conditions of life.','Rechercher un mot ou une expression':'Search for a word or expression','Ex. souveraineté, résilience, jurisprudence…':'e.g. sovereignty, resilience, case law…','Index alphabétique':'Alphabetical index','Aucun terme ne correspond à cette recherche.':'No terms match this search.','Comment utiliser le Dico ?':'How to use the glossary','Chaque fiche présente le sens de référence d’un terme et, lorsque c’est utile, la manière dont Diploval l’aborde.':'Each entry presents the reference meaning of a term and, where useful, Diploval’s approach.','Une interprétation propre à Diploval ne remplace jamais une définition juridique, scientifique ou institutionnelle établie.':'Diploval’s interpretation never supersedes established legal, scientific or institutional definitions.','Les références sont indiquées lorsque des textes précis peuvent être identifiés.':'References are provided where specific texts can be identified.','Définition, contexte et lecture du vivant':'Definition, context and perspective on the living world','Définition de référence':'Reference definition','Pour mieux comprendre':'Further explanation (French original)','Lecture Diploval — fondements du vivant':'Diploval’s perspective — foundations of life (French original)','Cette lecture présente l’approche éditoriale de Diploval. Elle ne remplace pas la définition de référence ni les textes de droit applicables.':'This perspective presents Diploval’s editorial approach. It does not replace the reference definition or applicable legal texts.','Consulter notre Charte des fondamentaux du vivant':'Read our Charter on the Foundations of Life','Autres formulations :':'Other formulations (French):','Texte de référence :':'Reference text:','Voir aussi':'See also','Dans les publications Diploval':'In Diploval publications','Références':'References','← Revenir au Dico':'← Back to the glossary','← Le Dico Diploval':'← Diploval Glossary','À propos de cette fiche':'About this entry','La définition de référence décrit le sens établi ou documenté du terme. Lorsque Diploval propose sa propre lecture, elle est identifiée séparément et n’a pas de valeur juridique officielle.':'The reference definition describes the established or documented meaning of the term. Diploval’s own perspective is identified separately and has no official legal force.','Signaler une imprécision':'Report an inaccuracy','Explication générale':'General explanation','Repère juridique':'Legal reference','Repère scientifique':'Scientific reference','Repère institutionnel':'Institutional reference','Fondement juridique identifié':'Identified legal basis','Environnement':'Environment','Droit':'Law','Institutions':'Institutions','Diplomatie':'Diplomacy','Agriculture':'Agriculture','Numérique':'Digital technology','Économie':'Economics','Sciences et territoires':'Science and territories','Éthique et société':'Ethics and society','Politique':'Politics'};
 const glossDict={...dict,...Object.fromEntries(Object.entries(glossLabels).map(([k,v])=>[key(k),v]))};
 for(const x of glossaryRows){
  const fr='/dico/'+x.slug+'/',en='/en'+fr;
  routes[fr]=en;
  if(x.translated){glossDict[key(x.term)]=x.enTerm;glossDict[key(x.definition)]=x.enDefinition;}
  glossDict[key('Dictionnaire · '+x.category)]='Glossary · '+(glossLabels[x.category]||x.category);
  glossDict[key('Révisée le '+x.updated_at)]='Revised '+x.updated_at;
  pages.push(['dico/'+x.slug+'/index.html',fr,en,x.enTerm+' — Diploval Glossary',x.enDefinition,null]);
 }
 function addDetail(x,collection,id,t,ok){
  const edited=x.translation_ready===true&&x.title_en&&x.summary_en;
  if(!edited&&!ok)return;
  const title=edited?x.title_en:t.title,summary=edited?x.summary_en:t.summary;
  const body=t?.body_source===sig([x.body||''])&&typeof t.body==='string'?t.body:null;
  if(!title||!summary)return;
  put(x.title,title);
  for(const field of ['date_label','format','scope','status','version'])if(x[field])put(x[field],metaEnglish(x[field],dict));
  const parts=[x.status,x.version,x.date_label,x.scope,x.format].filter(Boolean).join(' · ');if(parts)put(parts,metaEnglish(parts,dict));
  if(x.date&&/^\d{4}-\d{2}-\d{2}/.test(x.date)){const d=new Date(x.date.slice(0,10)+'T12:00:00Z');if(!Number.isNaN(+d))put(new Intl.DateTimeFormat('fr-FR',{dateStyle:'long',timeZone:'UTC'}).format(d),new Intl.DateTimeFormat('en-GB',{dateStyle:'long',timeZone:'UTC'}).format(d));}
  put(collection==='publications'?x.short_summary||x.summary:collection==='actualites'?x.intro:x.summary,summary);
  if(collection==='actualites')put(articleFormat.excerpt(x.intro||x.body),articleFormat.excerpt(summary));
  const fr='/'+collection+'/'+encodeURIComponent(id)+'/',en='/en'+fr,rel=collection+'/'+id+'/index.html';
  if(!fs.existsSync(path.join(root,rel)))return;
  routes[fr]=en;
  pages.push([rel,fr,en,(edited&&x.seo_title_en)||title+' — Diploval',(edited&&x.seo_description_en)||summary,{title,summary,collection,body,automatic:t?.automatic===true&&!edited}]);
 }
 for(const x of pubs){const t=tr.publications[publicationId(x)],ok=t?.source===sig([x.title,x.short_summary||x.summary]);addDetail(x,'publications',publicationId(x),t,ok);}
 for(const x of comms){const t=tr.communiques[x.id||slug(x.title)],ok=t?.source===sig([x.title,x.summary]);addDetail(x,'communiques',x.id||slug(x.title),t,ok);}
 for(const x of articles){const id=articleState.id(x),t=tr.articles?.[id],ok=t?.source===sig([x.title,x.intro||'']);addDetail(x,'actualites',id,t,ok);}
 for(const x of records){const t=tr.territoires[x.id],ok=t?.source===sig([x.title,x.facts,x.status,x.followup]);if(x.translation_ready===true&&x.title_en&&x.facts_en){put(x.title,x.title_en);put(x.facts,x.facts_en);put(x.analysis,x.analysis_en);put(x.followup,x.followup_en);put(x.status,x.status_en)}else if(ok){put(x.title,t.title);put(x.facts,t.full_facts||t.summary);put(x.followup,t.followup);if(t.analysis_source===x.analysis)put(x.analysis,t.analysis)}}
 for(const x of projects)if(x.translation_ready===true){put(x.project,x.project_en);put(x.status,x.status_en);put(x.facts,x.facts_en);put(x.need,x.need_en);put(x.basis,x.basis_en);put(x.participationNote,x.participationNote_en)}
 for(const collection of ['publications','communiques','actualites','dico']){
  const dir=path.join(root,'en',collection);if(!fs.existsSync(dir))continue;
  for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
   const f=path.join(dir,entry.name,'index.html');const route='/'+collection+'/'+entry.name+'/';
   if(entry.isDirectory()&&!routes[route]&&fs.existsSync(f)&&fs.readFileSync(f,'utf8').includes('dv-translation-note'))fs.unlinkSync(f);
  }
 }
 // One copy of the authoritative public data; translation lookup includes only authorised content.
 fs.writeFileSync(path.join(root,'en-ui-data.js'),'window.DIPLOVAL_EN='+JSON.stringify(dict).replace(/</g,'\\u003c')+';\nwindow.DIPLOVAL_EN_ROUTES='+JSON.stringify(routes)+';\n');
 for(const [rel,fr,en,title,desc,detail] of [
 ['index.html','/','/en/',seo.portal.title_en,seo.portal.description_en],
 ['territoires/index.html','/territoires/','/en/territoires/',seo.territories.title_en,seo.territories.description_en],['dico/index.html','/dico/','/en/dico/',glossaryIndexTitle,glossaryIndexDescription],...pages]){
  const source=path.join(root,rel);let h=cleanAlt(fs.readFileSync(source,'utf8')).replace(/<script[^>]+src="\/language-nav\.js[^"]*"[^>]*><\/script>/g,'');
  h=h.replace(/<a\b(?=[^>]*\bclass="[^"]*\bdv-language\b)[^>]*>[\s\S]*?<\/a>/i,'<a class="dv-language" href="'+en+'" hreflang="en" lang="en" aria-label="English version">EN</a>');
  if(fr==='/dico/')h=h.replace(/(<li class="dv-dico-entry" data-dico-search=")([^"]*)(">\s*<a href="\/dico\/([^/"]+)\/")/g,(m,a,b,c,id)=>{const x=glossaryRows.find(y=>y.slug===id);return x?a+b+' '+esc([x.enTerm,x.enDefinition,glossLabels[x.category]||''].join(' '))+c:m;});
  h=addBefore(h,'</head>',alternate(fr,en)+'<script src="/language-nav.js?v=3" defer></script>');fs.writeFileSync(source,h);
  let english=h.replace(/<html\b[^>]*\blang="fr"/i,m=>m.replace('lang="fr"','lang="en"'));
  english=english.replace(/<title>[\s\S]*?<\/title>/i,'<title>'+esc(title)+'</title>');
  english=english.replace(/<link\b(?=[^>]*\brel="canonical")[^>]*>/i,'<link rel="canonical" href="'+SITE+en+'">');
  english=english.replace(/<meta\b(?=[^>]*\bname="description")[^>]*>/i,'<meta name="description" content="'+esc(desc)+'">');
  english=english.replace(/<meta\b(?=[^>]*\bproperty="og:(?:title|description|locale|url)")[^>]*>/gi,m=>{const p=m.match(/property="([^"]+)"/)[1],v={'og:title':title,'og:description':desc,'og:locale':'en_GB','og:url':SITE+en}[p];return '<meta property="'+p+'" content="'+esc(v)+'">'});
  // French alternate remains the corresponding French page. All section IDs and interaction hooks are unchanged.
  const isGloss=fr.startsWith('/dico/');
  english=translateMarkup(english,isGloss?{...dict,...glossDict}:dict,routes);
  if(fr==='/dico/'){
   const letter=x=>x.enTerm.normalize('NFD').replace(/[\u0300-\u036f]/g,'').charAt(0).toUpperCase();
   const sorted=[...glossaryRows].sort((a,b)=>a.enTerm.localeCompare(b.enTerm,'en',{sensitivity:'base'}));
   const letters=[...new Set(sorted.map(letter))];
   const alpha=[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(l=>letters.includes(l)?'<a href="#dico-'+l+'" aria-label="Go to letter '+l+'">'+l+'</a>':'<span aria-hidden="true">'+l+'</span>').join('');
   const groups=letters.map(l=>'<section class="dv-dico-group" id="dico-'+l+'" data-dico-group><h2>'+l+'</h2><ul>'+sorted.filter(x=>letter(x)===l).map(x=>'<li class="dv-dico-entry" data-dico-search="'+esc([x.term,x.enTerm,x.category,glossLabels[x.category],x.definition,x.enDefinition,...(x.aliases||[])].join(' '))+'"><a href="/en/dico/'+x.slug+'/"><strong'+(x.translated?'':' lang="fr"')+'>'+esc(x.enTerm)+'</strong><span'+(x.translated?'':' lang="fr"')+'>'+esc(x.enDefinition)+'</span><span class="dv-dico-more">'+(x.translated?'View full entry':'View French entry')+' <span aria-hidden="true">→</span></span></a><small>'+esc(glossLabels[x.category]||x.category)+'</small></li>').join('')+'</ul></section>').join('');
   english=english.replace(/(<nav class="dv-dico-alpha"[^>]*>)[\s\S]*?<\/nav>/,(_,a)=>a+alpha+'</nav>').replace(/(<div id="dico-groups">)[\s\S]*?(?=<p id="dico-empty")/,(_,a)=>a+groups+'</div>');
   english=english.replace(/(<p id="dico-count"[^>]*>)[\s\S]*?<\/p>/,(_,a)=>a+sorted.length+' definitions available</p>');
  }else if(isGloss){
   const row=glossaryRows.find(x=>fr==='/dico/'+x.slug+'/');
   const note=row.translated?'AI-assisted English reference definition. Further explanations and Diploval’s perspective remain in French. The original takes precedence.':'English translation pending. The original French definition is shown below.';
   english=english.replace('<div class="dv-dico-definition">','<div class="dv-dico-definition"><p class="dv-translation-note">'+note+'</p>');
   english=english.replace(/(<h3>Further explanation \(French original\)<\/h3>)([\s\S]*?)(?=<p class="dv-dico-official"|<\/section>)/,(_,a,b)=>a+'<div lang="fr">'+b+'</div>');
   english=english.replace(/(<h2 id="dico-perspective-title">[^<]*<\/h2>)([\s\S]*?)(?=<p class="dv-dico-perspective-note")/,(_,a,b)=>a+'<div lang="fr">'+b+'</div>');
   if(!row.translated)english=english.replace('<p class="dv-dico-short">','<p class="dv-dico-short" lang="fr">');
  }
  // An English reading page contains an authorised English overview, not an asserted full translation.
  if(detail){
   english=english.replace(/<p class="seo-detail-lead">[\s\S]*?<\/p>/,'<p class="seo-detail-lead">'+esc(detail.summary)+'</p>');
   english=english.replace('<article class="seo-detail-body">','<article class="seo-detail-body"><p class="dv-translation-note"><strong>Original text and document:</strong> French. The English title and overview above are provided for reference.</p>');
   if(detail.body&&(detail.collection==='actualites'||detail.collection==='communiques')){
    const marker=detail.collection==='actualites'?'article-prose':'article-prose communique-prose';
    const rendered=articleFormat.render(detail.body);
    // The article renderer only emits allowlisted markup; preserve the surrounding source links and reader.
    english=english.replace(new RegExp('<div class="'+marker+'">[\\s\\S]*?<\\/div>'),()=>'<div class="'+marker+'" lang="en">'+translateMarkup(rendered,{},routes)+'</div>');
    english=english.replace('Original text and document:</strong> French. The English title and overview above are provided for reference.','Original text and document:</strong> French. An English translation of the article is provided for reference; the original takes precedence.');
   }
   if(detail.automatic)english=english.replace('<article class="seo-detail-body">','<article class="seo-detail-body"><p class="dv-translation-note"><strong>AI-assisted translation.</strong> For information only; the French original takes precedence.</p>');
   // The original statement remains French unless a full translation has been provided.
   if(!detail.body)english=english.replace('class="article-prose communique-prose"','class="article-prose communique-prose" lang="fr"').replace('class="article-prose"','class="article-prose" lang="fr"');
   if(detail.collection==='publications')english=english.replace(/(<h2 id="resume-publication">[\s\S]*?<\/h2>)(<p>)([\s\S]*?<\/p>)/,(m,h,tag,body)=>h+(key(body)===key(detail.summary)?'<p>':'<p lang="fr">')+body);
  }
  const graph={'@context':'https://schema.org','@type':'WebPage','@id':SITE+en+'#webpage',url:SITE+en,name:title,description:desc,inLanguage:'en',isBasedOn:SITE+fr,isPartOf:{'@id':SITE+'/#website'}};
  english=english.replace(/<script\b(?=[^>]*type="application\/ld\+json")[^>]*>[\s\S]*?<\/script>/gi,'');
  english=addBefore(english,'</head>','<script type="application/ld+json" id="seo-jsonld">'+JSON.stringify(graph).replace(/</g,'\\u003c')+'</script>');
  english=english.replace(/<a\b(?=[^>]*\bclass="[^"]*\bdv-language\b)[^>]*>[\s\S]*?<\/a>/i,'<a class="dv-language" href="'+fr+'" hreflang="fr" lang="fr" aria-label="Version française">FR</a>');
  english=english.replace('</header>','</header><p class="dv-translation-note" role="note">English edition · Some detailed records and original documents remain in French.</p>');
  english=addBefore(english,'</head>','<link rel="stylesheet" href="/language-mirror.css?v=1"><script src="/en-ui-data.js?v=99"></script><script src="/language-mirror.js?v=99" defer></script>');
  if(detail)english=english.replace(/data-share-title="[^"]*"/g,'data-share-title="'+esc(detail.title)+'"');
  english=english.replace(/(data-share-url=")https:\/\/diploval\.fr[^"]*"/g,'$1'+SITE+en+'"');
  english=english.replace(/<a\b([^>]*href="\/(?!en\/)(?:dico|points-information|communiques(?:\.html)?|propositions-contributions|actualites)(?:[\/#?][^"]*)?"[^>]*)>/gi,(m)=>/hreflang=/.test(m)?m:m.replace(/>$/,' hreflang="fr">'));
  const target=path.join(root,en,'index.html');fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,english);addMap(SITE+en);
 }
}

