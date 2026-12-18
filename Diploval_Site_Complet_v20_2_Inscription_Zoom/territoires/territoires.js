'use strict';
const select=document.getElementById('region-choice');
const category=document.getElementById('category-choice');
const edition=document.getElementById('edition-choice');
const projectState=document.getElementById('project-state-choice');
const projectObstacle=document.getElementById('project-obstacle-choice');
const blockedStates=new Set(['difficulty','suspended','abandoned','refused']);
const title=document.getElementById('region-title');
const message=document.getElementById('region-message');
const map=document.getElementById('region-map');
const viewLabel=document.getElementById('map-view-label');
const reset=document.getElementById('map-reset');
const clusterLayer=document.getElementById('territory-clusters');
const clusterPanel=document.getElementById('cluster-panel');
const clusterList=document.getElementById('cluster-list');
const clusterTitle=document.getElementById('cluster-title');
const clusterClose=document.getElementById('cluster-close');
const regions=Array.from(document.querySelectorAll('.map-region'));
const records=Array.from(document.querySelectorAll('.t-record'));
const markers=Array.from(document.querySelectorAll('.t-map-marker'));
const empty=document.getElementById('no-territory-records');
const registry=document.getElementById('registre-territorial');
const registryOpen=document.getElementById('registry-open');
const registryClose=document.getElementById('registry-close');
const filterReset=document.getElementById('filter-reset');
const registryTitle=document.getElementById('registry-title');
const registrySelection=document.getElementById('registry-selection');
const pagination=document.getElementById('territory-pagination');
const previous=document.getElementById('registry-prev');
const next=document.getElementById('registry-next');
const pageLabel=document.getElementById('registry-page');
const registryLinks=Array.from(document.querySelectorAll('a[href="#registre-territorial"]'));
const registryPageSize=()=>window.matchMedia('(max-width: 700px)').matches?4:window.matchMedia('(max-width: 1024px)').matches?6:12;
let PAGE_SIZE=registryPageSize();
const territoryAdvanced=document.getElementById('territory-advanced');
if(territoryAdvanced)territoryAdvanced.open=!window.matchMedia('(max-width: 700px)').matches;
const vigilanceToggle=document.getElementById('vigilance-map-toggle');
const vigilancePanel=document.getElementById('vigilance-panel');
const vigilanceArchive=document.getElementById('vigilance-archive');
const vigilanceList=document.getElementById('vigilance-list');
const vigilanceArchiveList=document.getElementById('vigilance-archive-list');
const vigilanceCards=Array.from(document.querySelectorAll('.t-vigilance-card'));
function alertState(d,now=Date.now()){
 if(d.alertStatus==='closed')return 'closed';
 if(d.endsAt&&Date.parse(d.endsAt)<=now)return 'ended';
 if(d.alertStatus!=='active'||!d.validUntil||Date.parse(d.validUntil)<=now)return 'unverified';
 return 'active';
}
const stateText={active:'Information active lors de la dernière vérification',closed:'Clôture documentée',ended:'Échéance annoncée dépassée — vérifier auprès de la source',unverified:'À revérifier — statut actuel non confirmé'};
function updateVigilance(){
 const now=Date.now(),code=select.value;
 let active=0,archived=0;
 for(const card of vigilanceCards){
  const state=alertState(card.dataset,now);const matching=!code||card.dataset.regionCode===code;
  const host=state==='active'?vigilanceList:vigilanceArchiveList;
  if(card.parentElement!==host)host.append(card);
  card.hidden=!matching;card.dataset.displayState=state;
  card.querySelector('.t-vigilance-state').textContent=stateText[state]+' · '+card.dataset.verifiedLabel;
  if(matching){if(state==='active')active++;else archived++;}
  // Ne pas encourager un appel dont la validité est échue.
  const help=card.querySelector('.t-vigilance-help');if(help)help.hidden=state!=='active';
 }
 document.getElementById('vigilance-summary').textContent=active?active+' situation'+(active===1?'':'s')+' ou appel'+(active===1?'':'s')+' recensé'+(active===1?'':'s')+' actuellement.':'Aucune situation active recensée pour cette sélection.';
 document.getElementById('vigilance-empty').hidden=active>0;
 document.getElementById('vigilance-archive-summary').textContent='Historique et situations à revérifier ('+archived+')';
 vigilanceArchive.hidden=archived===0;
}
function revealVigilance(card,updateHash=false){
 if(!card)return;
 if(select.value&&select.value!==card.dataset.regionCode)setRegion(card.dataset.regionCode);
 updateVigilance();vigilancePanel.open=true;
 if(card.dataset.displayState!=='active')vigilanceArchive.open=true;
 card.querySelector('details').open=true;
 if(updateHash&&location.hash!=='#'+card.id)history.pushState(null,'','#'+card.id);
 card.focus({preventScroll:true});card.scrollIntoView({block:'nearest',behavior:'auto'});
}
vigilanceCards.forEach(card=>{card.dataset.verifiedLabel=card.querySelector('.t-vigilance-state').textContent});

let matchingRecords=[];
let currentPage=0;
function showRegistry(){registry.hidden=false;registryLinks.forEach(link=>link.setAttribute('aria-expanded','true'));}
function hideRegistry(){registry.hidden=true;registryLinks.forEach(link=>link.setAttribute('aria-expanded','false'));}
function clearFilters(){select.value='';category.value='';edition.value='';projectState.value='';projectObstacle.value='';filterRecords();}
function renderRecordPage(){
  const pages=Math.max(1,Math.ceil(matchingRecords.length/PAGE_SIZE));
  currentPage=Math.max(0,Math.min(currentPage,pages-1));
  const start=currentPage*PAGE_SIZE;
  const displayed=new Set(matchingRecords.slice(start,start+PAGE_SIZE));
  records.forEach(record=>record.toggleAttribute('hidden',!displayed.has(record)));
  empty.hidden=matchingRecords.length!==0;
  pagination.hidden=pages<=1;
  previous.disabled=currentPage===0;
  next.disabled=currentPage===pages-1;
  pageLabel.textContent='Page '+(currentPage+1)+' sur '+pages;
  const fields=[select.value?select.selectedOptions[0].textContent:'Tous les territoires',category.value?category.selectedOptions[0].textContent:'Toutes les catégories',edition.value?edition.selectedOptions[0].textContent:'Toutes les éditions'];
  if(projectState.value)fields.push(projectState.selectedOptions[0].textContent);
  if(projectObstacle.value)fields.push('Obstacle : '+projectObstacle.selectedOptions[0].textContent);
  const count=matchingRecords.length;
  registrySelection.textContent=fields.join(' · ')+' — '+(count?('fiches '+(start+1)+' à '+Math.min(start+PAGE_SIZE,count)+' sur '+count):'aucune fiche');
  registrySelection.hidden=false;
}
function goToPage(index){
  currentPage=index;renderRecordPage();
  registryTitle.focus({preventScroll:true});registry.scrollIntoView({block:'start',behavior:'auto'});
}
const NS='http://www.w3.org/2000/svg';
const national=[0,0,480,475];
const coords=markers.map(marker=>{
  const [x,y]=marker.getAttribute('transform').match(/translate\(([^ ]+) ([^)]+)\)/).slice(1).map(Number);
  return {marker,x,y};
});
let mapView=national;
let visiblePoints=[];
let activeClusterTrigger=null;
function svgNode(name,attrs){const node=document.createElementNS(NS,name);for(const [k,v] of Object.entries(attrs))node.setAttribute(k,String(v));return node;}
// Keep centers separated by a screen-space distance, without moving any actual commune.
function clusterPoints(points,distance){
  const groups=[];
  for(const p of points){
    let best=null, nearest=distance;
    for(const g of groups){const d=Math.hypot(p.x-g.x,p.y-g.y);if(d<nearest){best=g;nearest=d;}}
    if(best)best.members.push(p);
    else groups.push({x:p.x,y:p.y,members:[p]});
  }
  return groups;
}
function closeCluster(restoreFocus=false){
  clusterPanel.hidden=true;clusterList.replaceChildren();
  if(restoreFocus&&activeClusterTrigger?.isConnected)activeClusterTrigger.focus();
  else if(restoreFocus)reset.focus();
  activeClusterTrigger=null;
}
function showCluster(members,trigger){
  const codes=new Set(members.map(p=>p.marker.dataset.regionCode));
  activeClusterTrigger=trigger;
  if(!select.value&&codes.size===1){const code=[...codes][0];setRegion(code);activeClusterTrigger=null;}
  const points=members.filter(p=>visiblePoints.includes(p));
  if(!points.length)return;
  clusterList.replaceChildren();
  clusterTitle.textContent=points.length+' repères regroupés';
  for(const p of points){
    const button=document.createElement('button');button.type='button';button.className='t-cluster-record';
    const dot=document.createElement('span');dot.setAttribute('aria-hidden','true');if(p.marker.dataset.alertId){dot.className='t-vigilance-cluster-icon';const icon=p.marker.querySelector('.t-vigilance-marker-symbol path');const s=svgNode('svg',{viewBox:'0 0 24 24',class:'t-vigilance-icon','data-alert-kind':p.marker.dataset.alertKind});s.append(icon.cloneNode(true));dot.append(s);}else{dot.className='t-dot';dot.dataset.category=p.marker.dataset.category;}
    const label=document.createElement('span');label.textContent=p.marker.getAttribute('aria-label');
    button.append(dot,label);button.addEventListener('click',()=>openRecord(p.marker));clusterList.append(button);
  }
  clusterPanel.hidden=false;clusterList.querySelector('button').focus({preventScroll:true});
  clusterPanel.scrollIntoView({block:'nearest',behavior:'auto'});
}
function renderClusters(){
  const scale=Math.min(map.clientWidth/mapView[2],map.clientHeight/mapView[3]);
  if(!Number.isFinite(scale)||scale<=0)return;
  const unit=1/scale;
  clusterLayer.replaceChildren();
  for(const p of coords)p.marker.setAttribute('hidden','');
  for(const g of clusterPoints(visiblePoints,32*unit)){
    if(g.members.length===1){
      const p=g.members[0];p.marker.setAttribute('transform','translate('+p.x+' '+p.y+') scale('+unit+')');p.marker.removeAttribute('hidden');continue;
    }
    const group=svgNode('g',{class:'t-map-cluster',role:'button',tabindex:'0','aria-label':g.members.length+' repères proches, afficher les informations',transform:'translate('+g.x+' '+g.y+') scale('+unit+')'});
    const tip=svgNode('title',{});tip.textContent=g.members.length+' repères proches';
    const circle=svgNode('circle',{r:14,class:'t-cluster-circle'});
    const count=svgNode('text',{'text-anchor':'middle','dominant-baseline':'central',class:'t-cluster-count'});count.textContent=g.members.length>99?'99+':g.members.length;
    group.append(tip,circle,count);
    group.addEventListener('click',()=>showCluster(g.members,group));
    group.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();showCluster(g.members,group);}});
    clusterLayer.append(group);
  }
}
function updateMapView(){
  const code=select.value;
  const region=regions.find(r=>r.dataset.region===code);
  // Measure the selected shape in the SVG's own coordinate system, independent of current zoom.
  if(region){
    const box=region.getBBox();
    const matrix=map.getCTM().inverse().multiply(region.getCTM());
    const corners=[new DOMPoint(box.x,box.y),new DOMPoint(box.x+box.width,box.y),new DOMPoint(box.x,box.y+box.height),new DOMPoint(box.x+box.width,box.y+box.height)].map(p=>p.matrixTransform(matrix));
    const left=Math.min(...corners.map(p=>p.x)),right=Math.max(...corners.map(p=>p.x));
    const top=Math.min(...corners.map(p=>p.y)),bottom=Math.max(...corners.map(p=>p.y));
    const relevant=visiblePoints.filter(p=>p.marker.dataset.regionCode===code);
    const x0=Math.min(left,...relevant.map(p=>p.x)),x1=Math.max(right,...relevant.map(p=>p.x));
    const y0=Math.min(top,...relevant.map(p=>p.y)),y1=Math.max(bottom,...relevant.map(p=>p.y));
    const width=x1-x0,height=y1-y0,pad=Math.max(9,Math.max(width,height)*.12);
    const w=Math.max(width+2*pad,(height+2*pad)*480/475),h=w*475/480;
    mapView=[(x0+x1-w)/2,(y0+y1-h)/2,w,h];
  }else mapView=national;
  map.setAttribute('viewBox',mapView.join(' '));
  map.classList.toggle('is-regional',Boolean(region));
  viewLabel.textContent=region?'Vue agrandie : '+select.selectedOptions[0].textContent:code?'Territoire hors carte — fiche(s) dans le registre':'France entière';
  reset.disabled=!code;
  for(const r of regions){
    const selected=r.dataset.region===code;
    r.setAttribute('aria-pressed',String(selected));
    r.setAttribute('tabindex',region&&!selected?'-1':'0');
    if(region&&!selected)r.setAttribute('aria-hidden','true');else r.removeAttribute('aria-hidden');
  }
  renderClusters();
}
function filterRecords(){
  closeCluster();
  const code=select.value;
  title.textContent=select.selectedOptions[0].textContent;
  const matches=d=> (!code||d.regionCode===code)&&(!category.value||d.category===category.value)&&(!edition.value||d.publicationDate===edition.value)&&(!projectState.value||(projectState.value==='blocked'?blockedStates.has(d.projectState):d.projectState===projectState.value))&&(!projectObstacle.value||(d.projectObstacles||'').split(' ').includes(projectObstacle.value));
  matchingRecords=records.filter(node=>matches(node.dataset));
  currentPage=0;renderRecordPage();
  updateVigilance();
  visiblePoints=coords.filter(p=>p.marker.dataset.alertId?vigilanceToggle.checked&&(!code||p.marker.dataset.regionCode===code)&&alertState(p.marker.dataset)==='active':matches(p.marker.dataset));
  const count=matchingRecords.length;
  filterReset.hidden=!(select.value||category.value||edition.value||projectState.value||projectObstacle.value);
  const extraFilters=[category.value,edition.value,projectState.value,projectObstacle.value].filter(Boolean).length;
  const summary=document.getElementById('territory-filter-summary');if(summary)summary.textContent='Filtres de la veille'+(extraFilters?' ('+extraFilters+' actif'+(extraFilters===1?'':'s')+')':'');
  message.textContent=count? count+' fiche'+(count===1?'':'s')+' documentée'+(count===1?'':'s')+' — cliquez sur un point ou consultez le registre.':'Aucune fiche pour cette sélection.';
  updateMapView();
}
function setRegion(code){
  if(!Array.from(select.options).some(o=>o.value===code))return;
  select.value=code;filterRecords();
}
for(const input of [select,category,edition,projectState,projectObstacle,vigilanceToggle])input.addEventListener('change',filterRecords);
// Les échéances sont appliquées même sur une page déjà ouverte.
let lastAlertStates='';function checkVigilanceExpiry(){const key=vigilanceCards.map(card=>alertState(card.dataset)).join('|');if(key!==lastAlertStates){lastAlertStates=key;filterRecords();}}
setInterval(checkVigilanceExpiry,30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkVigilanceExpiry();});
reset.addEventListener('click',()=>{setRegion('');select.focus({preventScroll:true});});
clusterClose.addEventListener('click',()=>closeCluster(true));
regions.forEach(region=>{
  region.addEventListener('click',()=>setRegion(region.dataset.region));
  region.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();setRegion(region.dataset.region);}});
});
function revealRecord(record,updateHash=false){
  if(!record||!record.classList.contains('t-record'))return;
  if(!matchingRecords.includes(record))clearFilters();
  currentPage=Math.floor(matchingRecords.indexOf(record)/PAGE_SIZE);
  renderRecordPage();showRegistry();
  record.querySelector('details').open=true;
  if(updateHash&&location.hash!=='#'+record.id){history.pushState(null,'','#'+record.id);updateNavigation();}
  record.focus({preventScroll:true});
  record.scrollIntoView({block:'start',behavior:'auto'});
}
function openRecord(marker){rememberTerritoryReading();if(marker.dataset.alertId){revealVigilance(document.getElementById('vigilance-'+marker.dataset.alertId),true);return;}revealRecord(document.getElementById('fiche-'+marker.dataset.entry),true);}
markers.forEach(marker=>{
  marker.addEventListener('click',event=>{event.stopPropagation();openRecord(marker);});
  marker.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();openRecord(marker);}});
});
registryClose.hidden=false;
registryLinks.forEach(link=>{
  link.setAttribute('aria-controls',registry.id);
  link.addEventListener('click',event=>{
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    if(link.hasAttribute('data-registry-all'))clearFilters();
    if(link.dataset.registryCategory){
      select.value='';edition.value='';projectState.value='';projectObstacle.value='';category.value=link.dataset.registryCategory;filterRecords();
    }
    showRegistry();
    if(location.hash!=='#registre-territorial')history.pushState(null,'','#registre-territorial');
    updateNavigation();registryTitle.focus({preventScroll:true});
    registry.scrollIntoView({block:'start',behavior:'auto'});
  });
});
registryClose.addEventListener('click',()=>{
  hideRegistry();
  history.replaceState(null,'','#explorer');updateNavigation();
  registryOpen.focus({preventScroll:true});
  registryOpen.scrollIntoView({block:'center',behavior:'auto'});
});
filterReset.addEventListener('click',()=>{clearFilters();select.focus({preventScroll:true});});
previous.addEventListener('click',()=>goToPage(currentPage-1));
next.addEventListener('click',()=>goToPage(currentPage+1));
hideRegistry();
filterRecords();lastAlertStates=vigilanceCards.map(card=>alertState(card.dataset)).join('|');
if('ResizeObserver' in window)new ResizeObserver(renderClusters).observe(map);
else window.addEventListener('resize',renderClusters);
const navigation=Array.from(document.querySelectorAll('.t-nav a,.t-quick a'));
function updateNavigation(){
  const hash=location.hash.startsWith('#fiche-')?'#registre-territorial':location.hash.startsWith('#dt-fiche-')?'#dt-observatoire':location.hash.startsWith('#vigilance-')?'#vigilance-territoriale':(location.hash||'#accueil');
  navigation.forEach(link=>{
    if(link.getAttribute('href')===hash)link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
}
function followHash(){
  const hash=location.hash;
  if(hash==='#registre-territorial'){
    const wasHidden=registry.hidden;
    showRegistry();
    if(wasHidden)registry.scrollIntoView({block:'start',behavior:'auto'});
  }else if(hash.startsWith('#vigilance-')&&hash!=='#vigilance-territoriale'){
    revealVigilance(document.getElementById(hash.slice(1)));
  }else if(hash==='#vigilance-territoriale'){vigilancePanel.open=true;
  }else if(hash.startsWith('#fiche-')){
    revealRecord(document.getElementById(hash.slice(1)));
  }
  updateNavigation();
}
window.addEventListener('hashchange',followHash);
followHash();

/* Navigation de lecture : un seul retour contextuel, sans bouton fixe superposé. */
const territoryReturn=document.getElementById('territory-reading-return');
let readingState=null;
function rememberTerritoryReading(){
  if(!territoryReturn)return;
  readingState={scroll:window.scrollY,hash:location.hash,focus:document.activeElement,
    filters:[select,category,edition,projectState,projectObstacle].map(el=>el.value),
    vigilance:vigilanceToggle.checked,vigilanceOpen:vigilancePanel.open,archiveOpen:vigilanceArchive.open,
    advanced:territoryAdvanced?.open,registryVisible:!registry.hidden,first:currentPage*PAGE_SIZE};
  document.dispatchEvent(new CustomEvent('dt-capture-reading',{detail:readingState}));
  territoryReturn.hidden=false;
}
for(const link of document.querySelectorAll('.t-quick a,#dt-map-link,#registry-open')){
 link.addEventListener('click',event=>{if(!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey)rememberTerritoryReading();},true);
}
territoryReturn?.addEventListener('click',()=>{
 if(!readingState)return;
 const st=readingState;readingState=null;territoryReturn.hidden=true;
 [select,category,edition,projectState,projectObstacle].forEach((el,i)=>el.value=st.filters[i]);
 vigilanceToggle.checked=st.vigilance;vigilancePanel.open=st.vigilanceOpen;vigilanceArchive.open=st.archiveOpen;
 if(territoryAdvanced)territoryAdvanced.open=st.advanced;
 filterRecords();currentPage=Math.floor(st.first/PAGE_SIZE);renderRecordPage();
 if(st.registryVisible)showRegistry();else hideRegistry();
 history.replaceState(null,'',st.hash||location.pathname+location.search);
 document.dispatchEvent(new CustomEvent('dt-restore-reading',{detail:st}));
 updateNavigation();
 requestAnimationFrame(()=>{if(st.focus?.isConnected&&!st.focus.closest('[hidden]'))st.focus.focus({preventScroll:true});window.scrollTo({top:st.scroll,behavior:'instant'});});
});
window.addEventListener('resize',()=>{const size=registryPageSize();if(size!==PAGE_SIZE){const first=currentPage*PAGE_SIZE;PAGE_SIZE=size;currentPage=Math.floor(first/PAGE_SIZE);renderRecordPage();}});

/* Les mêmes informations institutionnelles que sur le site principal, sans activer de formulaires. */
const territoryYear=document.getElementById('territory-year');
if(territoryYear)territoryYear.textContent=new Date().getFullYear();
const dialogTriggers=document.querySelectorAll('[data-territory-dialog]');
for(const trigger of dialogTriggers){
  const dialog=document.getElementById(trigger.dataset.territoryDialog);
  if(!dialog)continue;
  trigger.setAttribute('aria-haspopup','dialog');
  trigger.setAttribute('aria-controls',dialog.id);
  trigger.addEventListener('click',()=>{
    if(dialog.open)return;
    if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');
  });
  const close=()=>{if(typeof dialog.close==='function')dialog.close();else dialog.removeAttribute('open');trigger.focus({preventScroll:true});};
  dialog.querySelector('.dialog-close')?.addEventListener('click',close);
  dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)close();});
  dialog.addEventListener('close',()=>trigger.focus({preventScroll:true}));
}
for(const button of document.querySelectorAll('[data-share-record]')){
  button.addEventListener('click',async()=>{
    const url=new URL((document.documentElement.lang==='en'?'/en/territoires/':'/territoires/')+'#fiche-'+encodeURIComponent(button.dataset.shareRecord),location.origin).href;
    const status=button.parentElement.querySelector('.t-record-share-status');
    try{await navigator.clipboard.writeText(url);status.textContent='Lien de la fiche copié.';}
    catch{status.textContent='Lien à copier : '+url;}
  });
}


