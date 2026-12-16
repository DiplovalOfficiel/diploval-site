'use strict';
const select=document.getElementById('region-choice');
const title=document.getElementById('region-title');
const message=document.getElementById('region-message');
const regions=Array.from(document.querySelectorAll('.map-region'));
function setRegion(code){
  const option=Array.from(select.options).find(o=>o.value===code);
  if(!option)return;
  select.value=code;
  title.textContent=option.textContent;
  message.textContent=code?'Aucune fiche locale validée n’est encore publiée pour ce territoire. Le registre est en cours de constitution.':'Le registre territorial est en cours de constitution. Aucune fiche locale n’est encore publiée dans cet espace.';
  regions.forEach(region=>region.setAttribute('aria-pressed',String(region.dataset.region===code)));
}
select.addEventListener('change',()=>setRegion(select.value));
regions.forEach(region=>{
  region.addEventListener('click',()=>setRegion(region.dataset.region));
  region.addEventListener('keydown',event=>{
    if(event.key==='Enter'||event.key===' '){event.preventDefault();setRegion(region.dataset.region);}
  });
});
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
