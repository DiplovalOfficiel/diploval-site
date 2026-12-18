import fs from 'node:fs';
import path from 'node:path';
import {isPublic,publicationId} from './consultations.mjs';
const SITE='https://diploval.fr';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const decode=v=>String(v).replace(/&(?:amp|nbsp|quot|apos|lt|gt|#39|#160|#x27);/gi,x=>({'&amp;':'&','&nbsp;':' ','&quot;':'"','&apos;':"'",'&lt;':'<','&gt;':'>','&#39;':"'",'&#160;':' ','&#x27;':"'"})[x.toLowerCase()]??x);
const key=v=>decode(v).replace(/\s+/g,' ').trim();
const slug=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,100);
const sig=x=>{let h=2166136261;for(const ch of JSON.stringify(x))h=Math.imul(h^ch.charCodeAt(0),16777619);return (h>>>0).toString(16)};
const alternate=(fr,en)=>'<link rel="alternate" hreflang="fr" href="'+SITE+fr+'"><link rel="alternate" hreflang="en" href="'+SITE+en+'"><link rel="alternate" hreflang="x-default" href="'+SITE+fr+'">';
const cleanAlt=h=>h.replace(/<link[^>]*hreflang="(?:fr|en|x-default)"[^>]*>\s*/gi,'');
const translateHref=v=>v==='/en/'?'/':v==='/en/territoires/'?'/territoires/':v==='/'?'/en/':v.startsWith('/#')?'/en/'+v.slice(1):v==='/territoires/'?'/en/territoires/':v.startsWith('/territoires/#')?'/en'+v:v==='/diplomatie/'?'/diplomatie/en.html':v;
function translateMarkup(html,dict){
  return html.split(/(<!--[\s\S]*?-->|<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>)/gi).map((part,i)=>{
    if(i%2)return part;
    return part.replace(/<(?:"[^"]*"|'[^']*'|[^'">])*?>|[^<]+/g,s=>{
      if(s.startsWith('<')){
        // Only human-facing attributes; never translate IDs, names, data attributes or submitted values.
        s=s.replace(/(\s(?:aria-label|title|placeholder|alt)=)(["'])(.*?)\2/gi,(m,p,q,v)=>{const t=dict[key(v)];return t?p+q+esc(t)+q:m});
        if(/^<a\b/i.test(s)&&!/\bdv-language\b/.test(s))s=s.replace(/(\shref=)(["'])(.*?)\2/i,(m,p,q,v)=>p+q+translateHref(v)+q);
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
 const records=read('content/territoires.json').entries;
 for(const x of pubs){const t=tr.publications[publicationId(x)],ok=t?.source===sig([x.title,x.short_summary||x.summary]);if(x.translation_ready===true&&x.title_en&&x.summary_en){put(x.title,x.title_en);put(x.short_summary||x.summary,x.summary_en);put(x.summary,x.summary_en)}else if(ok){put(x.title,t.title);put(x.short_summary||x.summary,t.summary);if(!x.short_summary)put(x.summary,t.summary)}}
 for(const x of comms){const t=tr.communiques[x.id||slug(x.title)],ok=t?.source===sig([x.title,x.summary]);if(x.translation_ready===true&&x.title_en&&x.summary_en){put(x.title,x.title_en);put(x.summary,x.summary_en)}else if(ok){put(x.title,t.title);put(x.summary,t.summary)}}
 for(const x of records){const t=tr.territoires[x.id],ok=t?.source===sig([x.title,x.facts,x.status,x.followup]);if(x.translation_ready===true&&x.title_en&&x.facts_en){put(x.title,x.title_en);put(x.facts,x.facts_en);put(x.analysis,x.analysis_en);put(x.followup,x.followup_en);put(x.status,x.status_en)}else if(ok){put(x.title,t.title);put(x.facts,t.summary);put(x.followup,t.followup)}}
 // One copy of the authoritative public data; translation lookup includes only authorised content.
 fs.writeFileSync(path.join(root,'en-ui-data.js'),'window.DIPLOVAL_EN='+JSON.stringify(dict).replace(/</g,'\\u003c')+';\n');
 for(const [rel,fr,en,title,desc] of [
 ['index.html','/','/en/','Diploval — Analysis, decision support and institutional engineering','Independent analysis, decision support, institutional dialogue and work for the living world.'],
 ['territoires/index.html','/territoires/','/en/territoires/','Diploval Territories — From local action to global impact','Local initiatives, territorial monitoring, municipal projects and civic participation.']]){
  const source=path.join(root,rel);let h=cleanAlt(fs.readFileSync(source,'utf8')).replace(/<script[^>]+src="\/language-nav\.js[^"]*"[^>]*><\/script>/g,'');
  h=addBefore(h,'</head>',alternate(fr,en)+'<script src="/language-nav.js?v=2" defer></script>');fs.writeFileSync(source,h);
  let english=h.replace(/<html\b[^>]*\blang="fr"/i,m=>m.replace('lang="fr"','lang="en"'));
  english=english.replace(/<title>[\s\S]*?<\/title>/i,'<title>'+esc(title)+'</title>');
  english=english.replace(/<link\b(?=[^>]*\brel="canonical")[^>]*>/i,'<link rel="canonical" href="'+SITE+en+'">');
  english=english.replace(/<meta\b(?=[^>]*\bname="description")[^>]*>/i,'<meta name="description" content="'+esc(desc)+'">');
  english=english.replace(/<meta\b(?=[^>]*\bproperty="og:(?:title|description|locale|url)")[^>]*>/gi,m=>{const p=m.match(/property="([^"]+)"/)[1],v={'og:title':title,'og:description':desc,'og:locale':'en_GB','og:url':SITE+en}[p];return '<meta property="'+p+'" content="'+esc(v)+'">'});
  // French alternate remains the corresponding French page. All section IDs and interaction hooks are unchanged.
  english=translateMarkup(english,dict);
  english=english.replace(/<a\b(?=[^>]*\bclass="[^"]*\bdv-language\b)[^>]*>[\s\S]*?<\/a>/i,'<a class="dv-language" href="'+fr+'" hreflang="fr" lang="fr" aria-label="Version française">FR</a>');
  english=english.replace('</header>','</header><p class="dv-translation-note" role="note">English edition · Some detailed records and original documents remain in French.</p>');
  english=addBefore(english,'</head>','<link rel="stylesheet" href="/language-mirror.css?v=1"><script src="/en-ui-data.js?v=1"></script><script src="/language-mirror.js?v=1" defer></script>');
  const target=path.join(root,en,'index.html');fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,english);addMap(SITE+en);
 }
}
