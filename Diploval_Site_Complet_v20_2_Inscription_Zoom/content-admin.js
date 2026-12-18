(() => {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
  const attr = value => esc(value).replace(/`/g,'&#96;');
  const slugify = (value, maxLength = 80) => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,maxLength);
  const textParagraphs = value => String(value || '').split(/\n\s*\n/).filter(Boolean).map(p => `<p>${esc(p).replace(/\n/g,'<br>')}</p>`).join('');
  const normalizePath = value => value ? (/^assets\//.test(String(value)) ? '/'+value : String(value)) : '';
  const monthNames = ['JAN.','FÉV.','MARS','AVR.','MAI','JUIN','JUIL.','AOÛT','SEP.','OCT.','NOV.','DÉC.'];
  const dateKey = (d)=>{
  const raw=String(d??'').trim();
  const fr=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(raw);
  const iso=fr?`${fr[3]}-${fr[2]}-${fr[1]}`:raw.slice(0,10);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(iso))return '';
  const parsed=new Date(`${iso}T12:00:00Z`);
  return Number.isNaN(parsed.getTime())||parsed.toISOString().slice(0,10)!==iso?'':iso;
};
  const formatDate = d => { if(!d) return ''; const k=dateKey(d); const x=new Date(`${k}T12:00:00`); return Number.isNaN(x.getTime()) ? String(d) : new Intl.DateTimeFormat('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(x); };
  const formatDateTime = d => { if(!d) return ''; const x=new Date(d); if(Number.isNaN(x.getTime())) return String(d); return new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Paris'}).format(x); };
  const parisToday = () => { const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).reduce((a,x)=>{if(x.type!=='literal')a[x.type]=x.value;return a},{}); return `${parts.year}-${parts.month}-${parts.day}`; };
  const timeLabel = (start,end) => [start,end].filter(Boolean).join(end ? ' — ' : '');
  const scopeClass = s => ({territorial:'scope-territorial',national:'scope-national',europe:'scope-europe',international:'scope-international',multi:'scope-multi'}[s] || 'scope-multi');
  const defaultCover = 'assets/diploval-partage.jpg';
  let publications = [];
  let dynamicActive = null;

  async function getJSON(path, fallback={}) { try { const r=await fetch(path.startsWith('content/')?'/'+path:path,{cache:'no-store'}); if(!r.ok) throw new Error(r.status); return await r.json(); } catch(e){ console.warn('Diploval admin content:',path,e); return fallback; } }

  function publicationId(p){ return p.id || slugify(p.title); }
  function renderFeatured(){
    const host=document.querySelector('#admin-featured-publications'); if(!host) return;
    const visible=publications.filter(p=>p.visible!==false && p.pdf && !['Brouillon','Archivé'].includes(p.status));
    const featured=visible.filter(p=>p.featured).slice(0,4); const chosen=(featured.length ? featured : visible.slice(0,4)); if(!chosen.length) return;
    host.innerHTML=chosen.map(p=>{const id=publicationId(p), cover=p.cover||defaultCover; return `<article class="work-card reveal visible${p.participation_enabled?' has-participation':''}"><a href="/publications/${encodeURIComponent(id)}/" aria-label="Ouvrir la fiche ${attr(p.title)}" class="work-open admin-work-open" data-admin-work="${attr(id)}"><img alt="Image de présentation : ${attr(p.title)}" src="${attr(normalizePath(cover))}" loading="lazy" decoding="async"/><span class="work-badges"><span class="work-tag">${esc(p.type||'Publication')}</span><span class="work-scope ${scopeClass(p.scope_filter)}">${esc(p.scope||'Multi-échelles')}</span>${p.participation_enabled?`<span class="work-participation">${esc(p.participation_status||'Contribution ouverte')}</span>`:''}</span><span class="work-body"><strong>${esc(p.title)}</strong><small>${esc(p.short_summary||p.summary||'')}</small><span class="work-meta"><span class="work-state">${esc(p.status||'')}</span><span>${esc(p.meta||p.version||p.date_label||'')}</span></span><i aria-hidden="true">→</i></span></a></article>`}).join('');
    const total=document.querySelector('#work-total'), current=document.querySelector('#work-current'), dots=document.querySelector('#work-dots'), prev=document.querySelector('#work-prev'), next=document.querySelector('#work-next');
    const cards=Array.from(host.querySelectorAll('.work-card')); if(total) total.textContent=String(cards.length); if(current) current.textContent='1'; if(dots){dots.innerHTML='';cards.forEach((_,i)=>{const s=document.createElement('span');s.classList.toggle('is-active',i===0);dots.appendChild(s);});}
    let idx=0; const update=()=>{const center=host.scrollLeft+host.clientWidth/2;idx=cards.reduce((best,c,i)=>Math.abs((c.offsetLeft+c.offsetWidth/2)-center)<Math.abs((cards[best].offsetLeft+cards[best].offsetWidth/2)-center)?i:best,0);if(current)current.textContent=String(idx+1);if(dots)Array.from(dots.children).forEach((d,i)=>d.classList.toggle('is-active',i===idx));if(prev)prev.disabled=idx===0;if(next)next.disabled=idx===cards.length-1;};
    if(prev) prev.addEventListener('click',()=>cards[Math.max(0,idx-1)]?.scrollIntoView({behavior:'smooth',block:'nearest',inline:'center'})); if(next) next.addEventListener('click',()=>cards[Math.min(cards.length-1,idx+1)]?.scrollIntoView({behavior:'smooth',block:'nearest',inline:'center'})); host.addEventListener('scroll',()=>requestAnimationFrame(update),{passive:true}); update();
  }
  function renderLibrary(){
    const host=document.querySelector('#publication-list'); if(!host) return;
    const visible=publications.filter(p=>p.visible!==false && p.pdf && !['Brouillon','Archivé'].includes(p.status));
    host.innerHTML=visible.map(p=>{const id=publicationId(p),cover=p.cover||'';return `<a href="/publications/${encodeURIComponent(id)}/" class="publication-result library-open admin-work-open${cover?' has-cover':''}" data-scope="${attr(p.scope_filter||'multi')}" data-search="${attr([p.keywords,p.title,p.summary,p.details,p.scope,p.type].filter(Boolean).join(' '))}" data-type="${attr(p.type_filter||'note')}" data-admin-work="${attr(id)}">${cover?`<span class="publication-result-thumb"><img src="${attr(normalizePath(cover))}" alt="" loading="lazy"></span>`:''}<span class="publication-result-copy"><small>${esc(p.type||'Publication')}</small><strong>${esc(p.title)}</strong><em>${esc(p.meta||p.date_label||p.version||'')}</em>${p.participation_enabled?`<b class="publication-participation">${esc(p.participation_status||'Contribution ouverte')}</b>`:''}</span><span class="scope-label ${scopeClass(p.scope_filter)}">${esc(p.scope||'Multi-échelles')}</span><span aria-hidden="true" class="publication-result-arrow">→</span></a>`}).join('')+'<p class="publication-empty" hidden id="publication-empty">Aucun document ne correspond à cette recherche. Essayez un autre mot-clé ou effacez les filtres.</p>';
    setupPublicationFilters();
  }
  function openPublication(id){
    const p=publications.find(x=>publicationId(x)===id); if(!p||p.visible===false||!p.pdf||['Brouillon','Archivé'].includes(p.status)) return; dynamicActive=p;
    const dialog=document.querySelector('#work-dialog'); if(!dialog) return;
    const q=s=>dialog.querySelector(s); if(q('#dialog-type'))q('#dialog-type').textContent=p.type||'Publication'; if(q('#dialog-title'))q('#dialog-title').textContent=p.title||'';
    if(q('#dialog-body'))q('#dialog-body').innerHTML=(p.cover?`<img class="dialog-admin-cover" src="${attr(normalizePath(p.cover))}" alt="Image de présentation : ${attr(p.title)}" loading="lazy" decoding="async">`:'')+`<p class="dialog-summary-lead">${esc(p.summary||p.short_summary||'')}</p>${textParagraphs(p.details)}`;
    if(q('#dialog-meta')) q('#dialog-meta').innerHTML=[p.status,p.version,p.date_label,p.scope?`Échelle : ${p.scope}`:null,p.format].filter(Boolean).map(x=>`<span>${esc(x)}</span>`).join('');
    // La fiche de publication contient le lecteur PDF intégré, la fenêtre d’accueil ne doit pas le contourner.
    const pdf=q('#dialog-pdf');
    if(pdf){
      pdf.hidden=!p.pdf;
      if(p.pdf){
        pdf.href=/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent||'')?normalizePath(p.pdf):'/publications/'+encodeURIComponent(id)+'/#lecteur-pdf';
        if(/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent||'')){pdf.target='_blank';pdf.rel='noopener';}
        pdf.textContent=p.embed_pdf===false?'Voir la fiche du document':'Lire le PDF sur le site';
        pdf.setAttribute('aria-label','Consulter le document sur Diploval : '+p.title);
        if(!/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent||''))pdf.removeAttribute('target');
      }else pdf.removeAttribute('href');
    }
    const download=q('#dialog-download');
    if(download){
      download.hidden=!p.pdf;
      if(p.pdf){download.href=normalizePath(p.pdf);download.download='';download.setAttribute('aria-label','Télécharger le PDF : '+p.title)}
      else download.removeAttribute('href');
    }
    const action=q('#dialog-action'); if(action) action.href=`mailto:contact@diploval.fr?subject=${encodeURIComponent('À propos du document — '+p.title)}`;
    const participate=q('#dialog-participate'); if(participate){if(p.participation_enabled&&p.participation_url){participate.hidden=false;participate.href=normalizePath(p.participation_url);participate.textContent=p.participation_status||'Contribuer à cette version →'}else{participate.hidden=true;participate.removeAttribute('href')}}
    if(typeof dialog.showModal==='function')dialog.showModal(); else dialog.setAttribute('open',''); document.body.classList.add('modal-open');
    try{const u=new URL(location.href);u.searchParams.set('publication',id);u.hash='travaux';history.replaceState({},'',u)}catch{}
    updateDynamicShare(p,id);
  }
  function updateDynamicShare(p,id){const url=new URL('/publications/'+encodeURIComponent(id)+'/',location.origin).toString(),title=`${p.title} — Diploval`,excerpt=(p.summary||p.short_summary||'').slice(0,240);const map={facebook:`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,bluesky:`https://bsky.app/intent/compose?text=${encodeURIComponent(title+'\n'+url)}`,linkedin:`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,email:`mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(excerpt+'\n\n'+url)}`};Object.entries(map).forEach(([k,v])=>{const e=document.querySelector('#share-'+k);if(e)e.href=v});}
  function setupDynamicShare(){const native=document.querySelector('#share-native'),copy=document.querySelector('#share-copy'),status=document.querySelector('#share-status'); if(native)native.addEventListener('click',async e=>{if(!dynamicActive)return;const id=publicationId(dynamicActive);const url=new URL('/publications/'+encodeURIComponent(id)+'/',location.origin).toString();try{if(navigator.share)await navigator.share({title:dynamicActive.title,text:dynamicActive.summary||'',url});else await navigator.clipboard.writeText(url)}catch{}});if(copy)copy.addEventListener('click',async()=>{if(!dynamicActive)return;const url=new URL('/publications/'+encodeURIComponent(publicationId(dynamicActive))+'/',location.origin).toString();try{await navigator.clipboard.writeText(url);if(status)status.textContent='Lien de la publication copié.'}catch{if(status)status.textContent=url}})}
  function setupPublicationFilters(){
    const search=document.querySelector('#publication-search'),type=document.querySelector('#publication-type'),scopes=Array.from(document.querySelectorAll('[data-publication-scope]')),count=document.querySelector('#publication-count'),empty=document.querySelector('#publication-empty'),reset=document.querySelector('#publication-reset'),more=document.querySelector('#publication-load-more'); let scope='all',limit=3; const norm=v=>(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
    const update=()=>{const items=Array.from(document.querySelectorAll('#publication-list .publication-result'));const q=norm(search?.value),t=type?.value||'all',active=Boolean(q)||t!=='all'||scope!=='all';let matches=0,shown=0,consult=0;items.forEach(item=>{const okq=!q||norm(`${item.dataset.search||''} ${item.textContent}`).includes(q),okt=t==='all'||item.dataset.type===t,oks=scope==='all'||item.dataset.scope===scope,ok=okq&&okt&&oks;if(ok){matches++;const p=publications.find(x=>publicationId(x)===item.dataset.adminWork);if(p?.pdf)consult++;}const show=ok&&(active||matches<=limit);item.hidden=!show;if(show)shown++;});if(count)count.textContent=active?`${matches} travail${matches>1?'aux':''} trouvé${matches>1?'s':''} · ${consult} publication${consult>1?'s':''} consultable${consult>1?'s':''}`:`${matches} travaux référencés · ${consult} publications consultables${shown<matches?` · ${shown} affichés`:''}`;if(empty)empty.hidden=matches!==0;if(more){const rem=Math.max(0,matches-shown);more.hidden=active||rem===0;more.textContent=`Voir ${Math.min(3,rem)} publication${Math.min(3,rem)>1?'s':''} de plus`;}};
    search?.addEventListener('input',update);type?.addEventListener('change',update);scopes.forEach(b=>b.addEventListener('click',()=>{scope=b.dataset.publicationScope;scopes.forEach(x=>{const on=x===b;x.classList.toggle('is-active',on);x.setAttribute('aria-pressed',String(on))});update()}));more?.addEventListener('click',()=>{limit+=3;update()});reset?.addEventListener('click',()=>{if(search)search.value='';if(type)type.value='all';scope='all';limit=3;scopes.forEach(b=>{const on=b.dataset.publicationScope==='all';b.classList.toggle('is-active',on);b.setAttribute('aria-pressed',String(on))});update()});update();
  }
  function renderDossiers(data){const host=document.querySelector('#admin-ongoing-grid');if(!host)return;const list=(data.dossiers||[]).filter(d=>d.visible!==false&&['en_cours','finalisation'].includes(d.status));const shortcut=document.querySelector('[data-ongoing-shortcut]');if(shortcut)shortcut.hidden=!list.length;if(shortcut&&list.length){shortcut.querySelector('.now-item__value').textContent=String(list.length);shortcut.querySelector('small').textContent=list.map(d=>d.title).join(' · ')}if(!list.length){host.closest('.ongoing-v206')?.setAttribute('hidden','');return}host.closest('.ongoing-v206')?.removeAttribute('hidden');host.innerHTML=list.map((d,i)=>`<article class="ongoing-v206__card" id="dossier-${window.DiplovalNews.id(d)}">${d.cover?`<img class="ongoing-v206__media" src="${attr(normalizePath(d.cover))}" alt="Image de présentation : ${attr(d.title)}" loading="lazy">`:''}<div class="ongoing-v206__cardtop"><span class="ongoing-v206__status"><span aria-hidden="true"></span>${d.status==='finalisation'?'En finalisation':'En cours'}</span><span class="ongoing-v206__scope">${esc(d.scope||'')}</span></div><span class="ongoing-v206__number" aria-hidden="true">${String(i+1).padStart(2,'0')}</span><h4>${esc(d.title)}</h4><p>${esc(d.summary||'')}</p><div class="ongoing-v206__foot"><span>${d.status==='finalisation'?'Finalisation en cours':'Instruction en cours'}</span><span>Publication à venir</span></div></article>`).join('')}
  function eventPlace(e){if(e.mode==='online')return ['En ligne',e.platform].filter(Boolean).join(' · ');if(e.mode==='hybrid')return ['Hybride',e.city||e.venue,e.platform].filter(Boolean).join(' · ');return [e.venue,e.city].filter(Boolean).join(' · ')||'Sur place'}
  function registrationButton(e){if(e.access!=='Sur inscription'&&!e.registration)return '';if(e.online_url&&!e.registration)return `<a class="button button-ghost-light agenda-register-button" href="${attr(e.online_url)}" target="_blank" rel="noopener noreferrer">S’inscrire →</a>`;if(e.registration)return `<button class="button button-ghost-light agenda-register-button admin-registration-open" type="button" data-admin-event="${attr(e.title)}">S’inscrire →</button>`;return ''}
  function renderAgenda(data){
    const host=document.querySelector('#admin-agenda-next'),more=document.querySelector('#admin-agenda-more'),pastWrap=document.querySelector('#admin-agenda-past'),pastGrid=document.querySelector('#admin-agenda-past-grid');
    if(!host)return;
    const today=parisToday();
    const visible=(data.events||[]).filter(e=>e.visible!==false);
    const upcoming=visible.filter(e=>e.status!=='termine'&&e.status!=='annule'&&dateKey(e.date)>=today).sort((a,b)=>dateKey(a.date).localeCompare(dateKey(b.date)));
    const past=visible.filter(e=>e.status==='termine'||e.status==='annule'||dateKey(e.date)<today).sort((a,b)=>dateKey(b.date).localeCompare(dateKey(a.date))).slice(0,6);
    // Ouvrir l’agenda tant qu’un rendez-vous est à venir ou date de quatre jours au plus.
    // Calcul en jours calendaires à Paris, indépendant des changements d’heure.
    const recentLimit=new Date(`${today}T12:00:00Z`);
    recentLimit.setUTCDate(recentLimit.getUTCDate()-4);
    const recentKey=recentLimit.toISOString().slice(0,10);
    const hasRecent=visible.some(e=>e.status!=='annule'&&dateKey(e.date)>=recentKey&&dateKey(e.date)<=today);
    const agendaDetails=host.closest('details.home-collapse');
    if(agendaDetails&&(upcoming.length||hasRecent)) agendaDetails.open=true;
    if(!upcoming.length){host.hidden=true;if(more)more.hidden=true}else{
      const e=upcoming[0],k=dateKey(e.date),d=new Date(`${k}T12:00:00`),day=String(d.getDate()).padStart(2,'0'),month=monthNames[d.getMonth()]||'',year=d.getFullYear(),tl=timeLabel(e.start_time,e.end_time),place=eventPlace(e);
      host.hidden=false;host.setAttribute('aria-label',`Prochain rendez-vous Diploval : ${e.title} le ${formatDate(e.date)}`);host.innerHTML=`<span class="agenda-next-kicker">Prochain rendez-vous</span><div class="agenda-next-date"><strong>${day}</strong><span>${month}<br>${year}</span></div><div class="agenda-next-copy"><small>${esc([formatDate(e.date),tl,place].filter(Boolean).join(' · '))}</small><h3>${esc(e.title)}</h3><p>${esc(e.summary||'')}${e.mode!=='online'&&(e.address||e.city)?`<br><strong>${esc([e.venue,e.address,e.city].filter(Boolean).join(' · '))}</strong>`:''}</p>${registrationButton(e)}</div><span class="agenda-next-status">${esc(e.access||'')}</span>`;
      if(more){const rest=upcoming.slice(1);more.hidden=!rest.length;more.innerHTML=rest.length?`<div class="agenda-more-grid">${rest.map(x=>`<article class="agenda-mini"><small>${esc(formatDate(x.date))}${x.start_time?' · '+esc(timeLabel(x.start_time,x.end_time)):''}</small><h3>${esc(x.title)}</h3><p>${esc(eventPlace(x))} · ${esc(x.access||'')}</p><div class="agenda-mini-actions">${registrationButton(x)}</div></article>`).join('')}</div>`:''}
    }
    if(pastWrap&&pastGrid){pastWrap.hidden=!past.length;pastGrid.innerHTML=past.map(e=>`<article class="agenda-past-card"><small>${esc(formatDate(e.date))}</small><h4>${esc(e.title)}</h4><p>${esc(e.category||'Rendez-vous')}${e.status==='annule'?' · Annulé':''}</p></article>`).join('')}
  }
  function openRegistration(e){const dialog=document.querySelector('#registration-dialog');if(!dialog)return;const title=dialog.querySelector('#registration-title'),lead=dialog.querySelector('#registration-event-lead'),field=dialog.querySelector('#registration-event-field');if(title)title.textContent=`S’inscrire — ${e.title}`;const detail=[formatDate(e.date),timeLabel(e.start_time,e.end_time),eventPlace(e)].filter(Boolean).join(' · ');if(lead)lead.innerHTML=`<strong>${esc(detail)}.</strong> Laissez simplement vos coordonnées ; les informations pratiques vous seront adressées avant le rendez-vous.`;if(field)field.value=`${e.title} — ${detail}`;if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');document.body.classList.add('modal-open')}
  function setupRegistrationEvents(events){document.addEventListener('click',ev=>{const b=ev.target.closest('.admin-registration-open');if(!b)return;const e=events.find(x=>x.title===b.dataset.adminEvent);if(e)openRegistration(e)})}

  function pointSlug(p){return p.slug||slugify(p.title)}
  const hasPointLevel = level => ['1','2','3'].includes(String(level));
  const levelMeta = level => ({'3':{label:'Niveau 3',name:'Surveillance active'},'2':{label:'Niveau 2',name:'Vigilance renforcée'},'1':{label:'Niveau 1 · Code One',name:'Seuil critique'}}[String(level)]||null);
  function renderStrategicWatch(data,registry,analyses,worldHistory){
    const section=document.querySelector('#strategic-watch'),host=document.querySelector('#strategic-watch-items');
    if(!section||!host)return;
    const rank={'1':3,'2':2,'3':1};
    const dossiers=Array.isArray(registry?.dossiers)?registry.dossiers:[];
    const count=document.querySelector('#strategic-watch-count');
    if(count&&dossiers.length)count.textContent=dossiers.length+' dossiers · Conflits, tensions internationales et processus de paix';
    const byId=new Map(dossiers.map(d=>[d.id,d]));
    const regionalIds=new Map([['russie-ukraine-negociations-cessez-le-feu-et-risque-d-escalade','EUR-01'],['proche-orient-israel-palestine-iran-escalade-regionale','MOR-01']]);
    const latestById=new Map();
    for(const e of (Array.isArray(worldHistory?.events)?worldHistory.events:[])){if(e.type==='correction'||!e.dossier_id||typeof e.published_at!=='string')continue;const ms=Date.parse(e.published_at);if(!Number.isFinite(ms))continue;if(!latestById.has(e.dossier_id)||ms>latestById.get(e.dossier_id).ms)latestById.set(e.dossier_id,{ms,date:e.published_at})}
    const individual=(Array.isArray(analyses?.analyses)?analyses.analyses:[]).filter(a=>hasPointLevel(a.level)&&a.validated_on&&byId.has(a.id)&&a.id!=='EUR-01'&&(!byId.get(a.id).related_public_followup||a.independent_assessment===true&&a.scope)).map(a=>({title:byId.get(a.id).title,level:a.level,summary:a.summary,last_update:latestById.get(a.id)?.date||'',level_validated_on:a.validated_on,worldId:a.id}));
    const validated=[...(data.points||[]),...individual]
      .filter(p=>p.visible!==false&&p.show_home!==false&&!['clos','archive'].includes(p.status)&&hasPointLevel(p.level))
      .sort((a,b)=>(rank[String(b.level)]||0)-(rank[String(a.level)]||0)||String(b.last_update||b.opened_at||'').localeCompare(String(a.last_update||a.opened_at||'')))
      ;
    const critical=validated.filter(p=>String(p.level)==='1');
    const list=critical.length?critical:validated.slice(0,3);
    section.hidden=false;
    if(!list.length){host.innerHTML='';return}
    host.innerHTML=list.map(p=>{
      const m=levelMeta(p.level),worldId=p.worldId||regionalIds.get(pointSlug(p)),href=!p.worldId&&worldId==='MOR-01'?'/points-information/'+encodeURIComponent(pointSlug(p))+'/':worldId?'/points-information/monde#ww-'+encodeURIComponent(worldId):'/points-information/'+encodeURIComponent(pointSlug(p))+'/';
      const summary=String(p.summary||'').replace(/\s+/g,' ').trim();
      const short=summary.length>165?summary.slice(0,162).replace(/\s+\S*$/,'')+'…':summary;
      const displayDate=v=>{const m=String(v||'').match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/);if(m)return m[3]+'/'+m[2]+'/'+m[1]+(m[4]?' à '+m[4]+':'+m[5]:'');return formatDateTime(v)};
      const meta=p.last_update?'Dernière actualité : '+displayDate(p.last_update):p.level_validated_on?'Niveau validé le '+displayDate(p.level_validated_on):'Suivi en cours';
      const levelDate=p.level_validated_on&&p.last_update?'Niveau validé le '+displayDate(p.level_validated_on):'';
      return '<article class="strategic-watch__item strategic-watch__item-'+attr(p.level)+'">'
        +'<a href="'+href+'" class="strategic-watch__main" aria-label="Ouvrir le suivi : '+attr(p.title)+'">'
        +'<span class="strategic-watch__signal" aria-hidden="true"></span>'
        +'<span class="strategic-watch__level"><b>'+esc(m.label)+'</b><em>'+esc(m.name)+'</em></span>'
        +'<span class="strategic-watch__copy"><strong>'+esc(p.title)+'</strong><small>'+esc(short)+'</small></span>'
        +'<span class="strategic-watch__meta">'+esc(meta)+(levelDate?'<br><small>'+esc(levelDate)+'</small>':'')+'</span>'
        +'<span class="strategic-watch__arrow" aria-hidden="true">→</span>'
        +'</a></article>';
    }).join('');
  }

  function renderPointsHome(data){
    const section=document.querySelector('#points-information'),host=document.querySelector('#admin-points-home'); if(!section||!host)return;
    const list=(data.points||[]).filter(p=>p.visible!==false&&p.show_home!==false&&!['clos','archive'].includes(p.status)).sort((a,b)=>String(b.last_update||b.opened_at||'').localeCompare(String(a.last_update||a.opened_at||''))).slice(0,3);
    section.hidden=!list.length;if(!list.length){host.innerHTML='';return}
    host.innerHTML=list.map(p=>{const m=levelMeta(p.level),updates=(p.updates||[]).slice().sort((a,b)=>String(b.datetime||'').localeCompare(String(a.datetime||''))).slice(0,6);const href=`/points-information/${encodeURIComponent(pointSlug(p))}/`;const levelBadge=hasPointLevel(p.level)&&m?`<span class="point-level point-level-${attr(p.level)}"><b>${esc(m.label)}</b>${m.name?`<em>${esc(m.name)}</em>`:''}</span>`:'';return `<article class="point-home-card reveal"><header><div><small>${esc(p.category||'Point d’information')}</small><h3>${esc(p.title)}</h3></div>${levelBadge}</header><p class="point-summary">${esc(p.summary||'')}</p><div class="point-home-meta"><span>${esc(p.status==='stabilise'?'Stabilisé':'Suivi en cours')}</span>${p.last_update?`<span>Mis à jour ${esc(formatDateTime(p.last_update))}</span>`:''}</div>${updates.length?`<div class="point-update-scroll" tabindex="0" aria-label="Dernières mises à jour">${updates.map(u=>`<div class="point-update-line"><time>${esc(formatDateTime(u.datetime))}</time><p>${esc(u.title||u.body||'')}</p></div>`).join('')}</div>`:''}<a class="point-open" href="${href}">Ouvrir le suivi complet →</a></article>`}).join('');
  }
  // Decap peut enregistrer ses dates en JJ/MM/AAAA : normaliser avant comparaison.
  // Les anciennes valeurs ISO8601 restent acceptées.
  function noticeDateKey(value){
    if(value===undefined||value===null||String(value).trim()==='')return '';
    const raw=String(value).trim();
    const iso=raw.match(/^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/);
    const fr=raw.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if(!iso&&!fr)return null;
    const year=Number(iso?iso[1]:fr[3]),month=Number(iso?iso[2]:fr[2]),day=Number(iso?iso[3]:fr[1]);
    if(year<2000||year>2100||month<1||month>12||day<1||day>31)return null;
    const key=String(year).padStart(4,'0')+'-'+String(month).padStart(2,'0')+'-'+String(day).padStart(2,'0');
    return new Date(Date.UTC(year,month-1,day)).toISOString().slice(0,10)===key?key:null;
  }
  function noticeLink(value){
    const raw=String(value||'').trim();
    if(!raw||/[\x00-\x1F]/.test(raw))return '';
    if(raw.startsWith('/')&&!raw.startsWith('//'))return raw;
    if(/^https:\/\//i.test(raw)){
      try{return new URL(raw).href}catch{return ''}
    }
    return '';
  }
  function renderSiteNotice(data){
    const el=document.querySelector('#site-notice'),cfg=data?.temporary_notice;
    if(!el)return;
    el.hidden=true;
    if(!cfg||cfg.enabled!==true)return;
    const message=String(cfg.text||'').trim();
    if(!message)return;
    const today=parisToday(),start=noticeDateKey(cfg.start_date),end=noticeDateKey(cfg.end_date);
    if(start===null||end===null||(start&&end&&start>end)
       ||(start&&today<start)||(end&&today>end))return;
    const label=el.querySelector('#site-notice-label'),text=el.querySelector('#site-notice-text'),link=el.querySelector('#site-notice-link');
    if(label)label.textContent=(String(cfg.label||'Information').trim()||'Information')+' :';
    if(text)text.textContent=message;
    if(link){
      const url=noticeLink(cfg.link);
      if(url){link.href=url;link.textContent=(String(cfg.link_label||'En savoir plus').trim()||'En savoir plus')+' →';link.hidden=false}
      else{link.hidden=true;link.removeAttribute('href')}
    }
    el.hidden=false;
  }

  function communiqueId(c){return c.id||slugify(c.title,100)}
  function communiqueTypeLabel(t){return t==='presidence'?'Présidence de Diploval':'Diploval · Institutionnel'}
  function renderCommuniquesHome(data){
    const section=document.querySelector('#communiques-home'),host=document.querySelector('#admin-communiques-home');
    if(!section||!host)return;
    const list=(data.communiques||[]).filter(c=>c.visible!==false&&c.show_home!==false&&c.status!=='Brouillon').sort((a,b)=>dateKey(b.date).localeCompare(dateKey(a.date))).slice(0,3);
    section.hidden=!list.length;
    if(!list.length){host.innerHTML='';return}
    host.innerHTML=list.map(c=>{const id=communiqueId(c),kind=c.type==='presidence'?'presidence':'institutionnel';return `<a class="communique-mini" data-kind="${kind}" href="/communiques/${encodeURIComponent(id)}/"><small>${esc(communiqueTypeLabel(c.type))}</small><strong>${esc(c.title)}</strong><span>${esc(formatDate(c.date))}${c.scope?' · '+esc(c.scope):''}</span></a>`}).join('');
  }

  function articleId(a){return a.id||String(a.title||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,100).replace(/-$/,'');}
  function renderArticles(data){
    const section=document.querySelector('#actualites'),host=document.querySelector('#admin-articles-list');if(!section||!host)return;
    const list=(data.articles||[]).filter(a=>window.DiplovalNews.isPublic(a)).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));section.hidden=!list.length;
    host.innerHTML=list.map(a=>{const href='/actualites/'+encodeURIComponent(articleId(a))+'/',intro=String(a.intro||'').replace(/\s+/g,' ').trim(),excerpt=intro.length>280?intro.slice(0,280).replace(/\s+\S*$/,'')+'…':intro;return `<article class="actualite-card">${a.cover?`<a href="${href}" aria-label="Lire ${attr(a.title)}"><img src="${attr(a.cover)}" alt="${attr(a.cover_alt===undefined?a.title:a.cover_alt)}" loading="lazy"></a>`:''}<div class="actualite-card-body"><small>${esc(window.DiplovalNews.category(a))}</small><time class="actualite-date">${esc(formatDate(a.date))}</time><h3><a href="${href}">${esc(a.title)}</a></h3><p>${esc(excerpt)}</p><a class="article-read" href="${href}">Lire l’actualité →</a></div></article>`}).join('');
    // Lien "Voir toutes" présent uniquement s'il existe plus de deux actualités.
    const more=section.querySelector('.home-news-more');
    if(more){more.hidden=list.length<=2;if(more.hidden)more.open=false;}
  }
  function renderPodcasts(data){const host=document.querySelector('#admin-podcast-episodes');if(!host)return;const list=(data.episodes||[]).filter(e=>e.visible!==false).sort((a,b)=>(Number(b.number)||0)-(Number(a.number)||0));if(!list.length)return;host.innerHTML=list.map(e=>`<article class="podcast-upcoming podcast-admin-episode">${e.cover?`<img src="${attr(e.cover)}" alt="Pochette : ${attr(e.title)}" loading="lazy">`:''}<div class="podcast-episode-number"><span>${esc(e.date?formatDate(e.date):'Épisode')}</span><strong>${String(e.number||'').padStart(2,'0')}</strong></div><div class="podcast-episode-copy"><small>${esc(e.format||'Les Voix du Vivant')}${e.duration?' · '+esc(e.duration):''}</small><h3>${esc(e.title)}</h3><p>${esc(e.summary||'')}</p>${e.audio?`<audio controls preload="metadata" src="${attr(e.audio)}"></audio>`:''}${e.transcript?`<details><summary>Lire la transcription</summary><div>${textParagraphs(e.transcript)}</div></details>`:''}</div></article>`).join('')}
  async function init(){const [pub,dos,agenda,articles,communiques,podcasts,points,settings,worldRegistry,worldAnalyses,worldHistory]=await Promise.all([getJSON('content/publications.json',{publications:[]}),getJSON('content/dossiers.json',{dossiers:[]}),getJSON('content/agenda.json',{events:[]}),getJSON('content/articles.json',{articles:[]}),getJSON('content/communiques.json',{communiques:[]}),getJSON('content/podcasts.json',{episodes:[]}),getJSON('content/points-information.json',{points:[]}),getJSON('content/site-settings.json',{}),getJSON('content/world-watch.json',{dossiers:[]}),getJSON('content/world-watch-analyses.json',{analyses:[]}),getJSON('content/world-watch-history.json',{events:[]})]);publications=(pub.publications||[]).map(p=>{
      if(p.participation_enabled){p.participation_url=publicationId(p)==='numerisation-resilience'?'/dossiers/numerisation-securite-resilience':'/dossiers/'+publicationId(p)+'/';const today=parisToday();if(!['Consultation close','Résultats publiés'].includes(p.participation_status)){if(p.participation_closes&&today>p.participation_closes.slice(0,10))p.participation_status='Consultation close';else if(p.participation_opens&&today<p.participation_opens.slice(0,10))p.participation_status='Consultation à venir';}}
      return p;
    });renderFeatured();renderLibrary();renderDossiers(dos);renderAgenda(agenda);renderArticles(articles);renderCommuniquesHome(communiques);renderPodcasts(podcasts);renderStrategicWatch(points,worldRegistry,worldAnalyses,worldHistory);renderPointsHome(points);renderSiteNotice(settings);setupRegistrationEvents(agenda.events||[]);try{const id=new URL(location.href).searchParams.get('publication');if(id&&publications.some(p=>publicationId(p)===id&&p.visible!==false&&p.pdf&&!['Brouillon','Archivé'].includes(p.status)))setTimeout(()=>openPublication(id),120)}catch{}}
  document.addEventListener('click',e=>{const b=e.target.closest('.admin-work-open');if(b){e.preventDefault();openPublication(b.dataset.adminWork)}});
  setupDynamicShare();
  init();
})();
