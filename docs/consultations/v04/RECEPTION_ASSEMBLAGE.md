# Assemblage V0.4 — 7 décembre 2026
Maquette autonome dérivée de la V0.3 validée, contrôle des réponses au récapitulatif par le moteur commun, données éditoriales d'exemple. Aucun formulaire réseau, aucune collecte ni stockage réel. Les identifiants d'options sont positionnels pour cette version prototype uniquement : ils doivent être stabilisés avant publication et ne jamais être réattribués. Les champs theme/help sont désormais préservés par le moteur, l'adaptateur et les nouveaux champs Decap de la branche. Les trois allers-retours complets et le refus d'une aide surdimensionnée ont été vérifiés en JavaScript isolé. Les métadonnées de présentation restent dans la maquette. La logique d'affichage conditionnel de la maquette n'est pas encore totalement unifiée avec le moteur, qui contrôle le récapitulatif. Les essais suivants ont été exécutés dans un environnement JavaScript isolé sur données fictives :
- CMS round trip droit : OK
- CMS round trip numerique : OK
- CMS round trip territoire : OK
- eight themes plus free opinion : OK
- 13 reforms plus free comment : OK
- territory text only : OK
- synthetic CMS to admission to aggregation : OK
- disabled admission refuses : OK
- conditional experience changes : OK
- standalone has no transmission : OK

La syntaxe du script complet est vérifiée. Le rendu V0.4 et les essais réels Netlify/Decap restent à réaliser. Le fichier se trouve hors du répertoire publié. Ne pas fusionner main en l'état. Préparer l'intégration générateur et les tests de non-régression, rétablir le backend CMS main au moment approprié, vérifier le stockage historique et les paramètres privés. Aucun résultat de production n'est revendiqué.

Tests reproductibles déposés : `node --test docs/consultations/v04/assembly.test.mjs`. La commande Node complète n'a pas été exécutée dans le dépôt par cette session ; les scénarios équivalents ont été évalués en JavaScript isolé. Le script autonome contient une copie du moteur au moment de sa génération ; synchroniser les modifications ultérieures avant publication.
