#!/usr/bin/env python3
"""Visual regression: mobile sections must occupy the viewport without double margins.

Run against the actual public homepage and its CSS/JS using local Chromium.
"""
from pathlib import Path
import os
import json
from playwright.sync_api import sync_playwright

BASE = os.environ.get("DIPLOVAL_LAYOUT_URL", "http://127.0.0.1:8765/")
WIDTHS = (320, 344, 360, 390, 430, 768, 1280)
SECTIONS = (
    "#accueil", ".home-shortcuts", ".institutional-front",
    "#travaux", ".home-follow-grid", "#services",
    "main > .home-deep", "main > .home-small-extra",
    "#apropos", "main > .home-more-info", "#contact",
)

def rect(page, selector):
    item = page.locator(selector).first
    if item.count() == 0 or not item.is_visible():
        return None
    return item.evaluate("""el => {
       const b=el.getBoundingClientRect();
       return {x:b.left,width:b.width,right:b.right,
               display:getComputedStyle(el).display};
    }""")

def near(value, expected, distance=2):
    return abs(value-expected) <= distance

def check(page, width, failures):
    # Reproduire aussi le parcours des visiteurs qui ouvrent les panneaux.
    for selector in (
        "#travaux > .home-library", "#services > .home-missions",
        "main > .home-deep", "main > .home-small-extra",
        "main > .home-more-info",
    ):
        panels = page.locator(selector)
        if panels.count():
            panels.first.evaluate("el => { el.open = true; }")
    page.wait_for_timeout(120)
    horizontal = page.evaluate("""() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
      body: document.body.scrollWidth
    })""")
    if horizontal["document"] > width + 2:
        failures.append(f"{width}px: horizontal overflow, document={horizontal['document']}")
    if width > 760:
        return
    for selector in SECTIONS:
        b=rect(page,selector)
        if not b:
            failures.append(f"{width}px: missing/hidden section {selector}")
        elif not (near(b["x"],0) and near(b["right"],width)):
            failures.append(f"{width}px: {selector} x={b['x']:.1f} right={b['right']:.1f} (expected 0..{width})")
    # Les panneaux supplémentaires restent bord à bord après ouverture.
    for selector in (
        "main > .home-deep > .section",
        "main > .home-small-extra > .section",
        "main > .home-more-info > .section",
        "#travaux > .home-library",
    ):
        matches=page.locator(selector)
        if not matches.count():
            failures.append(f"{width}px: no expanded panel for {selector}")
        for i in range(matches.count()):
            item=matches.nth(i)
            if item.evaluate("el => el.hasAttribute('data-dv-panel')"):
                item.evaluate("el => el.parentElement.querySelector('.dv-mobile-nav button[data-dv-index=\"'+el.dataset.dvPanel+'\"]').click()")
            if not item.is_visible():
                failures.append(f"{width}px: hidden expanded panel {selector}[{i}]")
                continue
            b=item.evaluate("""el => {
                const r=el.getBoundingClientRect();
                return {x:r.left,right:r.right,width:r.width};
            }""")
            if not (near(b["x"],0) and near(b["right"],width)):
                failures.append(f"{width}px: nested {selector}[{i}] not full width: {b}")
    # The featured publication card should have a single inset of about 16px,
    # not a second 16-42px inset from details and the old scroller.
    container=rect(page,"#admin-featured-publications")
    first=rect(page,"#admin-featured-publications > .work-card")
    if container:
        if not (near(container["x"],0) and near(container["right"],width)):
            failures.append(f"{width}px: featured grid is not full width: {container}")
    else:
        failures.append(f"{width}px: featured grid not found")
    if first:
        if not (12 <= first["x"] <= 24 and width-24 <= first["right"] <= width-12):
            failures.append(f"{width}px: featured card has double inset: {first}")
    else:
        failures.append(f"{width}px: featured publication card not found")
    # All other cards stay within the viewport without a cut-off label.
    for selector in ("#admin-articles-list .actualite-card",
                     ".participation-home .pc-card",
                     ".home-follow-grid .social-card",
                     ".home-follow-grid .newsletter-form"):
        item=rect(page,selector)
        if item and (item["x"] < -2 or item["right"] > width+2):
            failures.append(f"{width}px: {selector} extends outside viewport: {item}")


def check_identity(page, width, failures):
    # Vérifier le rendu du logo commun et de la présentation à quatre panneaux.
    # Charte publique actuelle : en-tête blanc, emblème bleu-or et nom en texte.
    logo = page.locator(".site-header .brand img[src='/assets/diploval-embleme-bleu-or.webp']")
    if logo.count() != 1:
        failures.append(f"{width}px: emblème bleu-or absent ou dupliqué")
    elif not logo.evaluate("el => el.decode().then(() => el.naturalWidth > 0).catch(() => false)"):
        failures.append(f"{width}px: logo non chargé")
    brand = page.locator(".site-header .dv-brand-name")
    if brand.count() != 1 or not brand.is_visible() or brand.inner_text().strip() != "DIPLOVAL":
        failures.append(f"{width}px: nom institutionnel absent")
    if page.locator(".site-header").evaluate("el => getComputedStyle(el).backgroundColor") != "rgb(255, 255, 255)":
        failures.append(f"{width}px: en-tête institutionnel blanc absent")
    track = page.locator(".dv-v2-intro__track")
    if not track.count() or track.locator(".dv-v2-intro__panel").count() != 4:
        failures.append(f"{width}px: présentation institutionnelle incomplète")
        return
    if not track.evaluate("el => el.scrollWidth > el.clientWidth"):
        failures.append(f"{width}px: panneaux non défilants")
    if not track.locator("h1").count() or "au service du vivant" not in track.locator("h1").inner_text().lower():
        failures.append(f"{width}px: signature institutionnelle absente")
    page.locator('.dv-v2-intro__nav a[href="#dv-v2-panel-2"]').click()
    page.wait_for_timeout(650)
    if not track.evaluate("el => el.scrollLeft > el.clientWidth * 0.5"):
        failures.append(f"{width}px: navigation vers le deuxième panneau impossible")
    page.locator('.dv-v2-intro__nav a[href="#dv-v2-panel-1"]').click()
    page.wait_for_timeout(650)

def check_public_pages(browser, width, failures):
    # Pages statiques et générées : une seule identité, aucune largeur débordante.
    for route in ("points-information.html", "propositions-contributions.html",
                  "communiques.html", "publications/charte/", "dico/"):
        page = browser.new_page(viewport={"width":width,"height":850})
        try:
            response = page.goto(BASE.rstrip("/") + "/" + route, wait_until="domcontentloaded", timeout=30000)
            page.wait_for_timeout(500)
            if not response or response.status >= 400:
                failures.append(f"{width}px: page indisponible {route}")
                continue
            logo = page.locator(".site-header .brand img[src='/assets/diploval-embleme-bleu-or.webp']")
            if logo.count() != 1 or not logo.evaluate("el => el.decode().then(() => el.naturalWidth > 0).catch(() => false)"):
                failures.append(f"{width}px: logo commun absent ou non chargé sur {route}")
            if page.locator("link[rel='stylesheet'][href^='/charte-v21.css?v=']").count() != 1 or not page.locator("link[rel='stylesheet'][href^='/charte-v21.css?v=']").evaluate("el => !!el.sheet"):
                failures.append(f"{width}px: charte globale absente sur {route}")
            if page.locator("link[rel='icon'][href='/assets/diploval-embleme-v2.webp']").count() != 1:
                failures.append(f"{width}px: emblème absent ou répété sur {route}")
            if page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth + 2"):
                failures.append(f"{width}px: débordement horizontal sur {route}")
        finally:
            page.close()


def check_home_modules(page, width, failures):
    dico = page.locator(".dico-spotlight")
    participation = page.locator("#propositions-contributions-home")
    watch = page.locator("#strategic-watch")
    if not dico.is_visible() or not participation.is_visible():
        failures.append(f"{width}px: cartes découverte absentes")
        return
    d, p = dico.bounding_box(), participation.bounding_box()
    if width >= 961:
        if abs(d["y"] - p["y"]) > 3 or abs(d["width"] - p["width"]) > 3 or d["x"] + d["width"] > p["x"] + 2:
            failures.append(f"{width}px: Dico et consultations non alignés côte à côte")
    elif d["y"] + d["height"] > p["y"] + 2:
        failures.append(f"{width}px: cartes découverte non empilées")
    if not watch.is_visible():
        failures.append(f"{width}px: module situations suivies absent")
        return
    b = watch.bounding_box()
    if width >= 961:
        ref = page.locator(".home-shortcuts").bounding_box()
        if abs(b["x"] - ref["x"]) > 3 or abs(b["width"] - ref["width"]) > 3:
            failures.append(f"{width}px: module de suivi désaligné des accès rapides")
    for selector in (".strategic-watch__main", ".strategic-watch__help", ".dico-spotlight", "#propositions-contributions-home"):
        for el in page.locator(selector).all():
            if el.is_visible() and el.evaluate("el => el.scrollWidth > el.clientWidth + 3"):
                failures.append(f"{width}px: débordement interne {selector}")
    # Home highlights the critical dossiers and the distinct historical Middle East follow-up.
    validated = json.loads((Path(__file__).resolve().parents[1] / "Diploval_Site_Complet_v20_2_Inscription_Zoom/content/world-watch-analyses.json").read_text(encoding="utf-8"))["analyses"]
    critical_ids = [a["id"] for a in validated if a["level"] == "1"] + ["EUR-01"]
    if watch.locator(".strategic-watch__item").count() != len(critical_ids)+1:
        failures.append(f"{width}px: les alertes critiques consolidées ne sont pas toutes affichées")
    if not watch.locator('.strategic-watch__world-link[href="/points-information/monde"]').is_visible():
        failures.append(f"{width}px: accès direct au point mondial absent")
    if "57 dossiers" not in watch.locator("#strategic-watch-count").inner_text():
        failures.append(f"{width}px: registre mondial non synchronisé")
    for ident in critical_ids:
        if watch.locator(f'a.strategic-watch__main[href="/points-information/monde#ww-{ident}"]').count() != 1:
            failures.append(f"{width}px: alerte {ident} absente ou dupliquée")
    if watch.locator('a.strategic-watch__main[href="/points-information/proche-orient-israel-palestine-iran-escalade-regionale/"]').count() != 1:
        failures.append(f"{width}px: suivi régional critique non distinct")
    if dico.locator("h2").evaluate("el => getComputedStyle(el).color") != "rgb(248, 244, 235)":
        failures.append(f"{width}px: titre Dico illisible ou non harmonisé")


def check_mobile_navigation(page, width, failures):
    groups = ((".home-deep", 4), (".home-small-extra", 3), (".home-more-info", 2))
    for selector, count in groups:
        owner=page.locator(selector)
        owner.evaluate("el => el.open = true")
        nav=owner.locator(".dv-mobile-nav")
        if nav.count()!=1 or nav.locator("button").count()!=count:
            failures.append(f"{width}px: navigation incomplète {selector}")
            continue
        pager=owner.locator(".dv-mobile-pager")
        if pager.count()!=1:
            failures.append(f"{width}px: navigation de fin absente {selector}")
            continue
        if width>760:
            if pager.is_visible():
                failures.append(f"{width}px: navigation de fin visible sur PC {selector}")
            if nav.is_visible():
                failures.append(f"{width}px: navigation mobile visible sur PC {selector}")
            if owner.locator(".dv-mobile-panel:not([hidden])").count() and selector!=".home-small-extra":
                for el in owner.locator(".dv-mobile-panel").all():
                    if not el.is_visible():
                        failures.append(f"{width}px: contenu PC masqué {selector}")
            continue
        for i in range(count):
            nav.locator("button").nth(i).evaluate("el => el.click()")
            if nav.locator("button[aria-pressed='true']").count()!=1 or nav.locator("button").nth(i).get_attribute("aria-pressed")!="true":
                failures.append(f"{width}px: sélection du panneau {i+1} impossible {selector}")
            for el in owner.locator(".dv-mobile-panel").all():
                if el.get_attribute("data-dv-panel")!=str(i) and el.is_visible():
                    failures.append(f"{width}px: panneau inactif visible {selector}")
            if not any(el.is_visible() for el in owner.locator(f'.dv-mobile-panel[data-dv-panel="{i}"]').all()):
                failures.append(f"{width}px: panneau actif vide {selector}")
        nav.locator("button").first.evaluate("el => el.click()")
        for i in range(1,count):
            pager.locator(".dv-mobile-pager-next").click()
            page.wait_for_timeout(180)
            if nav.locator("button").nth(i).get_attribute("aria-pressed")!="true":
                failures.append(f"{width}px: bouton suivant inopérant {selector}")
            if nav.evaluate("el => el.getBoundingClientRect().top < document.querySelector('.site-header').getBoundingClientRect().bottom - 2 || el.getBoundingClientRect().bottom > innerHeight"):
                failures.append(f"{width}px: navigation hors écran après suivant {selector}")
        if pager.locator(".dv-mobile-pager-next").is_visible():
            failures.append(f"{width}px: bouton suivant visible en fin {selector}")
        pager.locator(".dv-mobile-pager-prev").click()
        page.wait_for_timeout(180)
        if nav.locator("button").nth(count-2).get_attribute("aria-pressed")!="true":
            failures.append(f"{width}px: bouton précédent inopérant {selector}")
    if width<=760:
        page.evaluate("location.hash='#methode'")
        page.wait_for_timeout(200)
        if not page.locator("#methode").is_visible():
            failures.append(f"{width}px: lien direct vers la méthode inopérant")
        page.evaluate("location.hash='#faq'")
        page.wait_for_timeout(200)
        if not page.locator("#faq").is_visible():
            failures.append(f"{width}px: lien direct vers les questions inopérant")


def check_summary_contrast(page, width, failures):
    for summary in page.locator(".institutional-home main :is(.home-deep,.home-collapse,.home-small-extra,.home-more-info)>summary").all():
        if not summary.is_visible():
            continue
        ratio = summary.evaluate("""el => {
          function lum(rgb) {
            const a=rgb.match(/[0-9.]+/g).slice(0,3).map(x=>Number(x)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
            return .2126*a[0]+.7152*a[1]+.0722*a[2];
          }
          const bg=lum(getComputedStyle(el).backgroundColor);
          return Math.min(...[...el.children].map(n=>{const fg=lum(getComputedStyle(n).color);return (Math.max(bg,fg)+.05)/(Math.min(bg,fg)+.05)}));
        }""")
        if ratio < 4.5:
            failures.append(f"{width}px: contraste insuffisant du panneau {summary.inner_text()} ({ratio:.2f})")
    if width <= 760:
        for image in page.locator("#admin-featured-publications .work-open>img").all():
            if image.is_visible() and image.bounding_box()["height"] > 115:
                failures.append(f"{width}px: couverture trop haute pour la liste compacte")

def check_opening(browser, width, failures):
    page=browser.new_page(viewport={"width":width,"height":850}, reduced_motion="no-preference")
    try:
        page.goto(BASE,wait_until="domcontentloaded",timeout=30000)
        intro=page.locator("#dv-opening")
        try:
            intro.wait_for(state="visible",timeout=2500)
        except Exception:
            failures.append(f"{width}px: introduction absente")
            return
        if not intro.locator("img").evaluate("el => el.complete && el.naturalWidth > 0"):
            intro.locator("img").evaluate("el => el.decode()")
        if intro.locator(".dv-opening-scene").evaluate("el => getComputedStyle(el).outlineStyle") != "none":
            failures.append(f"{width}px: cadre visible sur la scène d’introduction")
        intro.wait_for(state="hidden",timeout=5000)
        page.reload(wait_until="domcontentloaded")
        page.wait_for_timeout(200)
        if intro.is_visible():
            failures.append(f"{width}px: introduction rejouée dans la session")
    finally:
        page.close()
    page=browser.new_page(viewport={"width":width,"height":850}, reduced_motion="no-preference")
    try:
        page.goto(BASE,wait_until="domcontentloaded")
        page.locator("#dv-opening").wait_for(state="visible",timeout=2500)
        if page.locator("#dv-opening .dv-opening-skip").count():
            failures.append(f"{width}px: bouton Passer superflu")
        page.keyboard.press("Escape")
        page.locator("#dv-opening").wait_for(state="hidden",timeout=1000)
    finally:
        page.close()
    for motion, suffix in (("reduce",""),("no-preference","#methode")):
        page=browser.new_page(viewport={"width":width,"height":850}, reduced_motion=motion)
        try:
            page.goto(BASE+suffix,wait_until="domcontentloaded")
            page.wait_for_timeout(200)
            if page.locator("#dv-opening").is_visible():
                failures.append(f"{width}px: introduction non désactivée ({motion}, {suffix})")
        finally:
            page.close()


def check_world_watch(browser, width, failures):
    """Test the actual generated world-watch page, including its interactive map."""
    page = browser.new_page(viewport={"width": width, "height": 850}, has_touch=width <= 650)
    prefix = f"{width}px: monde sous vigilance"
    try:
        response = page.goto(BASE.rstrip("/") + "/points-information/monde/", wait_until="domcontentloaded", timeout=30000)
        if not response or response.status >= 400:
            failures.append(prefix + " indisponible")
            return
        cards = page.locator("[data-world-entry]")
        pins = page.locator("[data-world-pin]")
        total = cards.count()
        if total < 57 or pins.count() != total:
            failures.append(prefix + " registre ou repères incomplets")
            return
        # Vigilance systémique : panneau compact, distinct des niveaux existants.
        systemic = page.locator("#ww-systemic")
        if systemic.count() != 1 or not systemic.is_visible():
            failures.append(prefix + " vigilance systémique absente ou dupliquée")
        else:
            if systemic.locator("h2").inner_text() != "Vigilance systémique":
                failures.append(prefix + " titre systémique incorrect")
            if systemic.locator("h2").evaluate("el => getComputedStyle(el).color") != "rgb(52, 86, 115)":
                failures.append(prefix + " repère bleu absent")
            if systemic.locator(".ww-level").count() or "Aucun niveau attribué" not in systemic.inner_text():
                failures.append(prefix + " niveau systémique prématuré")
            if systemic.locator("details[open]").count():
                failures.append(prefix + " panneau systémique non replié")
            if not systemic.evaluate("el => !!(document.querySelector('#ww-synthesis').compareDocumentPosition(el)&4) && !!(el.compareDocumentPosition(document.querySelector('#ww-news-title'))&4)"):
                failures.append(prefix + " emplacement systémique incorrect")
            disclosure = systemic.locator(".ww-systemic-case details").first
            disclosure.locator("summary").click()
            if disclosure.locator(".ww-systemic-interaction").count() != len(json.loads((Path(__file__).resolve().parents[1] / "Diploval_Site_Complet_v20_2_Inscription_Zoom/content/world-watch-systemic.json").read_text(encoding="utf-8"))["cases"][0]["interactions"]) or not disclosure.locator(".ww-systemic-interaction").last.is_visible():
                failures.append(prefix + " interactions incomplètes")
            if page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth + 2"):
                failures.append(prefix + " débordement horizontal du panneau ouvert")
            if not systemic.evaluate("el => [...el.querySelectorAll('[data-ww-systemic-link]')].every(a => document.getElementById(a.hash.slice(1)))"):
                failures.append(prefix + " renvoi systémique orphelin")
            page.screenshot(path=f"layout-screenshots/{browser.browser_type.name}-systemique-{width}px.png", animations="disabled")
            # Vérifier le renvoi même lorsqu’un dossier est masqué par un filtre.
            page.locator("#world-query").fill("aucun-dossier-test")
            disclosure.locator('a[href="#ww-AFR-12"]').first.click()
            if not page.locator("#ww-AFR-12").is_visible() or not page.url.endswith("#ww-AFR-12"):
                failures.append(prefix + " renvoi systémique vers dossier filtré inopérant")
            # Repartir de l'état initial pour ne pas altérer les tests historiques.
            page.goto(BASE.rstrip("/") + "/points-information/monde/", wait_until="domcontentloaded", timeout=30000)
        # Le vivant : repère autonome, hors registre et niveaux d’alerte.
        homage = page.locator('[data-ww-update="ww-vivant-raoni-20261214"]')
        if homage.count() != 1 or homage.get_attribute("data-ww-type") != "vivant":
            failures.append(prefix + " hommage Raoni absent ou mal classé")
        else:
            page.locator('[data-ww-period="all"]').click()
            page.locator('[data-ww-topic="vivant"]').click()
            # Le fil affiche six entrées à la fois, classées par publication.
            # Vérifier aussi l’accès aux entrées situées après la première page.
            more_news = page.locator("#ww-news-more")
            for _ in range(page.locator("[data-ww-update]").count()):
                if homage.is_visible() or not more_news.is_visible():
                    break
                more_news.click()
            if not homage.is_visible():
                failures.append(prefix + " hommage absent du filtre vivant")
            else:
                homage.locator("summary").click()
                if not homage.locator('a[href^="https://diploval.fr/communiques/"]').is_visible():
                    failures.append(prefix + " renvoi vers hommage non accessible")
                if page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth + 2"):
                    failures.append(prefix + " débordement de l’hommage")
            page.goto(BASE.rstrip("/") + "/points-information/monde/", wait_until="domcontentloaded", timeout=30000)
        if not page.locator("h1").first.is_visible():
            failures.append(prefix + " titre absent")
        if page.locator("main .ww-hero img").count() != 1 or not page.locator("main .ww-hero img").evaluate("el => el.decode().then(() => el.naturalWidth > 0).catch(() => false)"):
            failures.append(prefix + " visuel absent ou non chargé")
        if page.locator("link[rel=canonical]").get_attribute("href") != "https://diploval.fr/points-information/monde":
            failures.append(prefix + " URL canonique incorrecte")
        # Published codes must match the validated scoped editorial register.
        data = json.loads((Path(__file__).resolve().parents[1] / "Diploval_Site_Complet_v20_2_Inscription_Zoom/content/world-watch-analyses.json").read_text(encoding="utf-8"))
        assessments = {a["id"]: a for a in data["analyses"] if a["level"]}
        confirmed = {ident: a["level"] for ident,a in assessments.items()}
        confirmed["EUR-01"] = "1"  # historical follow-up
        expected_levels = {level:sum(l == level for l in confirmed.values()) for level in ("1","2","3")}
        alerts = page.locator('[data-world-alert]').evaluate_all("els => els.map(e => e.dataset.worldAlert)")
        regional = page.locator('[data-regional-alert]').evaluate_all("els => els.map(e => e.dataset.worldEntry)")
        actual = page.locator('[data-world-pin][data-world-level]:not([data-world-level="none"])').evaluate_all("els => Object.fromEntries(els.map(e => [e.dataset.worldPin,e.dataset.worldLevel]))")
        if sorted(alerts) != sorted(assessments) or sorted(regional) != ["EUR-01", "MOR-01"] or actual != confirmed:
            failures.append(prefix + " niveaux non validés, manquants ou doublons")
        if page.locator('[data-world-alert="AFR-01"] .ww-level-1').count() != 1:
            failures.append(prefix + " Code One Soudan absent ou dupliqué")
        if page.locator('#ww-MOR-01 .ww-level-2').count() != 1 or "Code One" not in page.locator('#ww-MOR-01 .ww-note').inner_text():
            failures.append(prefix + " code propre à Israël–Palestine et code régional confondus")
        for ident, a in assessments.items():
            card = page.locator(f'#ww-{ident}')
            panel = card.locator('.ww-assessment')
            if card.locator(f'.ww-level-{a["level"]}').count()!=1 or panel.count()!=1 or panel.locator('a[href^="https://"]').count()<3 or panel.locator(".ww-level-history").count()!=1 or "Périmètre :" not in panel.text_content():
                failures.append(prefix + " dossier validé sans code, périmètre, historique ou sources: "+ident)
        # La chronologie, les repères et l'analyse sont des panneaux distincts.
        for ident, minimum in (("AFR-01", 3), ("AFR-02", 2)):
            page.locator("#world-query").fill(ident)
            assessment = page.locator(f'#ww-{ident} .ww-assessment')
            if assessment.count() != 1:
                failures.append(prefix + f" analyse absente ou dupliquée : {ident}")
                continue
            if assessment.locator('a[href^="https://"]').count() < minimum:
                failures.append(prefix + f" sources insuffisantes : {ident}")
            label = assessment.locator(':scope > summary .ww-summary-label')
            if not label.is_visible() or label.evaluate("el => el.getBoundingClientRect().width < 125 || el.getBoundingClientRect().height > 90"):
                failures.append(prefix + f" libellé accordéon trop étroit ou découpé : {ident}")
            assessment.locator(':scope > summary').click()
            if not assessment.locator('a[href^="https://"]').first.is_visible():
                failures.append(prefix + f" sources non accessibles : {ident}")
            assessment.locator(':scope > summary').click()
        for slug in ("russie-ukraine-negociations-cessez-le-feu-et-risque-d-escalade","proche-orient-israel-palestine-iran-escalade-regionale"):
            if page.locator(f'main a.ww-link[href="/points-information/{slug}/"]').count() != 1:
                failures.append(prefix + " suivi régional dupliqué")
        page.locator("#world-reset").click()
        if page.locator('#ww-documentary-notice').count() != 1 or not page.locator('#ww-documentary-notice').is_visible():
            failures.append(prefix + " bandeau documentaire absent")
        if page.locator('.ww-background h4', has_text='Sources et état de consultation').count() != total:
            failures.append(prefix + " état des sources incomplet")
        backgrounds = page.locator('.ww-background')
        if backgrounds.count() != 57:
            failures.append(prefix + " socles documentaires mondiaux incomplets")
        for i in range(1,4):
            bg = page.locator(f'#ww-STR-{i:02d} .ww-background')
            if bg.count() != 1 or bg.locator('a[href^="https://"]').count() < 2:
                failures.append(prefix + f" socle ou références incomplets STR-{i:02d}")
        page.locator("#world-query").fill("STR-03")
        bg = page.locator('#ww-STR-03 .ww-background')
        bg.locator('summary').click()
        if not bg.locator('h4').first.is_visible() or bg.evaluate("el => el.scrollWidth > el.clientWidth + 3"):
            failures.append(prefix + " socle stratégique illisible")
        bg.locator('summary').click()
        for i in range(1,10):
            bg = page.locator(f'#ww-AME-{i:02d} .ww-background')
            if bg.count() != 1 or bg.locator('a[href^="https://"]').count() < 2:
                failures.append(prefix + f" socle ou références incomplets AME-{i:02d}")
        page.locator("#world-query").fill("AME-06")
        bg = page.locator('#ww-AME-06 .ww-background')
        bg.locator('summary').click()
        if not bg.locator('h4').first.is_visible() or bg.evaluate("el => el.scrollWidth > el.clientWidth + 3"):
            failures.append(prefix + " socle Amériques illisible")
        bg.locator('summary').click()
        for i in range(1,8):
            bg = page.locator(f'#ww-EUR-{i:02d} .ww-background')
            if bg.count() != 1 or bg.locator('a[href^="https://"]').count() < 2:
                failures.append(prefix + f" socle ou références incomplets EUR-{i:02d}")
        page.locator("#world-query").fill("EUR-06")
        bg = page.locator('#ww-EUR-06 .ww-background')
        bg.locator('summary').click()
        if not bg.locator('h4').first.is_visible() or bg.evaluate("el => el.scrollWidth > el.clientWidth + 3"):
            failures.append(prefix + " socle Caucase illisible")
        bg.locator('summary').click()
        for i in range(1,14):
            bg = page.locator(f'#ww-ASI-{i:02d} .ww-background')
            if bg.count() != 1 or bg.locator('a[href^="https://"]').count() < 2:
                failures.append(prefix + f" socle ou références incomplets ASI-{i:02d}")
        page.locator("#world-query").fill("ASI-08")
        bg = page.locator('#ww-ASI-08 .ww-background')
        bg.locator('summary').click()
        if not bg.locator('h4').first.is_visible() or bg.evaluate("el => el.scrollWidth > el.clientWidth + 3"):
            failures.append(prefix + " socle Myanmar illisible")
        bg.locator('summary').click()
        for i in range(1,8):
            bg = page.locator(f'#ww-MOR-{i:02d} .ww-background')
            if bg.count() != 1 or bg.locator('a[href^="https://"]').count() < 2:
                failures.append(prefix + f" socle ou références incomplets MOR-{i:02d}")
        page.locator("#world-query").fill("MOR-04")
        bg = page.locator('#ww-MOR-04 .ww-background')
        bg.locator('summary').click()
        if not bg.locator('h4').first.is_visible() or bg.evaluate("el => el.scrollWidth > el.clientWidth + 3"):
            failures.append(prefix + " socle syrien illisible")
        bg.locator('summary').click()
        for i in range(1,19):
            bg = page.locator(f'#ww-AFR-{i:02d} .ww-background')
            if bg.count() != 1 or bg.locator('a[href^="https://"]').count() < 2:
                failures.append(prefix + f" socle ou références incomplets AFR-{i:02d}")
        page.locator("#world-query").fill("AFR-09")
        bg = page.locator('#ww-AFR-09 .ww-background')
        bg.locator('summary').click()
        if not bg.locator('h4').first.is_visible() or bg.evaluate("el => el.scrollWidth > el.clientWidth + 3"):
            failures.append(prefix + " socle documentaire illisible")
        bg.locator('summary').click()
        page.locator("#world-reset").click()
        # The newest update is the test clock reference; no dependency on the CI wall clock.
        if page.locator('.ww-chronology').count() != total or page.locator('.ww-dates').count() != total:
            failures.append(prefix + " chronologies ou dates manquantes")
        timestamps = page.locator('[data-ww-update]').evaluate_all("els => els.map(e => Number(e.dataset.wwTime))")
        if not timestamps:
            failures.append(prefix + " évolutions historiques manquantes")
        else:
            now = max(timestamps) + 1000
            page.evaluate("(now) => { Date.now = () => now; }", now)
            for period, hours in (("24",24),("168",168),("720",720),("all",None)):
                page.locator(f'[data-ww-period="{period}"]').click()
                expected = sum(ms <= now and (hours is None or now-ms < hours*3600000) for ms in timestamps)
                if page.locator('[data-ww-update]:visible').count() != min(6,expected):
                    failures.append(prefix + f" filtre temporel {period} incorrect")
                if page.locator('#ww-news-more').is_visible() != (expected>6):
                    failures.append(prefix + " pagination incorrecte")
            if page.locator('#ww-news-more').is_visible():
                page.locator('#ww-news-more').click()
                if page.locator('[data-ww-update]:visible').count() != min(12,len(timestamps)):
                    failures.append(prefix + " affichage de la suite incorrect")
            page.locator('[data-ww-period="24"]').click()
            rings = page.locator('[data-ww-last-evolution]').evaluate_all("(els) => els.filter(e => Number(e.dataset.wwLastEvolution)<=Date.now() && Date.now()-Number(e.dataset.wwLastEvolution)<86400000).length")
            if page.locator('.ww-pin.ww-recent').count() != rings:
                failures.append(prefix + " anneaux des nouveautés incorrects")
            link = page.locator('[data-ww-update]:visible [data-ww-event-link]').first
            href = link.get_attribute("href")
            link.click()
            target = page.locator(href)
            if not target.is_visible() or page.evaluate("location.hash") != href:
                failures.append(prefix + " ouverture de la chronologie depuis une nouveauté impossible")
        q = page.locator("#world-query")
        region = page.locator("#world-region")
        svg = page.locator("#ww-map")
        page.locator("#world-reset").click()
        if cards.filter(visible=True).count() != min(6,total) or page.locator('[data-world-pin]:not(.ww-pin-hidden)').count() != total or svg.get_attribute("viewBox") != "0 0 720 360":
            failures.append(prefix + " vue initiale incorrecte")
        # Map legend must describe the actual marker fills and support direct filtering.
        palette_ok = page.evaluate("""() => [...document.querySelectorAll('[data-world-pin]')].every(p => {
            const key = document.querySelector('[data-ww-map-filter="'+p.dataset.worldLevel+'"]');
            return key && getComputedStyle(p.querySelector('.ww-dot')).fill === getComputedStyle(key,'::before').backgroundColor;
        })""")
        if not palette_ok:
            failures.append(prefix + " couleurs de légende et repères divergentes")
        recent_count = page.locator('.ww-pin.ww-recent').count()
        for level, expected in (("1", expected_levels["1"]), ("2", expected_levels["2"]), ("3", expected_levels["3"]), ("none", total-len(confirmed)), ("recent",recent_count), ("all",total)):
            control = page.locator(f'[data-ww-map-filter="{level}"]')
            control.click()
            if control.get_attribute("aria-pressed") != "true" or page.locator('[data-world-pin]:not(.ww-pin-hidden)').count() != expected or cards.filter(visible=True).count() != min(6,expected):
                failures.append(prefix + " filtre de légende incorrect: " + level)
        if page.locator('[data-ww-filter-count="all"]').inner_text() != str(total):
            failures.append(prefix + " compteurs de légende incorrects")
        # A map pin can be selected unambiguously even when nearby markers overlap.
        near_id = svg.evaluate("""el => {
            const pins=[...el.querySelectorAll('[data-world-pin]')], scale=Math.abs(el.getScreenCTM().a);
            const p=pins.find(a=>pins.some(b=>a!==b&&Math.hypot(+a.dataset.x-+b.dataset.x,+a.dataset.y-+b.dataset.y)*scale<=26));
            return p?.dataset.worldPin;
        }""")
        if near_id:
            close_pin = page.locator(f'[data-world-pin="{near_id}"]')
            close_pin.focus()
            page.keyboard.press("Enter")
            neighbors = page.locator("#ww-map-nearby-options button")
            if not page.locator("#ww-map-nearby").is_visible() or neighbors.count() < 2:
                failures.append(prefix + " accès aux repères proches absent")
            else:
                other = page.locator('#ww-map-nearby-options button[aria-pressed="false"]').first
                other_id = other.get_attribute("data-nearby-pin")
                other.click()
                if page.locator("#ww-map-open").get_attribute("href") != "#ww-"+other_id:
                    failures.append(prefix + " sélection d’un repère proche inopérante")
        page.locator("#world-reset").click()
        entry_more = page.locator("#ww-entry-more")
        if entry_more.is_visible():
            entry_more.click()
            if cards.filter(visible=True).count() != min(12,total):
                failures.append(prefix + " pagination des dossiers incorrecte")
        elif total > 6:
            failures.append(prefix + " chargement des dossiers inaccessible")
        region.select_option("Afrique")
        africa = page.locator('[data-world-entry][data-region="Afrique"]').count()
        if cards.filter(visible=True).count() != min(6,africa) or page.locator('[data-world-pin]:not(.ww-pin-hidden)').count() != africa:
            failures.append(prefix + " filtre géographique et repères désynchronisés")
        if svg.get_attribute("viewBox") == "0 0 720 360":
            failures.append(prefix + " zoom régional inopérant")
        q.fill("ethiopie")
        if cards.filter(visible=True).count() < 2 or cards.filter(visible=True).count() != min(6,page.locator('[data-world-pin]:not(.ww-pin-hidden)').count()):
            failures.append(prefix + " recherche normalisée inopérante")
        q.fill("xyz-aucun-dossier-123")
        if cards.filter(visible=True).count() != 0:
            failures.append(prefix + " recherche vide incorrecte")
        page.locator("#world-reset").click()
        if cards.filter(visible=True).count() != min(6,total) or page.locator('[data-world-pin]:not(.ww-pin-hidden)').count() != total or svg.get_attribute("viewBox") != "0 0 720 360":
            failures.append(prefix + " réinitialisation inopérante")
        # A filtered map has a single marker for this exact reference.
        q.fill("AFR-01")
        pin = page.locator('[data-world-pin="AFR-01"]')
        if pin.count() == 1:
            baseline_fill = pin.locator(".ww-dot").evaluate("el => getComputedStyle(el).fill")
            pin.focus()
            page.keyboard.press("Enter")
            if pin.locator(".ww-dot").evaluate("el => getComputedStyle(el).fill") != baseline_fill or pin.locator(".ww-selection-ring").evaluate("el => getComputedStyle(el).visibility") != "visible":
                failures.append(prefix + " sélection qui efface la couleur du niveau")
            if width > 650:
                dot = pin.locator(".ww-dot")
                dot.scroll_into_view_if_needed()
                box = dot.bounding_box()
                page.mouse.move(box["x"]+box["width"]/2, box["y"]+box["height"]/2)
                if dot.evaluate("el => getComputedStyle(el).fill") != baseline_fill:
                    failures.append(prefix + " changement de couleur au survol")
            if not page.locator('#ww-map-open').is_visible() or page.locator('#ww-map-open').get_attribute('href') != '#ww-AFR-01':
                failures.append(prefix + " sélection clavier du repère inopérante")
            page.locator('#ww-map-open').click()
            if page.evaluate("location.hash") != "#ww-AFR-01":
                failures.append(prefix + " ouverture de fiche inopérante")
            page.locator('#ww-AFR-01 .ww-back-map').click()
            before = svg.get_attribute("viewBox")
            marker = pin.locator('.ww-dot')
            diameter = marker.bounding_box()['width']
            ring = pin.locator('.ww-recent-ring')
            ring_width = ring.evaluate('el => el.getBoundingClientRect().width')
            page.locator('#ww-zoom-in').click()
            if svg.get_attribute("viewBox") == before:
                failures.append(prefix + " commande zoom inopérante")
            if abs(marker.bounding_box()['width'] - diameter) > .6:
                failures.append(prefix + " taille du repère modifiée par le zoom")
            if abs(ring.evaluate('el => el.getBoundingClientRect().width') - ring_width) > .6:
                failures.append(prefix + " taille de l’anneau modifiée par le zoom")
            page.locator('#ww-zoom-out').click()
            if abs(marker.bounding_box()['width'] - diameter) > .6:
                failures.append(prefix + " taille du repère modifiée par le dézoom")
            page.locator('#ww-fit').click()
            if svg.get_attribute("viewBox") != before:
                failures.append(prefix + " recentrage inopérant")
            # Pointer gesture simulation exercises both-finger geometry in both browsers.
            box = svg.bounding_box()
            cx, cy = box['x'] + box['width']/2, box['y'] + box['height']/2
            def pointer(event, ident, x, y):
                svg.dispatch_event(event, {"pointerId": ident, "pointerType": "touch", "clientX": x, "clientY": y, "bubbles": True, "cancelable": True, "buttons": 0 if event == "pointerup" else 1})
            pointer("pointerdown", 101, cx-25, cy)
            pointer("pointerdown", 102, cx+25, cy)
            pointer("pointermove", 101, cx-45, cy)
            pointer("pointermove", 102, cx+45, cy)
            pointer("pointerup", 101, cx-45, cy)
            pointer("pointerup", 102, cx+45, cy)
            if float(svg.get_attribute("viewBox").split()[2]) >= float(before.split()[2]):
                failures.append(prefix + " pincement inopérant")
            if abs(marker.bounding_box()['width'] - diameter) > .6:
                failures.append(prefix + " taille du repère modifiée au pincement")
            prior = svg.get_attribute("viewBox")
            pointer("pointerdown", 103, cx, cy)
            pointer("pointermove", 103, cx+16, cy+12)
            pointer("pointerup", 103, cx+16, cy+12)
            if svg.get_attribute("viewBox") == prior:
                failures.append(prefix + " déplacement inopérant")
            page.locator('#ww-fit').click()
            # Wheel zoom, with cursor anchored on the selected area.
            svg.dispatch_event("wheel", {"deltaY": -150, "clientX": cx, "clientY": cy, "bubbles": True, "cancelable": True})
            if float(svg.get_attribute("viewBox").split()[2]) >= float(before.split()[2]):
                failures.append(prefix + " zoom molette inopérant")
            if abs(marker.bounding_box()['width'] - diameter) > .6:
                failures.append(prefix + " taille du repère modifiée à la molette")
            page.locator('#ww-fit').click()
            # Wait out the intentional post-drag click suppression window.
            page.wait_for_timeout(450)
            # Exercise an actual pointer tap at the visible dot centre.
            pin.locator('.ww-dot').scroll_into_view_if_needed()
            dot = pin.locator('.ww-dot').bounding_box()
            if dot:
                if width <= 650:
                    page.touchscreen.tap(dot['x'] + dot['width']/2, dot['y'] + dot['height']/2)
                else:
                    page.mouse.click(dot['x'] + dot['width']/2, dot['y'] + dot['height']/2)
                if page.locator('#ww-map-open').get_attribute('href') != '#ww-AFR-01':
                    failures.append(prefix + " sélection par pointeur inopérante")
            else:
                failures.append(prefix + " repère non visible")
        else:
            failures.append(prefix + " repère de référence absent")
        page.locator("#world-reset").click()
        if page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth + 2"):
            failures.append(prefix + " débordement horizontal")
        for selector in (".ww-hero", ".ww-map-shell", ".ww-controls", ".ww-register"):
            item = rect(page, selector)
            if not item or item["x"] < -2 or item["right"] > width + 2:
                failures.append(prefix + f" bloc hors écran {selector}: {item}")
        # Long historical registers can exceed Firefox's 32767px screenshot limit.
        # All functional and overflow assertions above remain unchanged.
        # Capture bounded viewports at the top, the news, the map and a dossier.
        page.locator('.ww-chronology[open]').evaluate_all("els => els.forEach(el => el.open = false)")
        page.evaluate("window.scrollTo(0,0)")
        page.screenshot(path=f"layout-screenshots/{browser.browser_type.name}-monde-{width}px.png", animations="disabled")
        for selector, suffix in ((".ww-news", "nouveautes"), (".ww-map-shell", "carte"), ("#ww-AFR-01", "fiche")):
            if suffix == "fiche":
                page.locator("#world-query").fill("AFR-01")
            page.locator(selector).evaluate("el => el.scrollIntoView({block:'start',behavior:'instant'})")
            page.screenshot(path=f"layout-screenshots/{browser.browser_type.name}-monde-{width}px-{suffix}.png", animations="disabled")
        print(f"{browser.browser_type.name}: monde sous vigilance checked at {width}px")
    except Exception as exc:
        failures.append(prefix + f" erreur de contrôle: {exc}")
    finally:
        page.close()


def check_consultation_navigation(browser, width, failures):
    """Réception visuelle : aucun envoi, données fictives en mémoire uniquement."""
    routes = (
        ("dossiers/le-pouvoir-face-au-droit/", "contribution-le-pouvoir-face-au-droit-version-1-0"),
        ("dossier-numerisation.html", "contribution-numerisation-v1-1"),
    )
    for route, form_name in routes:
        page = browser.new_page(viewport={"width": width, "height": 850},
                                has_touch=width <= 430)
        prefix = f"{browser.browser_type.name} {width}px {route}: "
        try:
            page.route("**/*", lambda r: r.continue_() if r.request.method in ("GET", "HEAD") else r.abort())
            response = page.goto(BASE.rstrip("/") + "/" + route, wait_until="domcontentloaded", timeout=30000)
            if not response or response.status >= 400:
                failures.append(prefix + "page indisponible")
                continue
            # La réception est suspendue : ne pas réactiver les anciens formulaires.
            grid = page.locator(".dp-entry-grid")
            if grid.locator(".dp-entry").count() != 3:
                failures.append(prefix + "trois parcours de lecture attendus pendant la suspension")
                continue
            if page.locator(".dp-tabs button").count() != 4:
                failures.append(prefix + "quatre onglets de navigation attendus")
            for key in ("comprendre", "lire", "suites"):
                button = grid.locator(f'[data-jump="{key}"]')
                if button.locator("svg").count() != 1:
                    failures.append(prefix + f"pictogramme absent : {key}")
                button.click()
                if not page.locator(f"#panel-{key}").is_visible():
                    failures.append(prefix + f"parcours inaccessible : {key}")
                if page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth + 2"):
                    failures.append(prefix + f"débordement horizontal : {key}")
            page.locator('.dp-tab[data-panel="contribuer"]').click()
            panel = page.locator("#panel-contribuer")
            if not panel.is_visible() or "temporairement suspendue" not in panel.inner_text().lower():
                failures.append(prefix + "suspension non expliquée au public")
            if page.locator(f'form[name="{form_name}"], #dp-form').count() or panel.locator('[type="submit"]').count():
                failures.append(prefix + "ancien formulaire accessible malgré la suspension")
            if route.startswith("dossiers/"):
                trial = panel.locator('a[href="/essai-consultation-droit.html"]')
                if trial.count() != 1 or not trial.is_visible() or "sans envoi" not in trial.inner_text().lower():
                    failures.append(prefix + "lien vers l’essai sans envoi absent")
            page.screenshot(path=f"layout-screenshots/{browser.browser_type.name}-consultation-{form_name}-{width}px.png", animations="disabled")
            print(prefix + "navigation et suspension vérifiées")
        except Exception as exc:
            failures.append(prefix + f"contrôle interrompu : {exc}")
        finally:
            page.close()

def check_raoni_tribute(browser, width, failures):
    """Simulate both CET boundaries, checking the same published pages and alert palette."""
    prefix = f"{browser.browser_type.name} {width}px: hommage Raoni: "
    page = browser.new_page(viewport={"width": width, "height": 850})
    before = "2026-12-15T20:58:59Z"
    start = "2026-12-15T20:59:00Z"
    last = "2026-12-22T22:59:59Z"
    end = "2026-12-22T23:00:00Z"
    page.add_init_script(f"sessionStorage.setItem('diploval-opening-v1','1'); window.__dvTestClock = Date.parse('{before}'); Date.now = () => window.__dvTestClock")
    def clock(iso):
        page.evaluate("(iso) => { window.__dvTestClock = Date.parse(iso); window.dispatchEvent(new Event('pageshow')); }", iso)
    def active():
        return page.locator("html").evaluate("el => el.classList.contains('dv-raoni-hommage')")
    def state(expected):
        banner = page.locator("#dv-raoni-hommage")
        if banner.count() != 1 or active() != expected or banner.is_visible() != expected:
            failures.append(prefix + f"activation incorrecte à la borne (attendu {expected})")
    def color(selector, prop):
        return page.locator(selector).first.evaluate("(el, prop) => getComputedStyle(el)[prop]", prop)
    try:
        page.goto(BASE,wait_until="domcontentloaded",timeout=30000)
        state(False)
        initial = color(".home-shortcuts a", "backgroundColor")
        emblem = page.locator(".brand img").first.get_attribute("src")
        clock(start)
        state(True)
        page.wait_for_function("(expected) => getComputedStyle(document.querySelector('.home-shortcuts a')).backgroundColor === expected", arg="rgb(36, 75, 54)", timeout=3000)
        check_summary_contrast(page,width,failures)
        if page.locator(".brand img").first.get_attribute("src") != emblem:
            failures.append(prefix + "logo modifié")
        link = page.locator("#dv-raoni-hommage .dv-raoni-link")
        if link.count() != 1 or link.get_attribute("href") != "/communiques/hommage-au-chef-raoni-metuktire-une-voix-du-vivant-s-est-eteinte/":
            failures.append(prefix + "lien d'hommage absent ou incorrect")
        elif not page.request.get(BASE.rstrip("/") + link.get_attribute("href")).ok:
            failures.append(prefix + "communiqué inaccessible")
        banner = page.locator("#dv-raoni-hommage")
        if banner.bounding_box()["height"] < (165 if width <= 760 else 134):
            failures.append(prefix + "bandeau insuffisamment haut")
        portrait = banner.locator(".dv-raoni-portrait img")
        if portrait.count() != 1 or not portrait.is_visible():
            failures.append(prefix + "portrait absent")
        else:
            page.wait_for_function("() => { const img = document.querySelector(\".dv-raoni-portrait img\"); return img && img.complete && img.naturalWidth > 0; }", timeout=5000)
        if banner.locator(".dv-raoni-portrait figcaption a").count() != 2:
            failures.append(prefix + "crédit photographique ou licence absent")
        if not page.request.get(BASE.rstrip("/") + "/assets/hommage-raoni-amazonie.webp").ok:
            failures.append(prefix + "illustration inaccessible")
        if page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth + 2"):
            failures.append(prefix + "débordement horizontal")
        page.screenshot(path=f"layout-screenshots/{browser.browser_type.name}-hommage-raoni-{width}px.png", animations="disabled")
        clock(last)
        state(True)
        clock(end)
        state(False)
        page.wait_for_function("(expected) => getComputedStyle(document.querySelector('.home-shortcuts a')).backgroundColor === expected", arg=initial, timeout=3000)
        page.goto(BASE.rstrip("/") + "/points-information/monde/",wait_until="domcontentloaded",timeout=30000)
        state(False)
        selectors = [("#ww-systemic h2","color"),(".ww-level-1","borderLeftColor"),(".ww-pin-level-1 .ww-dot","fill")]
        baseline = [color(sel,prop) for sel,prop in selectors]
        clock(start)
        state(True)
        if [color(sel,prop) for sel,prop in selectors] != baseline:
            failures.append(prefix + "couleurs de vigilance modifiées")
        clock(end)
        state(False)
        print(prefix + "calendrier, restauration, lien, image et niveaux contrôlés")
    except Exception as exc:
        failures.append(prefix + f"contrôle interrompu : {exc}")
    finally:
        page.close()

def check_diplomatic_reader(browser, width, failures):
    page = browser.new_page(viewport={"width":width,"height":850}, device_scale_factor=1)
    prefix = f"{browser.browser_type.name} {width}px diplomatie: "
    try:
        for route, label, count, next_label, close_label in (
            ("/diplomatie/#paix", "Lire l’accord-cadre V0.7.1 (PDF)", 100, "Page suivante", "Fermer le lecteur"),
            ("/diplomatie/en.html#paix", "Read framework agreement V0.7.1 (PDF)", 95, "Next page", "Close reader")
        ):
            page.goto(BASE.rstrip("/") + route, wait_until="domcontentloaded", timeout=30000)
            page.get_by_role("link", name=label, exact=True).click()
            page.wait_for_function("(count) => document.querySelector('.dpv-info')?.textContent === 'Page 1 / ' + count && !!document.querySelector('.dpv-sheet canvas')", arg=count, timeout=30000)
            if page.locator(".dpv").bounding_box()["width"] > width + 2:
                failures.append(prefix + "lecteur PDF hors écran")
            if page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth + 2"):
                failures.append(prefix + "débordement horizontal")
            page.get_by_role("button", name=next_label, exact=True).click()
            page.wait_for_function("(count) => document.querySelector('.dpv-info')?.textContent === 'Page 2 / ' + count", arg=count, timeout=30000)
            page.get_by_role("button", name=close_label, exact=True).click()
            if page.locator(".dpv").is_visible():
                failures.append(prefix + "fermeture du lecteur impossible")
        print(prefix + "lecteur FR/EN, navigation, fermeture et largeur contrôlés")
    except Exception as exc:
        failures.append(prefix + str(exc))
    finally:
        page.close()

def main():
    failures=[]
    Path("layout-screenshots").mkdir(exist_ok=True)
    with sync_playwright() as p:
        for engine in (p.chromium, p.firefox):
            options = {"headless": True}
            if engine.name == "chromium":
                options["args"] = ["--no-sandbox"]
            browser=engine.launch(**options)
            try:
                for width in WIDTHS:
                    mobile=width<=430 and engine.name=="chromium"
                    page=browser.new_page(viewport={"width":width,"height":850},
                                          device_scale_factor=1, is_mobile=mobile,
                                          has_touch=mobile)
                    page.add_init_script("sessionStorage.setItem('diploval-opening-v1','1')")
                    page.goto(BASE,wait_until="domcontentloaded",timeout=30000)
                    page.wait_for_timeout(1200)
                    if width in (344,390,1280):
                        page.screenshot(path=f"layout-screenshots/{engine.name}-accueil-{width}px.png",
                                        full_page=True, animations="disabled")
                    check(page,width,failures)
                    check_identity(page,width,failures)
                    check_home_modules(page,width,failures)
                    check_summary_contrast(page,width,failures)
                    check_mobile_navigation(page,width,failures)
                    print(f"{engine.name}: responsive layout checked at {width}px")
                    page.close()
                for width in (344, 1280):
                    check_public_pages(browser,width,failures)
                    check_consultation_navigation(browser,width,failures)
                    check_world_watch(browser,width,failures)
                    check_opening(browser,width,failures)
                    check_raoni_tribute(browser,width,failures)
                check_world_watch(browser,320,failures)
                for width in (344, 768, 1280):
                    check_diplomatic_reader(browser,width,failures)
            finally:
                browser.close()
    if failures:
        for f in failures: print("ERROR:",f)
        raise SystemExit(f"{len(failures)} responsive layout regressions")
    print("Responsive layout OK: Chromium and Firefox, seven viewport widths, all sections and cards.")

if __name__ == "__main__":
    main()
