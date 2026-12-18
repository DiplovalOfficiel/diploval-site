import fs from 'node:fs';
import path from 'node:path';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function applySpaceSEO(root){
 const settings=JSON.parse(fs.readFileSync(path.join(root,'content/seo-bilingual.json'),'utf8'));
 for(const [rel,k,l] of [['index.html','portal','fr'],['territoires/index.html','territories','fr'],['diplomatie/index.html','diplomacy','fr'],['diplomatie/en.html','diplomacy','en']]){
  const title=settings[k]?.['title_'+l],desc=settings[k]?.['description_'+l];if(!title?.trim()||!desc?.trim())throw Error('Missing SEO metadata '+k+' '+l);
  const target=path.join(root,rel);let h=fs.readFileSync(target,'utf8');
  h=h.replace(/<title>[\s\S]*?<\/title>/i,'<title>'+esc(title)+'</title>').replace(/<meta\b(?=[^>]*\bname="description")[^>]*>/i,'<meta name="description" content="'+esc(desc)+'">');
  h=h.replace(/<meta\b(?=[^>]*(?:property|name)="(?:og:title|og:description|twitter:title|twitter:description)")[^>]*>/gi,m=>{const attr=m.match(/(property|name)="([^"]+)"/);return '<meta '+attr[1]+'="'+attr[2]+'" content="'+esc(attr[2].endsWith(':title')?title:desc)+'">'});
  if(k==='diplomacy'){h=h.replace(/<meta name="dv-home-title"[^>]*>\s*/g,'');h=h.replace('</head>','<meta name="dv-home-title" content="'+esc(title)+'"></head>')}
  fs.writeFileSync(target,h);
 }
}
