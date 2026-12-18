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
 const routes=[['/','/en/'],['/territoires/','/en/territoires/'],['/diplomatie/','/diplomatie/en.html']];
 for(const m of sitemap.matchAll(/<loc>https:\/\/diploval\.fr(\/en\/(?:publications|communiques|actualites)\/[^<]+)<\/loc>/g))routes.push([m[1].slice(3),m[1]]);
 for(const [fr,en] of routes){
  const f=read(fr),e=read(en);
  for(const [route,h,lang] of [[fr,f,'fr'],[en,e,'en']]){
   if(!new RegExp('<html\\b[^>]*lang="'+lang+'"').test(h))errors.push(route+' language');
   if(canon(h)!==site+route)errors.push(route+' canonical');
   if(alt(h,'fr')!==site+fr||alt(h,'en')!==site+en)errors.push(route+' alternate');
   if(!sitemap.includes('<loc>'+site+route+'</loc>'))errors.push(route+' sitemap');
  }
  if(!fr.startsWith('/diplomatie')&&JSON.stringify(ids(f))!==JSON.stringify(ids(e)))errors.push(en+' structure IDs differ');
  if(en.includes('/publications/')||en.includes('/communiques/')||en.includes('/actualites/')){
   if(!e.includes('Original text and document:'))errors.push(en+' source-language note');
   if(!e.includes('data-share-url="'+site+en+'"'))errors.push(en+' sharing URL');
  }
 }
 if(errors.length)throw Error('Bilingual check: '+errors.join('; '));
 console.log('Bilingual check OK: '+routes.length+' FR/EN pairs; canonicals, alternates, sitemap, structure and sharing verified.');
}
