# Recette opérateur Netlify Blobs

Exécuter depuis une copie de la branche chantier-participation-modulaire-v01 avec Node 22 et les dépendances du dépôt installées. Ne pas exécuter depuis le site public ou une CI. Le script ne crée aucun endpoint, ne déploie rien et ne lit pas les réponses historiques. Les deux espaces fictifs sont autorisés par liste fermée ; le stockage de production est interdit. Il utilise un identifiant aléatoire et efface uniquement ses propres objets, même en cas d'erreur. Des espaces vides peuvent subsister.

Accès : obtenir le Site ID du projet Netlify et utiliser un accès API autorisé, injecté localement dans NETLIFY_SITE_ID et NETLIFY_AUTH_TOKEN via le gestionnaire de secrets de l'opérateur. Aucun secret dans le chat, les commandes enregistrées, les fichiers GitHub ou les journaux. Révoquer un jeton temporaire à l'issue de l'opération. Vérifier les permissions du jeton et le projet ciblé avant exécution.

Commande (variables de connexion déjà disponibles dans l'environnement sécurisé) :

```sh
DIPLOVAL_RECETTE_BLOBS=OUI node docs/consultations/recette-netlify-blobs.mjs
```

Le script vérifie les écritures conditionnelles, lecture forte, inventaire, chiffrement, restauration d'un enregistrement fictif avec historique dans un second espace, refus d'une mauvaise clé et effacement vérifié. Il ne prouve pas une sauvegarde indépendante exhaustive ni une région contractuelle : contrôler aussi la localisation, le DPA et les droits réels sur Netlify. En cas d'erreur, ne pas activer la collecte ; consigner uniquement l'étape et la référence fictive signalée, jamais les secrets.

Le résultat doit être joint au dossier de réception. Ne pas activer la production sur la seule base de ce test. Les droits, règles de traitement, retrait, sauvegarde indépendante, protection anti-abus et raccordement client réel demeurent à valider.
