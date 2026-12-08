# Le pouvoir face au droit — fiche de décision du pilote
7 décembre 2026. Brouillon interne pour instruction. Aucun accord d'ouverture.

## Ce qui fonctionne aujourd’hui
Le dossier public propose un formulaire historique et un essai à quatre parcours. Le formulaire Droit affiche zéro soumission en liste Netlify Forms et une date de dernière soumission. Numérisation affiche une soumission. Les vues « Spam submissions » des deux dossiers indiquent zéro soumission restante. Aucun contenu individuel consulté. Préserver les deux circuits et toutes les réponses. Refaire le décompte au moment de la bascule.

La recette Blobs rapportée par l’opérateur a vérifié la création conditionnelle, l’ETag périmé, le chiffrement, la restauration dans un deuxième espace, le refus de mauvaise clé et le nettoyage du lot opérateur. La recette de modération a confirmé création, lecture, recevabilité et analyse d’une autre fixture. Le 7 décembre, Work a supprimé cette seule fixture par la commande Delete blob ; son dossier affichait ensuite No files found. Mode ADMIN vide, trois autres variables de recette conservées en Production, valeurs hors Production retirées. Exception du scanner vérifiée en Production. Le déploiement 6b1723011698e8190ec9cc1b a publié main@b247509 en 17 secondes. Work a ouvert une session avec le compte de modération existant après le redéploiement. Le tableau privé était accessible, sans rubrique Contributions structurées ni commande de recette visible. Déconnexion effectuée.

## Contrôles de l’aperçu et du candidat
Dans Work, le panneau Contribuer du dossier ouvre l’essai et identifie le formulaire officiel. Chromium a parcouru les quatre chemins à 390 et 1280 pixels sur les ressources de diploval.fr, chargées par relais GET. Huit parcours terminés avec récapitulatif, sans débordement horizontal constaté, tentative POST, contenu localStorage/sessionStorage ni accusé de transmission. Il s’agit d’un contrôle ciblé et non d’un audit responsive global. La PR 70 a un déploiement de prévisualisation Netlify échoué au scanner, distinct du main publié.
Les 26 tests Node ciblés de la branche de réception ont réussi sur données fictives, dont la réutilisation de la même clé sous deux encodages. Les dépendances du stockage dans ces tests sont simulées. La recette opérateur réelle antérieure est consignée séparément.

## Décisions à consigner avant ouverture
| Sujet | Proposition | Condition ou décision |
| --- | --- | --- |
| Version | droit-modulaire-v1, huit axes, quatre parcours, référence documentaire Version 1.0 | Valider le texte final et les correspondances au rapport et au livret. Figer l’empreinte et les dates en heure de Paris. |
| Finalité | Instruire les apports au seul dossier et publier une synthèse non représentative | Valider les destinataires habilités par dossier et l’absence de publication individuelle automatique. |
| Responsable et droits | Contact proposé consultations@diploval.fr | Confirmer dénomination légale, coordonnées, contact joignable, procédure d’accès, rectification et retrait, réclamation CNIL. |
| Données | Choix, texte facultatif, références de version et preuve du consentement | Exclure les données de tiers et les détails sensibles inutiles, prévoir leur tri. Décider si les opinions sensibles sont nécessaires. Examiner séparément les données pénales et la nécessité d’une AIPD. |
| Fondement proposé | Consentement libre et révocable, avec demande explicite distincte de la lecture de la notice si l’article 9 s’applique | Valider les fondements, les conditions d’application et la preuve horodatée. |
| Conservation proposée | Réponses jusqu’au bilan + 6 mois, revue à 12 mois si consultation prolongée, sauvegardes et journaux 30 jours | Fixer les dates de départ, le calendrier de purge et la durée des preuves de retrait. Vérifier la faisabilité chez le prestataire. |
| Prestataire et transferts | Blobs demande eu-central-1, région Francfort documentée | Identifier le DPA applicable au compte, accès support, journaux, sous-traitants, copies et transferts. Aucune garantie globale de résidence UE établie. |
| Autorisation de bascule | Un seul pilote, l’autre consultation conserve son formulaire | Après recette technique, contrôler l’arrêt ciblé de l’ancien circuit du pilote y compris les anciens liens, préserver les historiques et autoriser expressément l’ouverture. |

## Contrôles techniques encore ouverts
- Démontrer le contexte de la fonction sur Netlify avec une recette isolée : site, domaine, contexte et statut publié. Aucune activation du manifeste public à cette fin.
- Règle candidate de 10 requêtes par minute par IP et domaine. Les règles déclarées en code sont disponibles sur tous les plans. Relever leur application effective et un 429 en environnement de recette distinct. Ne pas solliciter les formulaires historiques.
- Confirmer côté opérateur des clés distinctes, leur conservation séparée, rotation et récupération. Le candidat refuse la réutilisation d’une clé de recette configurée, y compris si son encodage diffère.
- Exécuter un cycle citoyen réel dans un environnement isolé, avec consentement, tentative répétée, accusé après confirmation, retrait et droits de lecture limités ; essayer les rôles observateur et hors périmètre si disponibles. Le retrait doit continuer après la clôture du recueil.
- Une ancienne enveloppe sauvegardée peut contenir des réponses retirées ultérieurement. Avant toute remise en service d’une restauration, tenir un registre indépendant et à jour des retraits, restaurer en quarantaine, réappliquer les retraits, vérifier l’absence des réponses, puis autoriser la lecture. Tester aussi le cas du registre absent ou périmé : la restauration doit rester isolée. Aucun dispositif indépendant de sauvegarde, de purge et de contrôle de fraîcheur n’est réceptionné.
- Conserver le manifeste à approved:false. Le client et les modules serveur candidats restent à assembler dans une version de recette isolée. Aucun raccordement de l’aperçu public au transport d’envoi.

## Sources de vérification
- CNIL, RGPD, principes et droits : https://www.cnil.fr/fr/reglement-europeen-protection-donnees/chapitre2 et https://www.cnil.fr/fr/reglement-europeen-protection-donnees/chapitre3
- Netlify, Blobs et régions : https://docs.netlify.com/build/data-and-storage/netlify-blobs/
- Netlify, limitation distribuée et contexte Functions : https://docs.netlify.com/manage/security/secure-access-to-sites/rate-limiting/ et https://docs.netlify.com/build/functions/api/
- DPA public Netlify, notamment la section 14 sur les transferts : https://www.netlify.com/pdf/netlify-dpa.pdf

## Contrôle local du 8 décembre — sauvegarde antérieure au retrait
Sur deux contributions fictives chiffrées, la restauration en quarantaine avec un inventaire de retraits plus récent conserve la contribution active et réinstalle uniquement la preuve du retrait pour l’autre. Trois tests couvrent également la destination déjà occupée, le registre périmé, le point de contrôle absent et le retrait survenu pendant la copie. Les 29 tests Node ciblés passent localement. Les copies et le point de contrôle sont des fixtures. La fonction est hors ligne et ne publie aucune restauration. En cas d’échec, isoler puis abandonner toute destination partiellement écrite. Avant exploitation, assurer une destination neuve et inaccessible, la capture durable de chaque retrait dans un registre indépendant, une source authentifiée du dernier point de contrôle, le gel ou le rattrapage des écritures jusqu’à la bascule, et une purge vérifiée. Le choix du stockage indépendant et la recette Netlify réelle restent ouverts.
