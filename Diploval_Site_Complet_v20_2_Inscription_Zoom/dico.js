(() => {
  'use strict';
  const input = document.getElementById('dico-search');
  if (!input) return;
  const groups = [...document.querySelectorAll('[data-dico-group]')];
  const entries = [...document.querySelectorAll('.dv-dico-entry')];
  const count = document.getElementById('dico-count');
  const empty = document.getElementById('dico-empty');
  const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('fr').trim();
  const english=document.documentElement.lang==='en';
  const initial=new URLSearchParams(location.search).get('q');
  if(initial!==null)input.value=initial;
  function update() {
    const q = normalize(input.value);
    let visible = 0;
    for (const item of entries) {
      const ok = !q || normalize(item.dataset.dicoSearch).includes(q);
      item.hidden = !ok;
      if (ok) visible++;
    }
    for (const group of groups) group.hidden = !group.querySelector('.dv-dico-entry:not([hidden])');
    if (count) count.textContent = english ? visible+' definition'+(visible===1?'':'s')+' available' : visible + ' définition' + (visible > 1 ? 's' : '') + ' disponible' + (visible > 1 ? 's' : '');
    if (empty) empty.hidden = visible !== 0;
  }
  input.addEventListener('input', ()=>{const url=new URL(location.href);if(input.value.trim())url.searchParams.set('q',input.value);else url.searchParams.delete('q');history.replaceState(null,'',url);update();});
  update();
})();