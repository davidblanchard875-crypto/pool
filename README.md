# batle racoon duty x3d

Modèle 3D et animations dans `pool.glb`. Répliques comiques dans `pool_dialogues.srt`.

## Prototype FPS

Ouvrir `index.html` dans un navigateur Windows, sans build ni dépendance externe. Prototype 2,5D inspiré de Call of Duty.

- Style visuel cyberpunk néon inspiré de Cyberpunk 2077 4K ray tracing : reflets au sol, brume, pluie et HUD néon. C’est une approximation, pas un moteur ray tracing.
- Performance graphique : mode automatique qui passe en qualité économique après des frames lentes, avec résolution interne plafonnée, moins de rays et effets allégés. Touche `K` pour cycle automatique, élevé ou économique.
- Personnages jouables : Gwaenosaure, The Ironic Mask, POOL, Fantôme et Magicien avec portraits dans le HUD. Sélection au démarrage par clic ou touches 1/2/3/4/5 ; touche P pour changer de perso.
- Pouvoirs/capacités : E ou D-pad bas active la capacité sélectionnée avec un cooldown de 10 secondes. T ou L3+R3 change de compétence ; les tiers commun, rare, épique et légendaire augmentent la puissance et se débloquent avec le score. Un coéquipier IA attaque les ennemis ; utiliser une capacité près de lui active une synergie avec soin et boost de dégâts.
- Fantôme et Magicien : le Fantôme se téléporte à travers les murs ; le Magicien invoque des créatures temporaires et dispose d’un grimoire procédural de **10 000 000 000 000 combinaisons de sorts**, classées par famille, puissance et rareté avec tri et filtrage à la demande.
- Sorts du Magicien : `T` ou `L3+R3` change de sort, `U` change le tri (rareté, puissance, type), `Y` ou le bouton Y lance le sort courant ; le HUD affiche sa famille, sa puissance, sa rareté et son cooldown.
- IA évolutive du coéquipier PNG : observe ton style de jeu, mute ses traits entre les rounds et corrige son rôle (DPS, tank ou soigneur) selon tes PV, ta précision et ton camping. Sa génération est visible dans le HUD.
- Pack IA avancé : Director AI ajuste la difficulté, les ennemis combinent utility AI et apprentissage par récompenses, A* et prédiction guident leurs déplacements, une escouade génétique évolue entre les rounds, les boss changent de phase et des missions narratives apparaissent.
- Contenu procédural visible : l’IA génère des renforts, coffres légendaires, boosts, blackouts, primes et soins, avec un journal HUD limité et un sandbox sans accès externe.
- Décor destructible : POOL utilise sa compétence d’opérateur pour détruire les blocs `D` dans sa direction, avec des débris et un flash. Les murs `#` restent indestructibles.
- Système de trahison : en cours de round, le coéquipier IA peut rejoindre l’équipe ennemie et devenir un ennemi à éliminer (200 points). La trahison applique aussi un malus aléatoire : -20 PV, -100 points, -10 munitions, ralentissement 10 s ou capacité bloquée 15 s.
- Butin à la mort des ennemis : PV, munitions, bonus de score ou équipement récupérable automatiquement au contact.
- Coffres de butin pendant les rounds : apparaissent toutes les 25 secondes et s’ouvrent au contact (arme, soin, utilitaires ou score).
- Pack progression : arbre générique (touches 7/8/9), rareté du loot avec multiplicateurs, crafting (touche X, 3 matériaux) et réputation avec niveaux de bonus.
- Arbres exclusifs : plusieurs nœuds par personnage, débloqués avec les touches 4/5/6, la touche 0 pour le prochain nœud ou le croisement du D-pad sur manette, avec prérequis et coûts croissants. Les capacités exclusives débloquées rejoignent la rotation T.
- Compétences légendaires exclusives : Néant Gravitaire, Pluie de Météores, Aegis Solaire, Singularité Arc-en-Ciel, Portail du Vide, Roi des Clones, Arrêt du Temps, Essaim Spectral et Dragon Cosmique. Ce sont des nœuds finaux ×3 avec cooldown allongé.
- Pack combat : boss de round, factions (touche L), rôles des coéquipiers (DPS/tank/soigneur), stats aléatoires des armes et événements dynamiques (blackout, météore, tempête).
- Pack PvP : prototype de duel local dans `pvp.html` — P1 WASD + Espace, P2 flèches + Entrée, R pour recommencer.

- 12 000 arènes générées procéduralement, petites ou grandes.
- Mode Mutation (touche M ou bouton Y) : arènes modifiées toutes les 6 secondes et monstres plus rapides et résistants.
- Anti-triche côté client : événements scriptés ignorés, vitesse et précision suspectes détectées, manette standard validée. La protection complète contre wallhack/Cronus nécessite un serveur autoritaire.
- Armes classiques : Pulse-9, Swift-9, AK-47, M4A1, Desert Eagle, Ragdrain, MP5, UMP45, Longshot, AWP, Boomstick et RPG-7.
- Arsenal spécial : Railgun Nova perforante, Tesla Coil en chaîne, Plasma Lobster incendiaire, Poulet Rubber, Disco Ballistic, Spaghetti Cannon, Toxik Pen, Dream Dart, Trojan Key, EMP Toaster, Cluster Cupid et Boum-Boum. Effets de gaz, sommeil, ralenti, piratage, explosions et confettis.
- Dual wield (touche F ou clic de stick droit) : tire les deux armes du loadout simultanément.
- Escalade : Ctrl ou L3 active le mode ; le joueur franchit tous les obstacles intérieurs, monte en altitude et peut tirer pendant la progression. Le tir à travers les murs exige une altitude réelle ; les PNG au sol approchent la case libre et disposent d’attaques anti-altitude à portée réduite et avec dégâts diminués. Les bords de l’arène restent bloqués.
- Utilitaires : Pulse, Semtex, Molotov, Flashbang, gaz toxique, fumigène, EMP, cluster, confettis, Sticky Bomb et C4. G lance l’utilitaire actuel, H change d’utilitaire, C pose le C4.
- Loadout : Q change l’arme active, 1/2 cyclent les deux slots, V utilise le couteau.
- Modes de jeu : Tab ou bouton Back cycle entre élimination, survival, capture et extraction.
- Progression : le score débloque progressivement les armes.
- Récompenses de round basées sur le temps restant, la précision et les éliminations.
- Pièges muraux, événements périodiques, zone chaude et rounds limités à 2 minutes.
- Système anti-campeur : avertissement après 8 secondes immobile, puis dégâts et envoi d’un ennemi après 12 secondes.

### Contrôles

- Clavier/souris : WASD pour déplacer, souris pour viser, clic pour tirer, R pour recharger, Shift pour courir, Ctrl pour l’escalade, T pour changer de compétence ou de sort du Magicien, Y pour lancer un sort du Magicien, E pour l’activer, 4/5/6 pour les nœuds exclusifs, 0 pour le prochain nœud, 7/8/9 pour l’arbre générique, K pour changer la qualité graphique.
- Manette Windows : stick gauche pour déplacer, stick droit pour viser, A/RB/RT pour tirer, B pour recharger, X pour l’utilitaire, LB pour le couteau, LT pour le C4, L3 pour l’escalade, L3+R3 pour changer de compétence ou de sort du Magicien, bouton Y pour lancer un sort du Magicien, D-pad gauche+droite pour débloquer le prochain nœud exclusif, Back pour changer de mode, D-pad haut pour changer d’utilitaire, D-pad gauche/droite pour changer d’arme, clic de stick droit pour le dual wield, Start pour pause/reprendre.

## Validation

```bash
node scripts/validate.js
node --test tests/*.test.js
```

Ces commandes vérifient la syntaxe de tous les fichiers JavaScript, la présence des ressources locales référencées par les pages HTML et le comportement des systèmes de jeu et du duel PvP. La CI GitHub Actions exécute les mêmes validations.
