const documents = [
  {
    "title": "Le pouvoir face au droit",
    "date": "7 décembre 2026",
    "kind": "Publication",
    "version": "Version 1.0",
    "status": "Publié",
    "summary": "Égalité devant la loi, transparence institutionnelle, responsabilité publique et effectivité des droits citoyens.",
    "area": "institutionnelle",
    "url": "https://diploval.fr/assets/documents/le-pouvoir-face-au-droit-rapport-public-2026-12-07.pdf"
  },
  {
    "title": "La guerre, la paix et les intérêts de pouvoir",
    "date": "26 novembre 2026",
    "kind": "Publication",
    "version": "V0.2.0",
    "status": "Publié",
    "summary": "Sommes-nous aussi organisés pour construire la paix que pour préparer la guerre ? Première synthèse intermédiaire d’une étude indépendante et contradictoire de Diploval.",
    "area": "paix",
    "url": "https://diploval.fr/assets/uploads/Diploval-la-guerre-la-paix-et-les-interets-de-pouvoir-V0.2.0.pdf"
  },
  {
    "title": "Accord-cadre entre l’Ukraine et la Fédération de Russie",
    "date": "20 novembre 2026",
    "kind": "Publication",
    "version": "V01",
    "status": "Archive publique",
    "summary": "Première édition publique de la proposition indépendante de Diploval pour une cessation durable des hostilités et la prévention de la reprise du conflit.",
    "area": "paix",
    "url": "https://diploval.fr/assets/uploads/diploval-accord-cadre-ukraine-russie-v01.pdf"
  },
  {
    "title": "France – Ukraine – Russie : présence militaire française, renseignement et responsabilités démocratiques",
    "date": "17 novembre 2026",
    "kind": "Publication",
    "version": "",
    "status": "Publié",
    "summary": "Diploval analyse la présence militaire française en Ukraine, les activités de renseignement, le droit international, les responsabilités constitutionnelles et le contrôle parlementaire. Un dossier juridique et géopolitique de 24 pages examinant les faits, les positions diplomatiques et les risques d'escalade, destiné aux citoyens, aux élus et aux institutions.",
    "area": "paix",
    "url": "https://diploval.fr/assets/uploads/diploval_france_ukraine_russie_v0_1_edition_publique_corrigee_2026-11-17.pdf"
  },
  {
    "title": "Charte des fondamentaux du vivant",
    "date": "27 juillet 2026",
    "kind": "Publication",
    "version": "Version consolidée 0.2",
    "status": "En consolidation",
    "summary": "Le socle de principes qui guide les travaux de Diploval et nourrit le Codex Vitae, référentiel normatif du vivant.",
    "area": "vivant",
    "url": "https://diploval.fr/assets/documents/charte-fondamentaux-vivant-v0.2.pdf"
  },
  {
    "title": "Préparer la France sans programmer la guerre",
    "date": "Juin 2026",
    "kind": "Publication",
    "version": "Édition de juin 2026",
    "status": "Publié",
    "summary": "Préparer un pays au risque n’oblige pas à installer la guerre comme horizon mental inévitable.",
    "area": "paix",
    "url": "https://diploval.fr/assets/documents/preparer-france-sans-programmer-guerre.pdf"
  },
  {
    "title": "La cohésion nationale, un projet de société plutôt qu’un instrument de dernier recours",
    "date": "2026-12-14",
    "kind": "Communiqué",
    "version": "",
    "status": "Publié",
    "summary": "À la suite du rapport du Sénat sur la défense opérationnelle du territoire et la résilience de la Nation, Diploval ouvre une réflexion sur la transparence institutionnelle, la participation citoyenne et la cohésion nationale comme capacité stratégique permanente, au-delà de la seule préparation militaire.",
    "area": "institutionnelle",
    "url": "https://diploval.fr/assets/uploads/diploval_communique_cohesion_nationale_14-12-2026_signe_saubin_franck.pdf"
  },
  {
    "title": "Initiative de paix Russie–Ukraine : ouverture de travaux complémentaires face aux risques d’internationalisation du conflit",
    "date": "2026-12-13",
    "kind": "Communiqué",
    "version": "",
    "status": "Publié",
    "summary": "À la suite de la transmission de son initiative diplomatique du 10 décembre 2026, Diploval engage des travaux complémentaires portant sur les engagements militaires internationaux, les financements publics, les responsabilités institutionnelles et les risques d’extension géographique du conflit.",
    "area": "paix",
    "url": "https://diploval.fr/assets/uploads/diploval_communique_ravaux-complémentaires-2026-12-13.pdf"
  },
  {
    "title": "Les droits humains ne devraient jamais dépendre des circonstances",
    "date": "2026-12-10",
    "kind": "Communiqué",
    "version": "",
    "status": "Publié",
    "summary": "À l’occasion de la Journée mondiale des droits de l’homme, Diploval rappelle l’universalité de la dignité humaine et la responsabilité des institutions dans le respect effectif des droits fondamentaux.",
    "area": "institutionnelle",
    "url": "https://diploval.fr/assets/uploads/diploval_communique_droits_humains_10_decembre_2026-1-.pdf"
  },
  {
    "title": "Le pouvoir de l’information face à la responsabilité internationale",
    "date": "2026-12-07",
    "kind": "Communiqué",
    "version": "",
    "status": "Publié",
    "summary": "Diploval appelle au renforcement de la responsabilité informationnelle, de l'intégrité de l'expertise publique et des garanties déontologiques des médias, dans le respect de la liberté de la presse et de la protection des sources.",
    "area": "institutionnelle",
    "url": "https://diploval.fr/assets/uploads/diploval_communique_responsabilite_informationnelle_2026-12-07_v2.pdf"
  },
  {
    "title": "Russie–Ukraine · Prévenir un élargissement du conflit",
    "date": "2026-12-04",
    "kind": "Communiqué",
    "version": "",
    "status": "Publié",
    "summary": "Diploval appelle au maintien des communications de crise pour protéger les civils et prévenir un élargissement du conflit.",
    "area": "paix",
    "url": "https://diploval.fr/communiques/russie-ukraine-2026-12-04/Communique-Diploval-2026-12-04.pdf"
  },
  {
    "title": "France–Iran : quand les droits fondamentaux deviennent un enjeu diplomatique",
    "date": "2026-10-19",
    "kind": "Communiqué",
    "version": "",
    "status": "Publié",
    "summary": "Après les convocations croisées des ambassadeurs français et iranien des 6 et 7 octobre 2026, Diploval examine le paradoxe diplomatique et rappelle une exigence : les droits fondamentaux doivent être appliqués avec cohérence, sans établir de fausse équivalence entre les deux pays.",
    "area": "institutionnelle",
    "url": "https://diploval.fr/assets/uploads/communique_diploval_france_iran.pdf"
  }
];
