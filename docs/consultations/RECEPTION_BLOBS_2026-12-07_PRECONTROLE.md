# Réception du stockage modulaire — 7 décembre 2026

**Statut : bloquée avant exécution.** Le contrôle porte sur les prérequis de RECETTE_NETLIFY_OPERATEUR.md. Les 117 tests techniques précédemment validés sont distincts de cette recette.

| Contrôle | Constat |
| --- | --- |
| Environnement opérateur | Les deux variables de connexion requises sont absentes du processus. Le Node actif est en version 24.22.3. La procédure prescrit Node 22. |
| Projet et habilitation | Aucun accès API authentifié utilisé. Les droits effectifs sur les deux espaces restent à vérifier. |
| Localisation | Le script demande eu-central-1. Ni la localisation effective ni la garantie contractuelle applicable au projet n’ont été établies. |
| Création conditionnelle et concurrence | Création exclusive, mise à jour par ETag et rejet d’un ETag périmé non exécutés. |
| Lecture forte et inventaire | Non exécutés. |
| Chiffrement | Enveloppe AES-256-GCM et refus de déchiffrement avec une autre clé non éprouvés sur Netlify. |
| Restauration | Copie dans le second espace et relecture avec historique non exécutées. |
| Nettoyage | Aucun objet créé par cette intervention. L’effacement suivi d’une lecture forte reste à éprouver. |

Le script opérateur n’a pas été lancé. Aucune opération sur la collecte publique, la branche main ou les contributions historiques. Pour reprendre, utiliser la branche de chantier dans un environnement opérateur Node 22 avec les dépendances du dépôt et l’accès API fourni par le gestionnaire de secrets, conformément à la procédure. Joindre le résultat d’exécution séparément de ce précontrôle.
