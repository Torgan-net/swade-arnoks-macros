# Changelog

## 0.15.2 — 31/12/2026
- `bascule-pj-pnj` : pour un Extra dont le jeton n'est pas lié, la fenêtre demande s'il faut le dupliquer (coché par défaut). Les autres jetons restent alors des Extras, et le jeton sélectionné est rattaché au nouveau PJ.

## 0.15.1 — 31/12/2026
- Correction des boutons « Annuler » (export Markdown, chute, vision, voyage, scène dramatique, conflit social) : la macro continuait comme si la fenêtre avait été validée.
- `conflits-sociaux` : « Ne pas relancer » pouvait dépenser un Jeton du MJ.

## 0.15.0 — 31/12/2026
- Nouvelle macro « PJ ↔ PNJ » (MJ) : transforme les jetons sélectionnés, ou un personnage choisi dans la liste, sans recréer la fiche. Un PJ devient PNJ Joker ou Extra ; les maximums de Blessures et de Jetons d'un Extra sont rendus au retour en PJ.

## 0.14.0 — 31/12/2026
- `export-markdown` : les PNJ sont exportables, par le MJ ou par le joueur qui les possède. La liste de choix sépare PJ et PNJ. Fiche PNJ : rang masqué s'il n'est pas renseigné, Jetons et Conviction réservés aux Jokers, argent nul masqué. La ligne « Joueur (Wild Card) » devient « Joker ».
- La macro s'appelle désormais « Export Markdown (PJ, PNJ) ».

## 0.13.0 — 29/12/2026
- `taches-dramatiques` : option « Échec global sur complication (Trèfle) », cochée par défaut, qui rappelle la règle (-2 au jet, échec global si le jet échoue) dans le message au MJ et y ajoute un bouton « Échec global » par scène. Après confirmation, il annonce l'échec à toute la table.

## 0.12.4 — 16/12/2026
- `conflits-sociaux` : libellés de la boîte de dialogue sur une seule ligne (retour à la ligne interdit, fenêtre élargie à 480 px).

## 0.12.3 — 16/12/2026
- `conflits-sociaux` : la boîte de dialogue affiche le nom du jeton sélectionné et celui du jeton ciblé (« Compétence (Ana) ») au lieu de « PJ » et « PNJ ».

## 0.12.2 — 16/12/2026
- `combat-de-masse` : correction du message « socketlib requis » alors que socketlib est actif. Le moteur se construisait au hook `socketlib.ready` (pendant `init`, avant que `game.user` existe) et échouait en silence. Le canal socketlib est désormais réservé à `socketlib.ready`, le moteur se construit à `ready` (ou à la première ouverture), et une erreur d'initialisation est écrite dans la console (préfixe « SAM | »).

## 0.12.1 — 16/12/2026
- `voyage` : libellés de la boîte de dialogue sur une seule ligne (« Distance : », fin du retour à la ligne avant les deux-points).

## 0.12.0 — 16/12/2026
- `combat-de-masse` : le panneau passe en ApplicationV2 (rendu du HTML dans un conteneur neuf à chaque affichage, écouteurs rattachés à chaque rendu). Plus de jQuery (petit utilitaire DOM natif), plus de Dialog V1, plus d'`Application` V1 : plus aucune API dépréciée dans le module.
- Autres reliquats retirés : `Dialog.confirm` (compteur de rounds) et `render(true)` (export Markdown, voyage).
- Les boutons du panneau utilisent `data-mc-action` pour ne pas croiser le système d'actions natif d'ApplicationV2.

## 0.11.0 — 16/12/2026
- `combat-de-masse` : reprise de la macro Combats de masse 2.12.0 (interface, jets, moral, fin de combat inchangés).
- Règles d'état (mise en place, Stratégie, Moral, fin de combat, table des Effets) isolées dans `scripts/rules/combat-de-masse.js` et testées.
- Les relais socketlib sont enregistrés une seule fois au chargement du module, chez tous les clients : plus de macro à « charger » côté joueur avant de recevoir une demande de jet, plus de code de rechargement à chaud.
- Les macros ouvertes aux joueurs (compteur, export Markdown, chute, déviation, vision, combats de masse) sont créées avec le droit Observateur par défaut ; les macros déjà créées ne sont pas modifiées.
- socketlib passe en module recommandé (obligatoire pour cette seule macro).
- L'état du combat est enregistré sous l'identifiant du module : un combat en cours dans l'ancienne macro n'est pas repris.

## 0.10.0 — 16/12/2026
- `conflits-sociaux` : reprise de macro-conflits-sociaux (Dialog V1 → DialogV2). Règles isolées et testées (influence, seuil minimum 4, échec critique, résultat final). Compétences détectées par `swid` puis par nom, libellés français.

## 0.9.0 — 15/12/2026
- `taches-dramatiques` : reprise de Dramatic Task Planner 1.0.1 (DialogV2). Barème isolé et testé. Corrections : « Scène par joueur » fonctionne aussi sans Challenge Tracker, libellés entièrement en français, rendu enrichi via l'API v14, Challenge Tracker absent toléré.

## 0.8.0 — 15/12/2026
- `voyage` : reprise de Travel Calculator 3.1.0 (DialogV2). Distance contrôlée (virgule acceptée, texte refusé), images des 12 transports dans `assets/images/voyage/`, l'image est partagée avec les joueurs hors mode discret. Calcul isolé et testé.

## 0.7.1 — 15/12/2026
- `reaction` : deux jetons. Le jeton **ciblé** porte la réaction (tirée au hasard ou fixée) ; le jeton **sélectionné** fait le jet de Persuasion et dépense ses jetons.

## 0.7.0 — 15/12/2026
- `vision` : reprise de macro-token_vision 5.2.1 (DialogV2). Règles de calcul isolées et testées. Corrections : « Pas de changement » conserve l'état de la vue du jeton (la comparaison `"noChange"` ne correspondait jamais), détection des capacités par `swid` ou par nom (anglais ou français), module SUCC absent signalé au lieu de planter.

## 0.6.0 — 15/12/2026
- `chute` : reprise de macro-falling_damage 2.2.1 (DialogV2). Corrections : variable `tokenName` inexistante (plongeon), texte « Secoué et " + … » affiché tel quel, espace manquant, `evaluate({ async: false })` obsolète, une seule boîte pour tous les jetons. Règle des blessures corrigée : déjà Secoué, le nouveau Secoué devient une blessure en plus d'une blessure par prouesse (Coriace : pas de blessure due au Secoué).
- `deviation` : reprise de macro-deviation 2.2.0 (DialogV2) ; le HTML de la boîte (guillemets manquants, sélection par défaut) est corrigé. Images dans `assets/images/`.

## 0.5.1 — 15/12/2026
- Manifeste : `url`, `manifest`, `download` et `bugs` pointent vers le dépôt GitHub, pour que Foundry propose les mises à jour.
- Workflow GitHub Actions : un tag `vX.Y.Z` publie la release (`module.json` et `module.zip`).

## 0.5.0 — 15/12/2026
- `reaction` : reprise de macro-reaction (échelle à 7 niveaux, table 2d6).

## 0.4.1 — 15/12/2026
- `export-markdown` : la colonne « Équipée » lit `equipStatus` (≥ 2 = Oui), elle affichait toujours « Non ».

## 0.4.0 — 14/12/2026
- `export-markdown` : reprise de macro-export-markdown-character 1.2.2.
- Installation automatique des macros par le MJ après chaque mise à jour.

## 0.3.0 — 14/12/2026
- `compteur-rounds` : reprise de swrc-compteur-rounds 1.2.0, affichage automatique chez les joueurs, réglages et messages conservés. Désactiver swrc-compteur-rounds.

## 0.2.0 — 14/12/2026
- `gabarit` : « Dégâts/Résistance Gabarit individuel », reprise de macro-degat-gabarit 0.1.0 (nom de fenêtre mis à jour, préférences conservées).

## 0.1.0 — 14/12/2026
- Squelette du module, `SAM.run`, `SAM.list`, `SAM.installer`.
- `jetons` : reprise de macro-reset-NPC-Bennies v1.4.
- Icônes des 12 macros prévues.
