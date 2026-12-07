# Réception et passage en production — 7 décembre 2026

## Réception constatée
- Commit testé : 3c64d15431e22dabfce7f929f000248603ab91bb.
- GitHub Actions : https://github.com/DiplovalOfficiel/diploval-site/actions/runs/47883445671.
- Node : 104 tests, 104 réussis, aucun ignoré.
- Navigateur : huit scénarios public/admin, Chromium/Firefox, 390/1280 px, tous réussis. API simulée et aucune transmission réelle.
- Présentation historique : PR 66 fusionnée sur main au commit 8c45b9bb8c4012dce63404929086dccfaf5ecfd0. Au moment du contrôle, statut de commit pending sans statut Netlify ; publication effective non démontrée.
- La comparaison avec la référence PR 67 avait montré 106 erreurs visuelles préexistantes identiques. Ne pas les masquer ni les attribuer au chantier modulaire.

## Périmètre exact
Le générateur peut afficher le questionnaire candidat en aperçu isolé ; il continue de générer le formulaire historique par défaut. Le client de prévisualisation ne transmet aucune donnée. Le service interne compose collecte, chiffrement, modération et analyse. Le pont d'administration et l'interface sont préparés, mais la fonction Netlify existante ne leur injecte pas de fournisseur réel. Il n'existe pas de point d'entrée de collecte modulaire opérationnel. La configuration Decap de la branche pointe encore vers la branche d'essai.

## Ordre de finalisation (pas de nouveau chantier de conception)
1. Ouvrir Netlify, contrôler le site de production, le dépôt et la branche main, l'état de déploiement du commit 8c45b9bb et les éventuels crédits/erreurs. Vérifier les deux pages publiques sans transmettre de contribution.
2. Examiner les paramètres du stockage privé et la région, les habilitations existantes, les possibilités de sauvegarde/restauration/effacement et les limites de requêtes. Ne jamais copier les secrets ou les contributions réelles dans GitHub, les logs ou la conversation.
3. Finaliser les décisions de traitement : information, base légale et éventuelles conditions art. 9 RGPD, durée de conservation, droits, contact facultatif ou distinct. Valider le questionnaire candidat et sa référence éditoriale ; ne pas assimiler prototype à questionnaire publié.
4. Mettre en place le point d'entrée HTTP de collecte et le fournisseur de stockage chiffré, le registre de versions côté serveur, les habilitations et le catalogue/énumération des enregistrements filtrés. Prévoir limitation distribuée, contrôle d'origine, taille de requête, accusé après confirmation, refus hors calendrier. Laisser désactivé par défaut. Aucun accès de prévisualisation aux données de production. Vérifier les droits effectifs plutôt que les seuls tests simulés.
5. Intégrer le client d'envoi réel et l'administration, afficher les libellés de questions/options figés avec les identifiants, ajouter la recette intégrale sur stockage d'essai distinct et test de restauration. Décider comment rendre accessibles les historiques et les demandes de suivi/droits. Pas de publication automatique.
6. Préparer une branche de réception issue du main courant, intégrer seulement les fichiers utiles, rétablir backend Decap main, isoler les brouillons sensibles, refaire la construction et les tests. La branche de développement a 56 commits propres et 4 de retard au moment de ce relevé ; ne pas fusionner en bloc sans examen.
7. Basculer une seule consultation pilote après validation explicite du traitement, du questionnaire et de la recette. Aucun double formulaire actif. Désactiver l'ancien circuit de réception pour cette consultation dans l'infrastructure si possible, y compris les anciens liens/direct POST ; conserver les historiques et une procédure de retour arrière. Ne pas supprimer les anciennes réponses ni les migrer destructivement. Étendre ensuite par dossier.

## Accès manquant
Le connecteur GitHub permet de travailler sur le code et de lire les résultats CI. L'accès direct aux réglages privés Netlify n'est pas disponible dans cette conversation ; une session Work avec navigateur et autorisation de l'administrateur, ou une intervention manuelle sur Netlify, est nécessaire pour confirmer les paramètres réels. Ne pas demander de mot de passe, clé personnelle, jeton ou clé de chiffrement dans le chat.

## Reprise après contrôle Netlify par Work — 7 décembre 2026
Le compte rendu transmis par le responsable confirme le déploiement de main@8c45b9b (13 secondes) et l'ouverture des deux parcours historiques sans envoi. Blobs n'affichait aucun espace, Database proposait une création. Ne pas en déduire une absence de données historiques Netlify Forms. Région, droits réels et restauration non vérifiés.
Le fichier droit-candidat-v1.json (blob 5df14afcdbd08e6075a2b965d9ca5a5c07aa0eb7) est retenu comme référence technique pour la recette interne, sur la base de l'accord de poursuite dans la discussion. Son contenu reste inchangé et non publié. Vérification de compréhension par des non-spécialistes et validation éditoriale définitive avant ouverture. Aucun accord d'ouverture de collecte n'est déduit de cette reprise.
Contrôleur HTTP interne public-intake-handler.mjs et tests déposés : désactivation par défaut, origine, méthode, limite de 32 Kio en lecture, fournisseur distribué de limitation obligatoire, accusé seulement après confirmation. Aucune fonction Netlify exportée ou activée. Le choix du stockage et le registre de traitement restent ouverts.
