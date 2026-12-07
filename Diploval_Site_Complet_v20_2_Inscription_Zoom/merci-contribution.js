const consultationDroit = '/dossiers/le-pouvoir-face-au-droit/';
if (document.referrer) {
  const origine = new URL(document.referrer);
  if (origine.origin === location.origin && origine.pathname === consultationDroit) {
    document.getElementById('retour-dossier').href = consultationDroit;
  }
}
