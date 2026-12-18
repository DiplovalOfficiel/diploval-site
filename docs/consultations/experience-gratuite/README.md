# Expérience fermée de quotas et sauvegarde des consultations
8 décembre 2026. Node 24, SQLite en mémoire et Web Crypto. Lancer `node --test pilote.test.mjs` depuis ce dossier. Six scénarios réussis avec deux consultations fictives. Aucun déploiement, route, tâche planifiée active, contrat accepté ou dépendance de production.

Le banc exerce des budgets estimés, un registre SQL d'alertes et une archive simulée. La réservation refuse une opération à partir de 90 % inclus, sans consommer son budget ; le franchissement prévisionnel de 70 % et celui de 90 % sont conservés une fois chacun. Les compteurs de test normalisés à 100 unités ne représentent pas l'utilisation des comptes. Aucun message électronique expédié. Aucun contenu de réponse dans les alertes.

## Passage à une recette fournisseur
- Sur des comptes dédiés et gratuits, vérifier avant toute écriture les plafonds imposés par le fournisseur, les coûts de stockage de toutes versions, les téléchargements, transactions par classe, opérations de reprise et purge. Exclure les notifications B2 de classe D. En l'absence de preuve de blocage de toute dépense, maintenir les opérations distantes fermées. Ne pas traiter une alerte différée, un plafond quotidien positif ou l'absence de carte comme une garantie de facture nulle.
- Configurer D1 en juridiction UE et un bucket B2 privé en région européenne. Réserver atomiquement avant toute tentative, rapprocher les compteurs avec les mesures fournisseur, refuser si elles sont anciennes ou manquantes. Suivre séparément chaque fenêtre fournisseur (jour UTC ou autre période confirmée), classe d'opérations et quota partagé. Préserver une marge dédiée aux retraits et à la récupération.
- Cible proposée : un déclencheur horaire Workers, lots bornés, curseur durable après confirmation de l'archive, absence de doublons vérifiée sur le fournisseur, et notification dédupliquée vers le référent. Tester envoi effectif des deux alertes, panne du canal et reprise. Le coût des contrôles eux-mêmes doit être inclus. Aucun ordinateur personnel requis pour cette cible.
- Remplacer les doubles de test par D1 et B2 privés. Écrire la contribution chiffrée et sa demande de sauvegarde dans une même transaction. Prévoir rotation et sauvegarde de la clé de récupération hors des comptes de service, habilitations par dossier et clés distinctes. Enregistrer durablement les retraits chez le prestataire indépendant avant de confirmer leur prise en compte. Prouver authenticité, fraîcheur et exhaustivité du registre indépendant avant chaque restauration. Restaurer en quarantaine, vérifier les retraits intervenus pendant la restauration avant la remise à disposition. Tester restauration après perte du compte primaire, conservation de 30 jours avec point de reprise complet vérifié avant purge des incréments devenus inutiles. Le prototype ne met pas en œuvre la purge ni la conservation réelle.
- Relever les limites CPU, quotas et factures réelles avec des seuils d'essai abaissés. Contrôler que retirer un dossier ne touche pas un autre dossier. Le code Node SQLite de ce banc ne constitue pas un adaptateur D1 déployable.

## Textes vérifiés
Le DPA Cloudflare (annexes 1 et 2) et celui de Backblaze (module 2, annexe I.B) couvrent les catégories sensibles sous garanties. D1 UE ne limite pas à elle seule le lieu de traitement des requêtes Workers. Avant ouverture, rattacher les comptes aux conditions effectivement applicables à Diploval, documenter transferts et sous-traitants, base juridique, consentement explicite lorsque nécessaire, droits, durée et notice. Soumettre l'ouverture au responsable après recette technique et juridique.

- https://www.cloudflare.com/cloudflare-customer-dpa/
- https://www.backblaze.com/company/policy/dpa-module-2
- https://developers.cloudflare.com/d1/configuration/data-location/
- https://developers.cloudflare.com/d1/platform/pricing/
- https://developers.cloudflare.com/workers/platform/limits/
- https://www.backblaze.com/docs/cloud-storage-create-and-manage-caps-and-alerts
- https://www.backblaze.com/docs/en/cloud-storage-data-caps-and-alerts
