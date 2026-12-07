import {validateConfig} from "../v02/engine.mjs";
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export function renderModularPreview(config){
 validateConfig(config);
 const json=JSON.stringify(config).replace(/</g,"\\u003c").replace(/>/g,"\\u003e").replace(/&/g,"\\u0026");
 return '<section class="dp-card" id="modular-preview" aria-label="Prévisualisation du questionnaire"><p class="dp-callout"><strong>Mode essai — aucune transmission.</strong> Ne saisissez aucune information personnelle. Le formulaire de production reste indépendant.</p><h3>'+esc(config.objective)+'</h3><div id="mp-paths" class="dp-entry-grid"></div><div id="mp-stage" aria-live="polite"></div><script type="application/json" id="mp-config">'+json+'</script><noscript>JavaScript est nécessaire pour cet essai.</noscript></section>';
}
