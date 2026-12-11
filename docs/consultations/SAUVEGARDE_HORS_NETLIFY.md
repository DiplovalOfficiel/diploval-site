# Sauvegarde hors Netlify du pilote Droit

Franck Saubin est dépositaire et référent initial. Une seconde personne pourra recevoir une habilitation individuelle. Utiliser un ordinateur existant sous Linux (ou macOS après essai sur son système de fichiers), Node 22+, OpenSSL 3 et un volume privé déjà disponible qui accepte les permissions, les liens physiques et la synchronisation des écritures. Un disque externe chiffré, débranché entre deux opérations, convient à cette organisation. Aucun abonnement. Vérifier la lisibilité et l’espace disponible sur le matériel effectivement retenu.

## Trois emplacements

- Sur le support de sauvegarde, conserver les archives chiffrées et datées des enveloppes du seul pilote. Garder les copies trente jours, selon la date de création. Inventorier et effacer les archives échues après contrôle du support. Le registre de retraits couvre toutes les copies encore restaurables.
- Conserver ailleurs le moyen de récupération de la clé privée RSA de récupération et la clé applicative correspondant aux enveloppes. Le poste d’export n’a besoin que du certificat public RSA 3072 bits minimum dont Franck a vérifié l’empreinte par une voie indépendante. Utiliser une clé dédiée. Ne jamais déposer une clé dans Git, une archive de données ou un message.
- Maintenir un registre des retraits et le dernier point de contrôle sur un emplacement indépendant, authentifié, accessible en écriture au seul opérateur habilité. Une copie ancienne du registre et de son empreinte peut paraître cohérente. La fraîcheur doit être établie par une source autorisée à jour au moment de la restauration et de sa promotion.

## Archiver et éprouver une restauration

L’outil reçoit un export privé cohérent des enveloppes Netlify (tableau JSON de paires id/envelope). Le registre contient des enveloppes de retrait uniquement. L’export doit couvrir toutes les pages du préfixe du pilote, vérifier les ETag par lecture forte, et être réalisé sous gel des écritures ou avec un journal permettant de combler les changements. Le branchement de cette source en exploitation et du registre durable doit être réceptionné avant l’ouverture.

    node docs/consultations/v02/offline-backup.mjs archiver snapshot.json copie-datee.cms certificat-public.pem EMPREINTE_SHA256
    node docs/consultations/v02/offline-backup.mjs archiver retraits.json retraits-dates.cms certificat-public.pem EMPREINTE_SHA256

L’empreinte SHA-256 affichée identifie l’inventaire d’origine. Conserver séparément le point de contrôle authentifié au format JSON avec les propriétés snapshot et withdrawals. Pour chaque sauvegarde candidate, associer son empreinte approuvée à celle du registre **le plus récent**, y compris les retraits postérieurs. Aucun point de contrôle de confiance disponible implique le maintien de la fermeture. Le programme contrôle à nouveau le point avant de terminer.

    node docs/consultations/v02/offline-backup.mjs restaurer copie-datee.cms retraits-recents.cms controle.json /support-separe/cle-applicative /support-separe/recuperation.pem /espace-prive

Les archives utilisent AES-256-GCM et RSA-OAEP/SHA-256. Pour une clé PEM protégée, DIPLOVAL_BACKUP_PASSPHRASE_FILE désigne un fichier privé sur le support séparé. Pour relever l’empreinte publique, utiliser openssl x509 -in certificat-public.pem -noout -fingerprint -sha256. La destination est un nouveau dossier privé contenant uniquement des enveloppes. Une restauration interrompue reste en quarantaine. Inventorier et détruire cette quarantaine après vérification. Pour toute promotion, geler les écritures ou rattraper tous les nouveaux retraits jusqu’au dernier instant. Si la source primaire est perdue et que la fraîcheur du registre indépendant ne peut être démontrée, aucune remise en lecture.

## Réception matérielle

Eprouver une copie sur le support de Franck, déconnecter la source, récupérer les clés par le moyen séparé, restaurer avec un retrait postérieur, contrôler le maintien d’un témoin actif, tester le refus d’un registre périmé, puis vérifier la purge du lot fictif et les possibilités de purge réelle du support. Planifier les copies et contrôler leur dernière réussite. Une purge logique sur SSD ne garantit pas l’effacement physique de tous les blocs.

## Export opérateur en lecture seule

Depuis un poste déjà habilité au projet et disposant déjà de NETLIFY_AUTH_TOKEN dans son contexte sécurisé, la commande suivante produit directement une archive. Ne créer aucun nouveau jeton pour cette opération. Elle vérifie deux fois les identifiants, relit les ETag, ne déchiffre aucun contenu et ne modifie aucun objet. Un gel ou un mécanisme de rattrapage reste nécessaire pendant la capture. Sans accès existant approprié, le branchement opérateur reste fermé.

    node docs/consultations/v02/export-pilot-backup.mjs copie-datee.cms certificat-public.pem EMPREINTE_SHA256

Aucune tâche planifiée sur le poste, aucune souscription, aucun export de production et aucune rotation de clé n’ont été réalisés lors de la recette fictive.

Pour exporter les preuves de retrait actuelles sous le même gel, ajouter les arguments retraits et le chemin privé de la clé applicative. Dans ce mode, le processus habilité examine en mémoire le type de chaque objet du pilote. Seules les enveloppes des preuves de retrait apparaissent dans le fichier de sortie. Aucun contenu individuel n’est journalisé.

    node docs/consultations/v02/export-pilot-backup.mjs registre-date.cms certificat-public.pem EMPREINTE_SHA256 retraits /support-separe/cle-applicative

Un export périodique peut manquer un retrait intervenu juste avant la perte de la source. Il ne prouve donc pas à lui seul que le registre indépendant est à jour. Pour remettre des données en lecture après une perte totale, il faut une preuve indépendante de chaque retrait acquitté. En son absence, garder la restauration hors ligne. Cette condition reste à éprouver avec le matériel de Diploval.
