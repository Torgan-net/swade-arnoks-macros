# API de SAM (v0.15.2)

`game.modules.get("swade-arnoks-macros").api`, alias `SAM`. Hook : `swade-arnoks-macros.ready`.

| Appel | Effet |
|---|---|
| `SAM.run("jetons")` | Remet au max les Jetons des PNJ Jokers et des PJ non attitrés (MJ) |
| `SAM.run("gabarit")` | Dégâts ou jet de résistance sur les jetons sélectionnés ou les régions sélectionnées (MJ) |
| `SAM.run("compteur-rounds")` | MJ : ouvre ou ferme le compteur ; joueur : réaffiche la vue |
| `SAM.run("bascule-pj-pnj")` | Transforme un PJ en PNJ et inversement (MJ) |
| `SAM.run("export-markdown")` | Copie la fiche d'un PJ ou d'un PNJ en Markdown (standard ou Discord) |
| `SAM.run("reaction")` | Réaction & Persuasion : le jeton ciblé porte la réaction, le jeton sélectionné fait le jet de Persuasion (MJ) |
| `SAM.run("chute")` | Dégâts de chute des jetons sélectionnés ou ciblés |
| `SAM.run("deviation", { weapontype, range })` | Déviation d'un gabarit ; options facultatives : `weapontype` (`thrown`, `projectile`) et `range` (`short`, `medium`, `long`, `extreme`) |
| `SAM.run("vision")` | Vision du jeton (lumière, illumination, type de vision) ; option `{ condition: true }` pour ne pas toucher à l'effet « torch » |
| `SAM.run("voyage")` | Durée d'un voyage selon la distance (km ou miles) et le moyen de transport (MJ) |
| `SAM.run("taches-dramatiques")` | Scène dramatique : jetons de tâche et rounds selon la difficulté, avec Challenge Tracker si actif (MJ) |
| `SAM.run("conflits-sociaux")` | Conflit social : le jeton sélectionné (PJ) tente de convaincre le jeton ciblé (PNJ), sur plusieurs rounds, avec relances à jeton (MJ) |
| `SAM.run("combat-de-masse")` | Combats de masse : panneau partagé MJ / joueurs (suivi en direct, jets délégués aux joueurs). Nécessite le module socketlib |
| `SAM.installer()` | Crée ou met à jour les macros dans le dossier « SWADE Arnok's Macros » (MJ) |
| `SAM.list()` | Clés disponibles |
| `SAM.VERSION` | Version du module |
