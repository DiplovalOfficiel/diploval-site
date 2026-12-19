import fs from 'node:fs';
import path from 'node:path';

// One shell for static pages and all pages generated during a Netlify build.
// Keep page content, metadata, forms and page-specific scripts intact.
export function unifyPublicLayout(root){
  const template=name=>fs.readFileSync(path.join(root,'scripts/templates',name),'utf8').trim();
  const header=template('site-header.template'),footer=template('site-footer.template'),tribute=template('hommage-raoni.template');
  const dialogs=template('site-dialogs.template').match(/<dialog\b[\s\S]*?<\/dialog>/g)||[];
  const files=[];
  function walk(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
    if(entry.isDirectory()&&!['admin','scripts','node_modules','.git'].includes(entry.name))walk(path.join(dir,entry.name));
    else if(entry.isFile()&&entry.name.endsWith('.html'))files.push(path.join(dir,entry.name));
  }}
  walk(root);
  for(const file of files){
    // Territoires et Diplomatie sont des espaces autonomes : conserver son en-tête, ses styles et sa navigation propres.
    if(path.relative(root,file).split(path.sep).join('/').match(/^(territoires|diplomatie|en)\//))continue;
    let html=fs.readFileSync(file,'utf8');
    html=html.replace(/<body\b([^>]*)>/i,(_,attrs)=>{
      if(/\bclass=["']/.test(attrs))attrs=attrs.replace(/\bclass=(["'])(.*?)\1/i,(_,q,classes)=>`class=${q}${[...new Set([...classes.split(/\s+/),'institutional-site'])].join(' ')}${q}`);
      else attrs+=' class="institutional-site"';
      return `<body${attrs}>`;
    });
    html=html.replace(/<a\b[^>]*class=["'][^"']*\bskip-link\b[^"']*["'][^>]*>[\s\S]*?<\/a>\s*/gi,'');
    const headerPattern=/<header\b[^>]*class=["'][^"']*\bsite-header\b[^"']*["'][^>]*>[\s\S]*?<\/header>/i;
    html=headerPattern.test(html)?html.replace(headerPattern,()=>header):html.replace(/<body\b[^>]*>/i,m=>m+'\n'+header);
    // Bannière temporaire, hors en-tête fixe. Idempotente lors d'une seconde construction.
    html=html.replace(/<aside\b[^>]*\bid=["']dv-raoni-hommage["'][^>]*>[\s\S]*?<\/aside>\s*/gi,'');
    html=html.replace(headerPattern,m=>m+'\n'+tribute);
    const footerPattern=/<footer\b[^>]*class=["'](?:site-footer|footer)["'][^>]*>[\s\S]*?<\/footer>/i;
    html=footerPattern.test(html)?html.replace(footerPattern,()=>footer):html.replace(/<\/body>/i,footer+'\n</body>');
    html=html.replace(/<link\b[^>]*href=["']\/institutional\.css[^"']*["'][^>]*>\s*/gi,'');
    if(!/href=["']\/styles\.css\b/.test(html))html=html.replace(/<\/head>/i,'<link rel="stylesheet" href="/styles.css?v=38">\n</head>');
    html=html.replace(/(["'])\/styles\.css(?:\?[^"']*)?\1/g,'"/styles.css?v=38"');
    html=html.replace(/<\/head>/i,'<link rel="stylesheet" href="/institutional.css?v=21"><link rel="stylesheet" href="/english.css?v=1">\n</head>');
    // Charte publique, puis surcouche temporaire isolée par le calendrier.
    html=html.replace(/<link\b[^>]*href=["']\/charte-v21\.css[^"']*["'][^>]*>\s*/gi,'');
    html=html.replace(/<\/head>/i,'<link rel="stylesheet" href="/charte-v21.css?v=106">\n</head>');
    html=html.replace(/<link\b[^>]*href=["']\/hommage-raoni\.css[^"']*["'][^>]*>\s*/gi,'');
    html=html.replace(/<script\b[^>]*src=["']\/hommage-raoni\.js[^"']*["'][^>]*>\s*<\/script>\s*/gi,'');
    html=html.replace(/<\/head>/i,'<link rel="stylesheet" href="/hommage-raoni.css?v=3">\n<script src="/hommage-raoni.js?v=2"></script>\n</head>');
    // Même emblème et icône sur toutes les pages publiques.
    html=html.replace(/<link\b[^>]*href=["']\/assets\/(?:diploval-embleme-v2\.webp|diploval-d-commun\.webp)[^"']*["'][^>]*>\s*/gi,'');
    html=html.replace(/\/assets\/favicon\.png/g,'/assets/diploval-icone-commune.png');
    html=html.replace(/<\/head>/i,'<link rel="icon" type="image/webp" sizes="any" href="/assets/diploval-d-commun.webp">\n</head>');
    if(!/src=["']\/site\.js\b/.test(html))html=html.replace(/<\/body>/i,'<script src="/site.js?v=38" defer></script>\n</body>');
    html=html.replace(/(["'])\/site\.js(?:\?[^"']*)?\1/g,'"/site.js?v=38"');
    html=html.replace(/<main\b([^>]*)>/i,(m,attrs)=>/\bid=/.test(attrs)?m:`<main${attrs} id="main">`);
    const missing=dialogs.filter(dialog=>{const id=dialog.match(/\bid="([^"]+)"/)[1];return !html.includes(`id="${id}"`);});
    // Dialog markup must precede site.js because that script binds on evaluation.
    if(missing.length)html=html.replace(/<script\b[^>]*src="\/site\.js[^>]*>/i,m=>missing.join('\n')+'\n'+m);
    if(file!==path.join(root,'index.html'))html=html.replace(/href="#garanties"/g,'href="/#garanties"');
    html=html.replace(/\/intro-diploval-v23\.js\?v=1/g,"/intro-diploval-v23.js?v=2");
    html=html.replace(/\/navigation-mobile-v23\.js\?v=1/g,"/navigation-mobile-v23.js?v=2");
    fs.writeFileSync(file,html);
  }
  console.log(`Common public layout applied: ${files.length} HTML pages`);
}
