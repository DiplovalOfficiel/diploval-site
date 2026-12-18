(()=>{'use strict';if(document.documentElement.lang!=='en')return;
const dict=window.DIPLOVAL_EN||{},norm=s=>String(s||'').replace(/\s+/g,' ').trim();
const trans=s=>{const k=norm(s);if(Object.prototype.hasOwnProperty.call(dict,k))return dict[k];return k.replace(/^(\d+) travaux référencés · (\d+) publications consultables(?: · (\d+) affichés)?$/,(_,a,b,c)=>a+' records · '+b+' available'+(c?' · '+c+' shown':'')).replace(/^Voir (\d+) publications de plus$/,'Show $1 more publications').replace(/^(\d+) publications consultables$/,'$1 available publications')};
const url=v=>v==='/'?'/en/':v.startsWith('/#')?'/en/'+v.slice(1):v==='/territoires/'?'/en/territoires/':v.startsWith('/territoires/#')?'/en'+v:v==='/diplomatie/'?'/diplomatie/en.html':/^(assets|content)\//.test(v)?'/'+v:v;
const skip=e=>!e||!!e.closest('script,style,textarea,code,pre,svg,[contenteditable=true]');
function text(n){if(skip(n.parentElement))return;let s=n.nodeValue,k=norm(s),t=trans(s);if(k&&t!==k){const option=n.parentElement;if(option.tagName==='OPTION'&&!option.hasAttribute('value'))option.value=option.value;n.nodeValue=s.replace(/\S(?:[\s\S]*\S)?/,t)}}
function attrs(e){if(skip(e))return;for(const k of ['aria-label','title','placeholder','alt'])if(e.hasAttribute(k)){let s=e.getAttribute(k),t=trans(s);if(norm(s)!==t)e.setAttribute(k,t)}
 if(!e.matches('.dv-language'))for(const k of ['href','src'])if(e.hasAttribute(k)){const v=e.getAttribute(k),u=url(v);if(v!==u)e.setAttribute(k,u)}
}
function scan(root){if(root.nodeType===3){text(root);return}if(root.nodeType!==1||skip(root))return;attrs(root);const w=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);while(w.nextNode()){const n=w.currentNode;if(n.nodeType===3)text(n);else attrs(n)}}
scan(document.body);const observer=new MutationObserver(records=>{for(const r of records){if(r.type==='characterData')text(r.target);else if(r.type==='attributes')attrs(r.target);else for(const n of r.addedNodes)scan(n)}});observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['href','src','aria-label','title','placeholder','alt']});
})();