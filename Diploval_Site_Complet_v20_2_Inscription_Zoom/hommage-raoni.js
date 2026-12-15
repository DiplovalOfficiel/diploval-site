/* Hommage temporaire : calendrier Europe/Paris (CET, décembre 2026).
 * Aucun stockage, aucune collecte et aucun changement des niveaux de vigilance. */
(() => {
  'use strict';
  const start = Date.parse('2026-12-16T00:00:00+01:00');
  const end = Date.parse('2026-12-23T00:00:00+01:00');
  let timer;
  function refresh() {
    const now = Date.now();
    const active = Number.isFinite(now) && now >= start && now < end;
    document.documentElement.classList.toggle('dv-raoni-hommage', active);
    const banner = document.getElementById('dv-raoni-hommage');
    if (banner) banner.hidden = !active;
    clearTimeout(timer);
    const next = now < start ? start : active ? end : null;
    // Réévaluer également une page laissée ouverte à minuit.
    if (next !== null) timer = setTimeout(refresh, Math.max(1, Math.min(60000, next - now)));
  }
  refresh();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', refresh, {once:true});
  window.addEventListener('pageshow', refresh);
  window.addEventListener('focus', refresh);
  document.addEventListener('visibilitychange', refresh);
})();
