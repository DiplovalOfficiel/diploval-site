"use strict";
const EN=document.documentElement?.lang==="en";
const tr=(fr,en)=>EN?en:fr;
const translationsDocs=[
["Power in the face of law","Equality before the law, institutional transparency, public responsibility and the effective exercise of citizens’ rights."],
["War, peace and interests of power","Are we as well organised to build peace as to prepare for war? First interim summary of an independent, critically reviewed Diploval study."],
["Framework agreement between Ukraine and the Russian Federation","First public edition of Diploval’s independent proposal for a lasting cessation of hostilities and prevention of renewed conflict."],
["France–Ukraine–Russia: French military presence, intelligence and democratic responsibilities","Diploval analyses the French military presence in Ukraine, intelligence activities, international law, constitutional responsibilities and parliamentary oversight. A 24-page legal and geopolitical dossier examining facts, diplomatic positions and risks of escalation, intended for citizens, elected representatives and institutions."],
["Charter of the Fundamentals of the Living World","The foundation of principles that guides Diploval’s work and informs Codex Vitae, its normative framework concerning the living world."],
["Preparing France without programming war","Preparing a country for risk does not require making war an inevitable mental horizon."],
["National cohesion: a societal project rather than a last-resort instrument","Following the Senate report on operational defence of the territory and national resilience, Diploval opens a reflection on institutional transparency, civic participation and national cohesion as a permanent strategic capacity, beyond military preparedness alone."],
["Russia–Ukraine peace initiative: further research into the risks of internationalisation of the conflict","Following the submission of its diplomatic initiative on 10 December 2026, Diploval begins further research on international military commitments, public funding, institutional responsibilities and risks of geographical expansion of the conflict."],
["Human rights should never depend on circumstances","On Human Rights Day, Diploval recalls the universality of human dignity and the responsibility of institutions to ensure fundamental rights are respected in practice."],
["The power of information and international responsibility","Diploval calls for stronger information responsibility, integrity of public expertise and ethical safeguards for media, respecting press freedom and protection of sources."],
["Russia–Ukraine: preventing a widening of the conflict","Diploval calls for maintaining crisis communications to protect civilians and prevent the conflict from spreading."],
["France–Iran: when fundamental rights become a diplomatic issue","Following the reciprocal summoning of French and Iranian ambassadors on 6 and 7 October 2026, Diploval examines the diplomatic paradox and recalls the need for consistent application of fundamental rights, without establishing a false equivalence between the two countries."],
["From reflection to action: Diploval launches its international peace initiative","Diploval announced the initial electronic submissions and acknowledgements of receipt, marking the launch of its independent international initiative for de-escalation and lasting peace."]
];
const translationsEvents=[
["National cohesion and resilience","Publication of a reflection on institutional transparency, civic participation and national cohesion."],
["Launch of further research","Diploval documents continued research into risks of internationalisation of the conflict. The peace initiative remains in place."],
["Initial international submissions","Diploval announces the electronic submission of its first diplomatic dossiers. No agreement by recipients is presumed."],
["Acknowledgements of receipt","The statement announces acknowledgements of receipt. It reports neither official negotiations nor formalised cooperation."],
["Human Rights Day","Diploval recalls the universality of human dignity and the responsibility of institutions."],
["Power in the face of law","Publication of the study on the effective exercise of rights, transparency and accountability in public action."],
["Preventing a widening of the conflict","Diploval statement on the need to maintain crisis communications and protect civilian populations."],
["War, peace and interests of power","Publication of summary V0.2.0 on conflict prevention and resolution."],
["First public edition of the framework agreement","Independent 25-article proposal in the form of a non-negotiated draft."],
["France–Ukraine–Russia analysis","Public study of the legal, geopolitical and democratic dimensions of international commitments."],
["France–Iran: fundamental rights","Statement on the need for consistency in the application of fundamental rights."],
["Charter of the Fundamentals of the Living World","Foundation of findings and principles guiding Diploval’s work, under consolidation."]
];
const typeEN={"Projet non négocié":"Unnegotiated draft","Archive publique":"Public archive","Publication":"Publication","Communiqué":"Statement","Travaux":"Research","Transmission":"Submission","Réception":"Acknowledgement of receipt","Coopération":"Formalised cooperation","Publié":"Published","En consolidation":"Under consolidation","Version consolidée 0.2":"Consolidated version 0.2","Édition de juin 2026":"June 2026 edition"};
const localLabel=x=>EN?(typeEN[x]||x):x;
const months={"janvier":"January","février":"February","mars":"March","avril":"April","mai":"May","juin":"June","juillet":"July","août":"August","septembre":"September","octobre":"October","novembre":"November","décembre":"December"};
const localDate=d=>EN?d.replace(/janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre/gi,x=>months[x.toLowerCase()]):d;
