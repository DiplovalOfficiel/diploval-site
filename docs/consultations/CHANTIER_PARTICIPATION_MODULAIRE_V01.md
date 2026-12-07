# DIPLOVAL — Ingénierie de la participation citoyenne et institutionnelle
## Cadrage V0.1 — 7 décembre 2026

Statut : chantier de conception isolé, sans activation en production.
Base auditée : main, 945bfd958703440e54b4902862d30f2f09fa3275.

### 1. Objet
Rendre la participation compréhensible sans connaissance du dossier, conserver la possibilité de contributions contradictoires approfondies et permettre à chaque publication de configurer son parcours depuis l'administration existante. Ne pas créer de deuxième CMS. Ne pas confondre consultation indépendante et consultation officielle d'une autorité publique.

### 2. Inventaire confirmé
- Générateur : Diploval_Site_Complet_v20_2_Inscription_Zoom/scripts/consultations.mjs ; template : scripts/templates/consultation.template.
- Configuration des publications et consultations : content/publications.json sous le répertoire du site ; admin/config.yml.
- Génération des formulaires statiques Netlify et des URL des dossiers ; numérisation dispose d'une route et d'un formulaire historiques spécifiques.
- Deux consultations ouvertes dans la configuration : le-pouvoir-face-au-droit (Version 1.0), numerisation-resilience (Version 1.1).
- Administration contributions existante ; modules V0.3 B1 à B6 documentés. B6 non raccordé aux utilisateurs réels ; ne pas assimiler le développement à une validation de sécurité en production.
- Le formulaire actuel impose un type de contribution, un texte et une adresse de suivi ; vocabulaire et quatre étapes orientés vers l'argumentation experte. Son nom dépend de l'identifiant et de la version de référence, sauf exception historique numérisation.
- La consultation juridique actuellement publiée se concentre sur quatre sujets pratiques ; une extension thématique au rapport général doit être validée éditorialement et versionnée, sans élargissement silencieux.

### 3. Socle commun
Entrée claire : objectif, organisateur, portée, durée indicative mesurée, accès direct à la participation sans lecture préalable, documents facultatifs, aide, traitement et restitution. Sur mobile, une action principale visible, progression lisible, taille des cibles suffisante, clavier et lecteurs d'écran, contrastes et erreurs explicites. Pas d'affichage de section vide. Respecter les dates, statuts et références figées.

### 4. Configuration par publication (proposition, non implémentée)
Ajouter une configuration optionnelle versionnée, sans casser les champs historiques :
- présentation : introduction publique, portée, modalités, aide, visuels facultatifs ;
- parcours : avis rapide, contribution approfondie, contribution spécialisée ; chaque parcours activable ;
- modules : questions fermées neutres avec réponses nuancées et sans avis, texte libre, expérience anonymisée, proposition, source, contribution spécialisée, évaluation, territoire si pertinent ;
- chaque question possède un identifiant stable, un libellé, type, options, aide, caractère obligatoire ou facultatif ; ordre configurable ;
- thèmes propres au dossier ; aucun module ou question juridique codé en dur comme défaut universel ;
- restitution : méthode, état, calendrier uniquement s'il est validé, synthèse et suites.
Toute configuration absente conserve le comportement actuel. Prévoir validation au build et aperçu avant publication. Pas de HTML arbitraire, échappement des données.

### 5. Pilote juridique
Conserver les trois documents publics et leurs liens, la version de référence, les contributions historiques et les noms de formulaires. Première maquette : accès direct « Donner mon avis », « Comprendre les enjeux », « Lire les documents » ; espace d'avis libre et parcours argumenté. Le périmètre des quatre thèmes déjà publiés est conservé jusqu'à validation d'une extension : égalité devant le droit, responsabilité, contrôles et autres thèmes doivent être explicitement arbitrés avec les documents de référence. Questions équilibrées et possibilités de désaccord avec Diploval. Ne pas présenter une consultation comme sondage représentatif.

### 6. Données et sécurité
Avant tout changement de collecte : vérifier accès Netlify réel, sauvegarde/export autorisé, correspondance des anciens et nouveaux champs, rétention, base légale, information et droits des personnes. Ne collecter aucune donnée supplémentaire sensible par défaut, ne pas demander de données de tiers. Les contributions pouvant révéler des opinions politiques exigent une analyse RGPD spécifique (article 9 le cas échéant). Adresse de suivi non publique ; réexaminer sa nécessité avec le responsable de traitement. Aucune promesse d'anonymat si une adresse est collectée. Pièces jointes, canaux confidentiels et suivi V0.3 restent désactivés tant que stockage, habilitations, protection anti-abus et sécurité de bout en bout ne sont pas validés. Aucune contribution réelle dans GitHub ou les fixtures.

### 7. Lots et critères de réception
A. Audit et cadrage (présent document). B. Maquette et schéma configurables, intégration CMS existant. C. Génération rétrocompatible des pages et formulaires, gestion des versions et restitution. D. Tests de non-régression (deux consultations, autres publications, état ouvert/clos/à venir, liens PDF, identifiants historiques, validation et erreurs), tests clavier/mobile, essais de soumission sur environnement isolé sans données personnelles réelles. E. Test de compréhension auprès de personnes extérieures : trouver le bouton, expliquer l'objectif, contribuer sans lire le rapport, savoir ce que deviennent les données. F. Revue humaine et sécurité, validation éditoriale, déploiement contrôlé et procédure de retour arrière.
Ne pas fusionner main avant validation de la maquette et des tests. Aucune migration ni modification de données réelles dans le lot A.
