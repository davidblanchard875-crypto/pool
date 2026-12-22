# pool

Modèle 3D et animations dans `pool.glb`. Répliques comiques dans `pool_dialogues.srt`.

## Prototype FPS

Ouvrir `index.html` dans un navigateur Windows, sans build ni dépendance externe. Prototype 2,5D inspiré de Call of Duty.

- 12 000 arènes générées procéduralement, petites ou grandes.
- Mode Mutation (touche M ou bouton Y de la manette) : arènes qui se modifient toutes les 6 secondes et monstres plus rapides et résistants.
- Anti-triche côté client : événements scriptés ignorés, vitesse et précision suspectes détectées, manette standard validée. La protection complète contre wallhack/Cronus nécessite un serveur autoritaire.
- Pièges muraux, événements périodiques et rounds limités à 2 minutes ou 3 vagues.
- Système anti-campeur : avertissement après 8 secondes immobile, puis dégâts et envoi d’un ennemi après 12 secondes.

### Contrôles

- Clavier/souris : WASD pour déplacer, souris pour viser, clic pour tirer, R pour recharger, Shift pour courir.
- Manette Windows : stick gauche pour déplacer, stick droit pour viser, A/RB/RT pour tirer, B pour recharger, clic de stick gauche pour courir, Start pour pause/reprendre.
