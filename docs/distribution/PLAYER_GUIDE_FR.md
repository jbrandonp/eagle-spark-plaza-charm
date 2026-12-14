# Shadows of the Abyss — version de test V3.7

Ce paquet contient des exécutables Windows x64 et Linux x64 non signés, produits à partir du commit indiqué dans BUILD-COMMIT.txt. Extraire entièrement l'archive dans un dossier de son choix. Aucun installateur ni service en ligne n'est requis. Vérifier la somme SHA256 si nécessaire.

Windows : lancer shadows-of-the-abyss.exe. Linux : chmod +x shadows-of-the-abyss.x86_64 puis lancer ./shadows-of-the-abyss.x86_64.

Au menu : choisir l'un des trois emplacements et l'une des classes, puis Nouvelle expédition. Une graine facultative permet de reproduire un donjon. Les sauvegardes sont locales dans user://saves ; la précédente version de chaque emplacement sert de secours. Ne pas supprimer ce dossier pour conserver les parties.

Commandes : ZQSD/WASD/flèches, clic gauche pour déplacer/cibler, Maj+clic gauche pour frapper, clic droit et E pour les deux talents, Espace pour esquiver, F pour interagir, 1/2 pour les fioles, F5/F9 pour sauver/charger, Échap pour mettre en pause, puis reprendre ou retourner au titre. Menu Sac pour équipement, coffre, forge et réglages audio. Suite/Épreuve après victoire pour les actes suivants et défis ; Acte IV facultatif après le Régent creux. Le menu Pause permet d’exporter un code de sauvegarde 3D, à importer au titre. La version Muse est livrée séparément dans distribution/muse-space.

Benchmark Windows PowerShell : ` .\shadows-of-the-abyss.exe --resolution 1920x1080 -- --benchmark ` (sans les espaces autour de la commande). Rapport dans le dossier utilisateur Godot, sous Shadows of the Abyss/benchmarks/last.json. Pour Linux, remplacer le nom de l'exécutable. Aucun fichier de sauvegarde normal n'est modifié.

Les tests logiciels et sur machines virtuelles ne remplacent pas une validation physique ou humaine. Cette version est réservée à l'évaluation : pas une version commerciale, pas une promesse de compatibilité universelle. Les notices du moteur Godot 4.4.1 sont incluses. Les droits du jeu restent à confirmer par le propriétaire du dépôt.
