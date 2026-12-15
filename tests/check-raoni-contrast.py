#!/usr/bin/env python3
"""Compare text contrast with the normal and temporary palettes on public HTML pages.
The calculation samples CSS solid colors and gradient stops, not arbitrary photographs.
Themed controls are checked even when accordions were initially folded.
"""
import asyncio
import json
import os
from pathlib import Path
from urllib.parse import quote
from playwright.async_api import async_playwright

SITE=Path("Diploval_Site_Complet_v20_2_Inscription_Zoom")
BASE=os.environ.get("DIPLOVAL_LAYOUT_URL","http://127.0.0.1:8765/").rstrip("/")
BEFORE="2026-12-15T20:58:59Z"
ACTIVE="2026-12-15T21:00:00Z"

SCAN=r"""() => {
  const values={}, cache=new WeakMap();
  const colors=s=>[...s.matchAll(/rgba?\(([^)]+)\)/g)].map(m=>m[1].match(/[\d.]+/g).map(Number)).filter(a=>a.length>=3).map(a=>[a[0],a[1],a[2],a[3]??1]);
  const mix=(f,b)=>[0,1,2].map(i=>f[i]*f[3]+b[i]*(1-f[3]));
  const lum=c=>c.slice(0,3).map(n=>n/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
  const ratio=(f,b)=>{const a=lum(mix(f,b)), z=lum(b); return (Math.max(a,z)+.05)/(Math.min(a,z)+.05)};
  function backgrounds(el){
    if(!el)return [[255,255,255]];
    if(cache.has(el))return cache.get(el);
    const s=getComputedStyle(el), color=colors(s.backgroundColor)[0], stops=colors(s.backgroundImage);
    let bases = color?.[3]===1?[color.slice(0,3)]:backgrounds(el.parentElement).map(b=>color?mix(color,b):b);
    if(s.backgroundImage.includes("url("))bases=[];
    else if(stops.length)bases=stops.flatMap(c=>c[3]===1?[c.slice(0,3)]:bases.map(b=>mix(c,b)));
    cache.set(el,bases);
    return bases;
  }
  function key(el){
    const path=[];
    while(el && el!==document.body){
      if(el.id){path.unshift("#"+el.id);break}
      let ix=1, p=el;while(p.previousElementSibling){p=p.previousElementSibling;ix++}
      path.unshift(el.localName+":"+ix);el=el.parentElement;
    }
    return path.join("/");
  }
  function add(el, val, suffix="", pseudo=null){
    if(!val || !el.getClientRects().length || el.closest(".dv-raoni-banner, [hidden], script, style, svg, noscript"))return;
    if(!el.checkVisibility?.({checkOpacity:true,checkVisibilityCSS:true}) && el.checkVisibility)return;
    const s=getComputedStyle(el,pseudo),fg=colors(s.color)[0];
    if(!fg || fg[3]===0 || s.visibility!=="visible")return;
    let bg=backgrounds(el);
    if(pseudo){
      const c=colors(s.backgroundColor)[0];if(c)bg=c[3]===1?[c.slice(0,3)]:bg.map(b=>mix(c,b));
    }
    if(!bg.length)return;
    const actual=Math.min(...bg.map(b=>ratio(fg,b)));
    const font=parseFloat(s.fontSize), bold=parseInt(s.fontWeight)>=700;
    const threshold=(font>=24||(font>=18.67&&bold))?3:4.5;
    const k=key(el)+":"+suffix+":"+val.slice(0,100);
    values[k]={ratio:actual,min:threshold,text:val.slice(0,100),selector:el.localName+"."+String(el.className||"").replace(/\s+/g,".").slice(0,100)};
  }
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  let node;
  while(node=walker.nextNode()){
    const val=node.textContent.trim().replace(/\s+/g," ");
    if(val)add(node.parentElement,val);
  }
  for(const el of document.querySelectorAll("summary")){
    const content=getComputedStyle(el,"::after").content;
    if(content && content!=="none" && content!=="normal" && content!=='""')add(el,content,"::after","::after");
  }
  return values;
}"""

async def compare(context, route, width, sem):
    async with sem:
        page=await context.new_page()
        try:
            resp=await page.goto(BASE+route, wait_until="domcontentloaded",timeout=30000)
            if not resp or not resp.ok:
                return {"route":route,"width":width,"error":f"HTTP {resp.status if resp else 'absent'}"}
            # The opening screen is bypassed only in this test session.
            await page.add_style_tag(content="*,*::before,*::after{transition:none!important;animation:none!important}.reveal{opacity:1!important;transform:none!important}")
            await page.evaluate("() => {for(const d of document.querySelectorAll('details'))d.open=true;}")
            await page.evaluate("(iso) => { window.__dvContrastClock=Date.parse(iso); window.dispatchEvent(new Event('pageshow')); }",BEFORE)
            before=await page.evaluate(SCAN)
            await page.evaluate("(iso) => { window.__dvContrastClock=Date.parse(iso); window.dispatchEvent(new Event('pageshow')); }",ACTIVE)
            after=await page.evaluate(SCAN)
            new=[]
            for key, a in after.items():
                b=before.get(key)
                if b and a["ratio"]<a["min"]-.02 and (b["ratio"]>=b["min"]-.02 or b["ratio"]-a["ratio"]>.30):
                    new.append({"text":a["text"],"el":a["selector"],"before":round(b["ratio"],2),"after":round(a["ratio"],2),"min":a["min"]})
            return {"route":route,"width":width,"checked":len(set(before)&set(after)),"regressions":new}
        except Exception as exc:
            return {"route":route,"width":width,"error":str(exc)}
        finally:
            await page.close()

async def scan_width(browser,routes,width):
    context=await browser.new_context(viewport={"width":width,"height":850},reduced_motion="reduce")
    await context.add_init_script(f"sessionStorage.setItem('diploval-opening-v1','1'); window.__dvContrastClock=Date.parse('{BEFORE}'); Date.now=()=>window.__dvContrastClock;")
    # Local-only page resources; the scan does not need external media, calls or tracking.
    async def local_only(route):
        if route.request.url.startswith(BASE+"/"):
            await route.continue_()
        else:
            await route.abort()
    await context.route("**/*",local_only)
    sem=asyncio.Semaphore(5)
    results=await asyncio.gather(*(compare(context,route,width,sem) for route in routes))
    await context.close()
    return results

async def main():
    routes=[]
    for p in SITE.rglob("*.html"):
        rel=p.relative_to(SITE)
        if any(part in {"admin","scripts","node_modules",".git"} for part in rel.parts):continue
        route="/"+quote(rel.as_posix())
        if route.endswith("/index.html"):route=route[:-10]
        routes.append(route)
    routes=sorted(set(routes))
    # Every public page at desktop size; representative page families also on mobile.
    mobile=[]
    roots=set()
    for r in sorted(routes,key=lambda x:(x.count("/"),len(x))):
        family=r.split("/")[1] if r.count("/")>1 else r
        if family not in roots or r in ("/","/points-information/monde/","/propositions-contributions/"):
            roots.add(family);mobile.append(r)
    async with async_playwright() as p:
        browser=await p.chromium.launch(headless=True)
        results=await scan_width(browser,routes,1280)
        results+=await scan_width(browser,mobile,344)
        await browser.close()
    Path("layout-screenshots").mkdir(exist_ok=True)
    Path("layout-screenshots/raoni-contrast.json").write_text(json.dumps(results,ensure_ascii=False,indent=2))
    failures=[r for r in results if r.get("error") or r.get("regressions")]
    print(f"Contraste hommage : {len(routes)} pages ordinateur ; {len(mobile)} pages mobile ; {sum(r.get('checked',0) for r in results)} éléments comparés ; {len(failures)} pages avec écarts.")
    for r in failures:
        print(json.dumps(r,ensure_ascii=False))
    if failures:raise SystemExit(1)

if __name__=="__main__":
    asyncio.run(main())
