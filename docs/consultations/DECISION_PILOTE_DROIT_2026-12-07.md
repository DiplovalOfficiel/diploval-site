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

## Réception du 8 décembre — prévisualisation privée de la PR 71

La branche intègre main@3700f6d (PR 74) par 2664ffc. La comparaison de la branche à cette base ne contient aucun changement dans le répertoire du site public. Le manifeste demeure fermé.

| Contrôle | Constat |
| --- | --- |
| Isolement | Le navigateur Work a franchi la protection d’équipe Netlify sur la prévisualisation 71. La route de recette impose son domaine exact, l’identifiant du site, le contexte deploy-preview et published=false. Elle utilise un store propre au déploiement, demande eu-central-1 et une clé éphémère dérivée d’un secret aléatoire exclusivement fictif. Elle accepte une seule réponse prédéfinie. |
| Cycle réel | Sur le déploiement 6b17c5b4284df1cbb6c989b1 (fd3140e), le navigateur a obtenu 202 à la création puis 200 au retrait. Le serveur a rejoué la demande avec la même référence, relu l’enveloppe AES-256-GCM, vérifié le remplacement des réponses par la preuve du retrait, puis supprimé et relu le seul objet. Le résultat du navigateur a confirmé son absence. Ce contrôle exerce les services candidats via la page de recette. Le futur formulaire public et ses commandes de retrait restent à raccorder et à vérifier. |
| Protection anti-abus | Le journal de post-traitement de 6b17c617db9902d143372a77 montre une règle (domaine et IP, 10 requêtes / 60 secondes, HTTP 429) couvrant /api/participation, /api/participation/retrait et /recette-pr71. La première sonde HEAD et les premières lectures rapprochées ne démontraient pas le blocage. Sur le déploiement 6b17c6864b689ae9b2e98cca (2de45dd), la sonde de lecture espacée de /recette-pr71 a reçu HTTP 429 à la 11e requête. Aucun envoi sur un formulaire historique. |
| Restauration | Le restaurateur inventorie toute la destination avant la première écriture et contrôle à la fin qu’elle contient exactement les objets attendus. Un nouveau test ciblé a vérifié le refus d’un objet étranger et l’absence d’écriture. Le traitement d’un retrait postérieur à la copie avait été testé précédemment. Un stockage de sauvegarde hors Netlify et le registre durable indépendant restent à désigner, raccorder et éprouver ensemble. |
| Information des participants | Projet de notice rédigé, droits, perte de code, finalité, conservation et transferts précisés. Vérifier le contrat propre au compte et les coordonnées avant toute publication. La région demandée ne constitue pas un engagement de résidence de toutes les données dans l’UE. |

**Décision à recueillir maintenant.** Désigner le support indépendant de sauvegarde, son dépositaire et le gestionnaire de la clé de récupération. Valider l’identité et les coordonnées du responsable, les habilitations, le traitement éventuel d’opinions politiques, les garanties contractuelles et les durées proposées dans la notice. Ne transmettre aucune clé dans cette fiche.

**Réception avant ouverture.** Démontrer une restauration depuis ce support après un retrait plus récent, y compris registre indisponible, purge, blocage de la lecture avant contrôle et continuité après clôture. Figer les textes publics issus des PR 72 à 74 dans le candidat, raccorder le véritable parcours citoyen et ses droits, puis consigner les dates, le gel ciblé du seul ancien formulaire Droit et l’autorisation expresse. Aucune bascule dans cette intervention.
