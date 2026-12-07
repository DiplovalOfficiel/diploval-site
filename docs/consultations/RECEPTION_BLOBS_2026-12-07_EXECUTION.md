# Réception réelle Netlify Blobs — 7 décembre 2026

## Résultat transmis par l'opérateur
Exécution locale sur Linux, Node 22.23.5, npm 10.9.9, dépendances installées avec npm install --ignore-scripts. Jeton temporaire et Site ID injectés dans l'environnement du processus ; variables retirées après exécution. Aucun secret consigné.

Sortie du terminal communiquée par le responsable :
> RECETTE BLOBS VALIDÉE — écritures conditionnelles, inventaire, chiffrement, restauration, refus de clé incorrecte et nettoyage. Région demandée : eu-central-1.

Cette sortie est le résultat rapporté de l'exécution réelle du script docs/consultations/recette-netlify-blobs.mjs, et non une exécution indépendante par le connecteur GitHub.

## Réception
- Accès API aux deux espaces de recette : réussi.
- Création exclusive, lecture forte, mise à jour par ETag, refus ETag périmé, inventaire : réussis selon la sortie.
- Enveloppe AES-256-GCM, restauration distincte, refus de mauvaise clé : réussis.
- Suppression des objets fictifs et contrôle d'absence : réussis.
- Région demandée : eu-central-1. Garantie contractuelle, localisation effective et éventuels transferts restent à vérifier.
- Révocation du jeton temporaire confirmée par le responsable après exécution.
- Aucun changement de main ou d'activation publique effectué dans cette intervention.

## Suite
Le stockage réel de recette est éprouvé. Restent notamment le raccordement des fonctions et de l'interface d'envoi, les droits réels par dossier, la preuve et le retrait du consentement si retenu, la limitation distribuée, les sauvegardes indépendantes et la procédure de purge, puis la recette de bout en bout avec données fictives. Ne pas confondre réception du stockage et réception finale du service. L'ancien formulaire demeure en place jusqu'à bascule validée.
