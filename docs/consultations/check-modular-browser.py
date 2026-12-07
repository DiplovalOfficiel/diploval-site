from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import json
import sys
import re
from urllib.parse import urlparse, parse_qs

BASE = "http://127.0.0.1:8765"
OUT = Path("modular-screenshots")
OUT.mkdir(exist_ok=True)
RECEIPT = "00000000-0000-4000-8000-000000000001"
def overflow(page):
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 2"), "Débordement horizontal"

def public(page):
    page.route("**/*", lambda route: route.continue_() if route.request.method in ("GET","HEAD") and route.request.url.startswith(BASE + "/") else route.abort())
    page.goto(BASE + "/dossiers/le-pouvoir-face-au-droit/", wait_until="domcontentloaded")
    page.locator(".dp-entry[data-jump='contribuer']").click()
    root = page.locator("#modular-preview")
    expect(root).to_be_visible()
    expect(page.locator("#dp-form")).to_have_count(0)
    root.get_by_role("button", name="Partager une expérience", exact=True).click()
    root.get_by_text("Oui, mais j’y ai renoncé avant de commencer", exact=True).click()
    root.get_by_role("button", name="Continuer", exact=True).click()
    expect(root.get_by_text("Quel obstacle vous a conduit", exact=False)).to_be_visible()
    root.locator("textarea").fill("ESSAI FICTIF")
    root.get_by_role("button", name="Continuer", exact=True).click()
    expect(root.get_by_text("Qu’est-ce qui a facilité", exact=False)).to_be_visible()
    root.get_by_role("button", name="Continuer", exact=True).click()
    expect(root.get_by_role("heading",name="Vérifier mes réponses")).to_be_visible()
    expect(root.get_by_text("ESSAI FICTIF",exact=True)).to_be_visible()
    overflow(page)
    root.get_by_role("button", name="Terminer l’essai",exact=True).click()
    expect(root.get_by_text("Aucune réponse n’a été transmise.",exact=False)).to_be_visible()

def citizen(page):
    posts=[]
    def route(r):
        if r.request.method not in ("GET","HEAD"):
            posts.append(r.request.url)
            r.abort()
        elif r.request.url.startswith(BASE+"/"): r.continue_()
        else:r.abort()
    page.route("**/*",route)
    page.goto(BASE+"/dossiers/le-pouvoir-face-au-droit/",wait_until="domcontentloaded")
    page.locator(".dp-entry[data-jump='contribuer']").click()
    root=page.locator("#modular-preview")
    expect(root.get_by_text("Recette fictive",exact=False)).to_be_visible()
    root.get_by_role("button",name="Contribution approfondie",exact=True).click()
    root.locator("#mp-stage textarea").fill("RECETTE FICTIVE")
    root.get_by_role("button",name="Continuer",exact=True).click()
    prepare=root.get_by_role("button",name="Préparer mon envoi",exact=True)
    expect(prepare).to_be_visible()
    prepare.click()
    expect(root.get_by_text("Lisez la notice et cochez les deux cases",exact=False)).to_be_visible()
    boxes=root.locator("#mp-stage input[type=checkbox]")
    expect(boxes).to_have_count(2)
    boxes.nth(0).check()
    boxes.nth(1).check()
    prepare.click()
    expect(root.get_by_text("Votre contribution n’a pas encore été envoyée.",exact=True)).to_be_visible()
    proof=root.locator("#mp-stage dd")
    receipt=proof.nth(0).inner_text()
    code=proof.nth(1).inner_text()
    assert re.fullmatch(r"[a-f0-9-]{36}",receipt)
    assert re.fullmatch(r"[a-f0-9]{64}",code)
    root.get_by_role("button",name="Envoyer ma contribution",exact=True).click()
    expect(root.get_by_role("heading",name="Recette terminée — aucun envoi réel")).to_be_visible()
    expect(root.get_by_text("RECETTE FICTIVE",exact=True)).to_have_count(0)
    root.locator("#mp-withdraw summary").click()
    root.get_by_label("Référence de contribution").fill(receipt)
    root.get_by_label("Code personnel de retrait").fill(code)
    page.once("dialog",lambda d:d.accept())
    root.get_by_role("button",name="Confirmer le retrait").click()
    expect(root.get_by_text("Retrait fictif confirmé",exact=False)).to_be_visible()
    assert not posts
    overflow(page)

def admin(page):
    state = {"value":"pending","calls":[]}
    def route(r):
        u=urlparse(r.request.url)
        if not r.request.url.startswith(BASE+"/"):
            r.abort();return
        if not u.path.startswith("/.netlify/functions/contributions"):
            if r.request.method in ("GET","HEAD"):r.continue_()
            else:r.abort()
            return
        a=parse_qs(u.query).get("action",[""])[0]
        state["calls"].append(a)
        body=None
        if a=="session":body={"user":"reviewer","label":"Test"}
        elif a=="forms":body={"forms":[]}
        elif a=="modular-versions":body={"enabled":True,"recipeSubmit":True,"versions":[{"dossierId":"droit","version":"v1","label":"Dossier fictif"}]}
        elif a=="modular-recipe-submit":
            assert r.request.method=="POST" and r.request.post_data_json=={}
            body={"accepted":True,"fictional":True,"receipt":RECEIPT}
        elif a=="modular-list":body={"records":[{"id":RECEIPT,"receivedAt":"2026-12-07","state":state["value"],"pathId":"avis"}],"hasMore":False}
        elif a=="modular-read":body={"record":{"receivedAt":"2026-12-07","analysisState":state["value"],"contribution":{"pathId":"avis","answers":{"test":"ESSAI FICTIF"}}},"etag":"test"}
        elif a=="modular-review":
            assert r.request.method=="PUT"
            state["value"]=r.request.post_data_json["state"]
            body={"state":state["value"],"etag":"next"}
        elif a=="modular-analyze":body={"total":1,"paths":[]}
        elif a=="logout":body={"ok":True}
        if body is None:r.fulfill(status=404,json={"error":"Action fictive inconnue"})
        else:r.fulfill(status=200,json=body)
    page.route("**/*",route)
    page.goto(BASE+"/admin/contributions/",wait_until="domcontentloaded")
    root=page.locator("#modular-dashboard")
    expect(root).to_be_visible()
    root.locator("#modular-version").select_option("0")
    root.get_by_role("button",name="Créer une contribution fictive").click()
    expect(root.locator("#modular-status")).to_contain_text("Contribution fictive enregistrée")
    root.locator("#modular-list button").click()
    expect(root.get_by_text("ESSAI FICTIF",exact=True)).to_be_visible()
    root.locator("#modular-detail select").select_option("accepted")
    root.locator("#modular-detail textarea").fill("Motif fictif")
    root.get_by_role("button",name="Enregistrer la décision").click()
    expect(root.locator("#modular-status")).to_contain_text("Décision confirmée")
    root.get_by_role("button",name="Analyser les réponses recevables de cette page").click()
    expect(root.locator("#modular-summary")).to_contain_text("1 contribution(s)")
    overflow(page)
    page.locator("#logout").click()
    expect(root).to_be_hidden()
    assert root.locator("#modular-detail").inner_text()==""
    assert "modular-review" in state["calls"] and "modular-recipe-submit" in state["calls"]

with sync_playwright() as p:
    for name in ("chromium","firefox"):
        browser=getattr(p,name).launch()
        for width in (390,1280):
            for mode,fn in ((("citizen",citizen),) if "--citizen" in sys.argv else (("public",public),("admin",admin))):
                page=browser.new_page(viewport={"width":width,"height":900})
                try:
                    fn(page)
                    page.screenshot(path=str(OUT/f"{mode}-{name}-{width}.png"),full_page=True)
                    print(f"OK {mode} {name} {width}px")
                finally:page.close()
        browser.close()
