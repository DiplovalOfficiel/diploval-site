# Architecture cible de participation de Diploval
Décision de conception du 8 décembre 2026. Mise en œuvre conditionnée à la décision d’hébergement, à la réception technique et à l’autorisation d’ouverture de chaque consultation.

## Parcours et limites du service

Le site éditorial publie le dossier, les PDF, la version de référence, l’état de la consultation et un lien vers une origine de participation dédiée. L’essai utilise uniquement des données en mémoire. Les contributions, codes et réponses administratives circulent directement entre le navigateur et le service dédié en HTTPS. Aucun relais du contenu par l’hébergeur éditorial, par les statistiques, par une copie de notification ou par le courriel. Une panne du service de participation laisse le dossier public consultable.

Le navigateur utilise une API de même origine que le questionnaire. La réception retourne 202 et la référence après écriture conditionnelle et relecture forte ; un nouvel essai du même envoi utilise la même référence. Le retrait vérifie le justificatif et rend un accusé seulement après confirmation de l’état durable. Le service de droits demeure accessible après fermeture du recueil. L’administration existante ouvre une vue authentifiée : le service de participation vérifie lui-même les habilitations individuelles par dossier. Aucun secret serveur dans le navigateur, les URL ou les journaux.

## Répartition des responsabilités

| Composant | Responsabilité | Condition pour changer de prestataire |
|---|---|---|
| Registre de consultations | Identifiant stable de dossier, versions de questionnaire, de notice et de consentement, dates, empreinte et autorisation expresse. Distinguer essai, réception ouverte, suspension et clôture. | Conserver ces identifiants, les textes publics et la preuve de la version utilisée. Aucune ouverture par simple déploiement. |
| Services métier existants | Validation, consentement, idempotence, retrait, instruction par dossier et conservation. | Garder les mêmes contrats de requête et de réponse et les tests existants. |
| Adaptateur de stockage privé | Créer si absent, lire fortement avec version, remplacer si version concordante, lister par dossier avec pagination, purger selon la politique. Chiffrement applicatif et clés propres au contexte. | Refaire uniquement les tests d’intégration de l’adaptateur et les contrôles d’isolation. |
| Sécurité et exploitation | Vérifier origine et identité, limiter par IP et domaine, gérer les pannes, borner la taille et la durée des traitements. Produire des mesures sans contenu, code de retrait ni courriel. | Recette sur le fournisseur retenu ; aucune transposition automatique du résultat 429 obtenu sur Netlify. |
| Sauvegarde et retraits | Format d’export indépendant composé d’enveloppes chiffrées ; archives automatisées et chiffrées chez Backblaze B2 EU Central, avec clé de récupération conservée séparément. | Avant remise en lecture, recouper toute ancienne copie avec un registre indépendant et à jour des retraits, restaurer en quarantaine et contrôler le témoin actif ainsi que la purge. |

## Application à Cloudflare, étude sans engagement

Un Worker dédié peut porter l’API ; R2 Standard privé en juridiction UE peut porter les enveloppes. Préférer un accès direct à une origine dédiée ; aucune migration de la zone DNS principale n’est nécessaire pour une recette sur l’origine du prestataire. Éprouver les conditions d’écriture, le chiffrement, la redirection vers l’administration et le refus des accès hors dossier. La restriction UE de R2 concerne les objets. Établir séparément les lieux d’exécution, les journaux, les accès d’assistance, leurs durées et les conditions du compte. Le DPA mentionne les opinions politiques ; joindre à la décision la version applicable, le périmètre des services et l’analyse du traitement. Le limiteur standard des Workers compte localement par point de présence. Chiffrer et tester un compteur partagé si un seuil global est exigé. Aucun compte, abonnement ou ressource payante à créer à ce stade.

[Contrat Cloudflare](https://www.cloudflare.com/cloudflare-customer-dpa/) · [Juridiction R2](https://developers.cloudflare.com/r2/reference/data-location/) · [Limitation des Workers](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) · [Tarifs](https://developers.cloudflare.com/workers/platform/pricing/)

## Réutilisation pour un prochain dossier

1. Créer le manifeste du dossier fermé, avec finalité, versions, habilitations, calendrier et règles de purge. Réutiliser le moteur de questionnaire.
2. En espace isolé, vérifier un envoi fictif et sa répétition, un retrait après clôture, le refus hors dossier, la limitation réelle et la restauration d’une copie antérieure au retrait.
3. Vérifier la notice, les contrats et la récupération indépendante des clés sous la responsabilité initiale de Franck Saubin. Éprouver une reprise hébergée sans ordinateur personnel.
4. Recueillir l’accord explicite de Diploval, publier l’état et le lien du seul dossier concerné. Prévoir la suspension réversible des admissions à l’entrée du service indépendamment du rendu des pages et des versions déjà distribuées. Préserver les données historiques chez leur dépositaire et l’exercice des droits.

Le choix final du fournisseur, le provisionnement et une éventuelle ouverture font l’objet de décisions distinctes.

Étude de la cible prioritaire : [Workers, R2 et B2 EU Central](ETUDE_PARTICIPATION_AUTONOME_B2.md).
