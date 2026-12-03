# Transmission — consolidation Diploval
Date : 2 décembre 2026. Branche : consolidation-points-information-v1. Ne pas fusionner main ni réactiver les automatisations sans accord explicite.
## Références
- migration/demo-autonome.html : blob 2a4170c16a06f9502e686412390903689a347489, dernier commit 7def6c3. Carte PC validée par utilisateur au commit f797fb3 (SVG direct, suppression iframe). Préserver carte et interactions. Mobile non testé.
- migration/prototype-administration.html : blob 699738dc26dc8046ce72f4ef12ddaefdfd1060ab, commit 6351ca5. Atelier local, saisie multi-dossiers, brouillon/review/validated, historique, avertissement doublons titre/date, bulletins groupés/urgents export uniquement, propositions vigilance, registre sources, dashboard, sauvegarde/restauration additive avec retour brouillon. Syntaxe contrôlée, tests navigateur complets non effectués. Pas de stockage partagé, authentification ni publication réelle.
- migration/points-information-events-v1.json : 113 événements, originaux conservés. 50 événements régionaux MOR : rattachements proposés non validés, revue des corps à terminer. 22 mises à jour sans sources directes.
- migration/points-information-sources-v1.json : 105 URL, 143 références, vérification intégrale et rapprochement sémantique à faire.
- migration/points-information-levels-v1.json : EUR-01 Code 2, MOR régional Code One, pas d'héritage individuel. 57 dossiers, 16 versions historiques.
## Administration existante
Sous Diploval_Site_Complet_v20_2_Inscription_Zoom/admin : index.html, config.yml (Decap GitHub main), pilotage/, publication-guide.js, news-tools.js. Conserver les autres fonctions. Enregistrement main peut déclencher déploiement. Ne pas exposer de secrets ni brouillons dans le répertoire public. noindex ne constitue pas une authentification.
## Prochaine étape
V1.0.7.13 : tests Node permanents de stockage, chiffrement et habilitations, puis raccordement sécurisé à administration existante. Évaluer stockage privé partagé et séparation brouillons/publication, sans modifier main. Ne pas copier l'atelier dans le répertoire publié avant décision d'accès. Puis tests fonctionnels (y compris restauration, validation, sélection bulletin, carte mobile), critères C01–C12 et états bleu/gris, contrôle de rattachements régionaux, optimisation Netlify, audit, validation humaine avant production.
## Coûts et contraintes
Netlify : relevé antérieur 138 déploiements production x15 crédits =2070 crédits, principal poste. Ne pas supprimer tests pour économiser. Préférer publication groupée et exceptions urgentes. Automatisations arrêtées sur demande, ne pas relancer. Aucun déploiement production demandé pour cette branche.
## Reprise
Lire ce fichier et récupérer les fichiers de référence sur la branche avant toute écriture. Vérifier SHA courants. Ne pas confondre syntaxe réussie avec test navigateur. Rapporter actions réelles, limites et décisions. Mettre à jour cette transmission aux jalons.

## Jalons serveur V1.0.7.9–12
- editorial-storage.mjs : aba30c0 puis 1c3fce9, contrôles simulés accès/conflit/statut et champs. Stockage workspace unique, sauvegarde intégrale avec retour brouillon ; historique serveur et transitions à développer.
- editorial-access.mjs : 402aeec, cinq contrôles simulés réussis, fournisseur de session réel absent.
- editorial-workspace.mjs : composition des modules et chiffrement existant, clé éditoriale dédiée à configurer hors dépôt. Aucun endpoint, aucun test cryptographique intégré encore exécuté. Vérifier compatibilité des champs avec prototype, rotation des clés, stockage réel et tarification.

## Reprise du 3 décembre 2026
- V1.0.7.13 : tests/editorial-workspace.test.mjs, commit 9169d8d, huit tests Node écrits mais non exécutés. Ne pas annoncer leur réussite. Le connecteur GitHub fonctionne ; transfert vers environnement Node non résolu. Sauvegarde globale remet tous les statuts à brouillon : développer opérations individuelles et transitions avec historique avant activation.
- Décision utilisateur : dissocier continuité publique et administration. Autorisation de publier les actualités et améliorations publiques vérifiées, sans réactiver les automatisations. Administration expérimentale non autorisée en production.
- PR61 fusionnée sur main, SHA 645f9a7599e71e010767cb990b9afb466cccfd1d : Ukraine, Gaza, médiation Soudan. Déploiement public non confirmé. Vérifier les sources originales et le résultat Netlify ; ne pas assimiler fusion à publication effective. Dernier bulletin daté du 2 décembre.
- Générateur public scripts/generate-world-watch.mjs : conserve les données dynamiques et les anciennes URL. Corriger l'association du niveau régional MOR au dossier MOR-01 sans supprimer le suivi régional ni ses archives. Ne pas remplacer le générateur par la maquette figée. Vérifier les dépendances de world-watch-history.mjs avant changement. Préserver la carte validée sur PC, tester mobile.
- Priorités : vérifier publication PR61, actualiser les informations vérifiées, préparer intégration publique sur branche distincte, tester avant fusion groupée ; en parallèle exécuter les huit tests serveur et corriger le stockage. Aucun redémarrage de veille sans accord explicite.

## Intégration publique — PR62
Fusion réussie sur main : 6125e46889b8522f014f24db7a8a398ce14ac45a. Neuf commits : distinction MOR régional/individuel, carte repliable, géométrie Natural Earth reprise de la maquette, pagination 12 dossiers, navigation historique/mondiale. Prévisualisation Netlify réussie et accès confirmé par utilisateur après changement de compte. Tests mobiles complets non effectués. Statut production au contrôle : []. Les deux pages restent distinctes techniquement. Ne pas réactiver la veille. Reprendre administration sécurisée, tests Node et transitions individuelles, sans déployer le prototype privé.

## Administration V1.0.7.14–17
Sauvegarde préserve les événements inchangés et refuse modification/suppression non brouillon (ee1e1e7). Transitions individuelles avec révision et habilitations (d814213,20bbe68). Auteur authentifié dans historique (9ba6b03,b7f3567,b3570cf). Deux tests supplémentaires écrits, dix tests au total non exécutés. Attention : édition après réouverture peut perdre historique ; vérifier et corriger avant activation. Aucun fournisseur de session réel, aucun endpoint public. Prochaine étape exécution Node et correction des défauts. Automatisations suspendues.

## Orientation validée le 3 décembre 2026 — simplification avant audit
V1.0.7.18–22 : conservation historique, contrôle avant écriture, protection et décisions internes des propositions de vigilance. Référentiel C01–C12 provisoire, intitulés à vérifier sur document original. Tests complets non exécutés.
Décision utilisateur : suspendre le développement du formulaire détaillé C01–C12 et des analyses contradictoires approfondies, réservés au futur module d’audit. Conserver une administration éditoriale simple : rédaction, sources, vérification, validation, historique, habilitations, proposition motivée de vigilance et publication sécurisée. Prévoir des identifiants et interfaces partagés avec le futur audit sans double saisie. Priorité aux tests réels, à la finalisation éditoriale et à une publication économique. Aucun déploiement administratif ni redémarrage des automatisations sans autorisation. Ne pas supprimer le travail existant.

## État des tests
Dix tests annoncés réussis lors de la session précédente après réception du ZIP. Conserver le rapport d'exécution local pour vérification. Les décisions de vigilance, l'intégration réelle et la publication restent à tester. Aucun déploiement ni reprise automatique.
