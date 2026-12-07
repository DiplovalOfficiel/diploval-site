# Assemblage V0.4 — 7 décembre 2026
Maquette autonome dérivée de la V0.3 validée, contrôle des réponses au récapitulatif par le moteur commun, données éditoriales d'exemple. Aucun formulaire réseau, aucune collecte ni stockage réel. Les identifiants d'options sont positionnels pour cette version prototype uniquement : ils doivent être stabilisés avant publication et ne jamais être réattribués. Les champs theme/help sont conservés dans le fichier de configuration, mais l'adaptateur Decap V0.2 ne les préserve pas encore : corriger avant intégration CMS. Les métadonnées de présentation restent dans la maquette. La logique d'affichage conditionnel de la maquette n'est pas encore totalement unifiée avec le moteur, qui contrôle le récapitulatif. Les essais suivants ont été exécutés dans un environnement JavaScript isolé sur données fictives :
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
