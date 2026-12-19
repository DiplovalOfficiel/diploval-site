import fs from 'node:fs';
import path from 'node:path';
// Build-time regression check: no network or private data required.
export function checkBilingual(root){
 const site='https://diploval.fr',errors=[];
 const canon=h=>h.match(/<link\b(?=[^>]*rel="canonical")[^>]*href="([^"]+)"/i)?.[1];
 const alt=(h,lang)=>h.match(new RegExp('<link\\b(?=[^>]*hreflang="'+lang+'")[^>]*href="([^"]+)"','i'))?.[1];
 const ids=h=>[...h.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]).filter(x=>x!=="seo-jsonld").sort();
 const read=route=>fs.readFileSync(path.join(root,route.endsWith('/')?route+'index.html':route),'utf8');
 const sitemap=fs.readFileSync(path.join(root,'sitemap.xml'),'utf8');
 const routes=[['/','/en/'],['/territoires/','/en/territoires/'],['/diplomatie/','/diplomatie/en.html'],['/dico/','/en/dico/']];
 for(const m of sitemap.matchAll(/<loc>https:\/\/diploval\.fr(\/en\/(?:publications|communiques|actualites|dico)\/[^<]+)<\/loc>/g))routes.push([m[1].slice(3),m[1]]);
 for(const [fr,en] of routes){
  const f=read(fr),e=read(en);
  for(const [route,h,lang] of [[fr,f,'fr'],[en,e,'en']]){
   if(!new RegExp('<html\\b[^>]*lang="'+lang+'"').test(h))errors.push(route+' language');
   if(canon(h)!==site+route)errors.push(route+' canonical');
   if(alt(h,'fr')!==site+fr||alt(h,'en')!==site+en)errors.push(route+' alternate');
   if(!sitemap.includes('<loc>'+site+route+'</loc>'))errors.push(route+' sitemap');
  }
  if(!fr.startsWith('/diplomatie')&&fr!=='/dico/'&&JSON.stringify(ids(f))!==JSON.stringify(ids(e)))errors.push(en+' structure IDs differ');
  if(en.includes('/publications/')||en.includes('/communiques/')||en.includes('/actualites/')){
   if(!e.includes('Original text and document:'))errors.push(en+' source-language note');
   if(!e.includes('data-share-url="'+site+en+'"'))errors.push(en+' sharing URL');
  }
 }
 const glossary=JSON.parse(fs.readFileSync(path.join(root,'content/dictionnaire.json'),'utf8')).entries.filter(x=>x.visible===true&&x.status==='Publié');
 for(const x of glossary){if(!routes.some(([f,e])=>f==='/dico/'+x.slug+'/'))errors.push('Missing EN glossary entry '+x.slug);}
 if(!read('/en/').includes('href="/en/dico/"'))errors.push('English homepage glossary link');
 if(!read('/dico/').includes('href="/en/dico/" hreflang="en"'))errors.push('French glossary switch');
 if(!read('/en/dico/').includes('href="/dico/" hreflang="fr"'))errors.push('English glossary switch');
 // Every canonical public URL must have a reciprocal language switch. Untranslated
 // sources remain explicitly marked and noindex rather than masquerading as translations.
 const mapping=JSON.parse(fs.readFileSync(path.join(root,'en-ui-data.js'),'utf8').match(/window\.DIPLOVAL_EN_ROUTES=(.*);/)[1]);
 const resolveFR=fr=>{const candidates=[fr.endsWith('/')?fr+'index.html':fr+'/index.html',fr+'.html',fr,'/'+Object.keys(mapping).find(k=>k.endsWith('.html')&&mapping[k]===mapping[fr])?.slice(1)];return candidates.map(p=>path.join(root,p)).find(p=>fs.existsSync(p)&&fs.statSync(p).isFile());};
 const sw=h=>h.match(/<a\b(?=[^>]*\bclass="[^"]*\bdv-language\b)[^>]*href="([^"]+)"/i)?.[1];
 let publicCount=0;
 for(const [,fr] of sitemap.matchAll(/<loc>https:\/\/diploval\.fr([^<]*)<\/loc>/g)){
  if(fr.startsWith('/en/')||fr.startsWith('/diplomatie'))continue;
  publicCount++;
  const en=mapping[fr],source=resolveFR(fr);
  if(!en||!source){errors.push('Missing matching route '+fr);continue;}
  const f=fs.readFileSync(source,'utf8'),e=read(en);
  if(sw(f)!==en||sw(e)!==fr)errors.push('Non-reciprocal language links '+fr+' ↔ '+en);
  for(const [,share] of e.matchAll(/data-share-url="([^"]+)"/g))if(share!==site+en&&share!==en)errors.push('English share points elsewhere '+en+' -> '+share);

  if(!sitemap.includes('<loc>'+site+en+'</loc>')&&(!e.includes('noindex,follow')||!e.includes('Detailed records and original documents may still be in French')))errors.push('Incomplete edition must be clearly labelled '+en);
  for(const [,href] of e.matchAll(/<a\b(?![^>]*\bdv-language\b)[^>]*href="([^"]+)"/gi)){
   const target=href.replace(/^https:\/\/diploval\.fr(?=\/)/,'').split(/[?#]/)[0];
   if(mapping[target]&&mapping[target]!==target)errors.push(en+' links to French route '+target);
  }
 }
 console.log('Public language navigation: '+(publicCount+1)+' canonical FR pages with matching EN destinations.');
 const world=JSON.parse(fs.readFileSync(path.join(root,'content/world-watch.json'),'utf8')).dossiers;
 const translations=JSON.parse(fs.readFileSync(path.join(root,'content/public-text-en.json'),'utf8'));
 const history=JSON.parse(fs.readFileSync(path.join(root,'content/world-watch-history.json'),'utf8'));
 for(const item of [...history.events,...history.thematic_events])if(translations[item.summary]&&!translations[item.title])errors.push('Translated world update missing its English title: '+item.uid);
 const worldEN=read('/en/points-information/monde/'),worldFR=fs.readFileSync(path.join(root,'points-information/monde/index.html'),'utf8');
 for(const item of world){
  if(!translations[item.title])console.warn('English world dossier title pending: '+item.id);
  if(!worldFR.includes('data-world-entry="'+item.id+'"')||!worldEN.includes('data-world-entry="'+item.id+'"'))errors.push('Missing world dossier in both versions '+item.id);
 }
 if(!worldEN.includes('data-world-search="Soudan Sudan Afrique Africa"'))errors.push('Bilingual map search missing');
 if(!worldEN.includes('aria-label="Sudan — Individual Code One"')&&!worldEN.includes('aria-label="Sudan —'))errors.push('World map accessible English labels missing');
 if(!worldEN.includes('<title>Global conflicts and tensions — Diploval</title>'))errors.push('World watch English browser title missing');
 if(errors.length)throw Error('Bilingual check: '+errors.join('; '));
 console.log('Bilingual check OK: '+routes.length+' FR/EN pairs; canonicals, alternates, sitemap, structure and sharing verified.');
}
