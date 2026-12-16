'use strict';
const select=document.getElementById('region-choice');
const category=document.getElementById('category-choice');
const edition=document.getElementById('edition-choice');
const title=document.getElementById('region-title');
const message=document.getElementById('region-message');
const regions=Array.from(document.querySelectorAll('.map-region'));
const records=Array.from(document.querySelectorAll('.t-record'));
const markers=Array.from(document.querySelectorAll('.t-map-marker'));
const empty=document.getElementById('no-territory-records');
function filterRecords(){
  const code=select.value;
  title.textContent=select.selectedOptions[0].textContent;
  const matches=d=> (!code||d.regionCode===code)&&(!category.value||d.category===category.value)&&(!edition.value||d.publicationDate===edition.value);
  for(const node of [...records,...markers])node.toggleAttribute('hidden',!matches(node.dataset));
  const count=records.filter(node=>!node.hidden).length;
  message.textContent=count? count+' fiche'+(count===1?'':'s')+' documentée'+(count===1?'':'s')+' — cliquez sur un point ou consultez le registre.':'Aucune fiche pour cette sélection.';
  empty.hidden=count!==0;
  regions.forEach(region=>region.setAttribute('aria-pressed',String(region.dataset.region===code)));
}
function setRegion(code){
  if(!Array.from(select.options).some(o=>o.value===code))return;
  select.value=code;filterRecords();
}
for(const input of [select,category,edition])input.addEventListener('change',filterRecords);
regions.forEach(region=>{
  region.addEventListener('click',()=>setRegion(region.dataset.region));
  region.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();setRegion(region.dataset.region);}});
});
function openRecord(marker){
  const record=document.getElementById('fiche-'+marker.dataset.entry);
  if(!record||record.hidden)return;
  record.querySelector('details').open=true;
  record.focus({preventScroll:true});
  record.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
}
markers.forEach(marker=>{
  marker.addEventListener('click',event=>{event.stopPropagation();openRecord(marker);});
  marker.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();openRecord(marker);}});
});
filterRecords();
const navigation=Array.from(document.querySelectorAll('.t-nav a'));
function updateNavigation(){
  const hash=location.hash||'#accueil';
  navigation.forEach(link=>{
    if(link.getAttribute('href')===hash)link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('hashchange',updateNavigation);
updateNavigation();
