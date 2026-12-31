# CLAUDE.md — SWADE Arnok's Macros (SAM)

Module Foundry VTT **v14** pour le système **SWADE 6.x**, qui réunit les macros classiques (hors univers : pas d'ETU, pas de West Marches) afin de les maintenir au même endroit. Usage personnel d'Arnok (Torgan.net, communauté « les sauvageon.ne.s »).

- Identifiant : `swade-arnoks-macros` · titre : SWADE Arnok's Macros · alias global : `SAM`.
- Dépôt : `Torgan-net/swade-arnoks-macros`. Sources d'origine des macros : `Torgan-net/monde-foundry`, dossier `Macros/V14`.
- Version courante : voir `module.json` (0.12.4 à la rédaction de ce fichier).
- **Langue de travail : français, vouvoiement.** Terminologie VF officielle de SWADE.

## Comment les macros sont appelées

Chaque macro Foundry tient en une ligne ; le code reste dans le module :

```js
game.modules.get("swade-arnoks-macros")?.api.run("<clé>");
```

`api.run(clé, options)`, `api.list()`, `api.installer()` (alias `SAM.installer()`). Détails dans `API.md`.
Au hook `ready`, seul le MJ actif lance `autoInstall()` : il crée ou met à jour les macros (dossier « SWADE Arnok's Macros », icône `assets/icons/<clé>.svg`) quand la version a changé (réglage monde `installedVersion`). Les macros `gm: false` reçoivent `ownership: { default: 2 }`.

## Les 13 macros (`scripts/registry.js`)

| Clé | Nom affiché | MJ seul |
|---|---|---|
| `jetons` | Réinitialisation des jetons | oui |
| `gabarit` | Dégâts/Résistance Gabarit individuel | oui |
| `compteur-rounds` | Compteur de rounds (remplace le module `swrc-compteur-rounds`) | non |
| `export-markdown` | Export Markdown (PJ, PNJ) | non |
| `bascule-pj-pnj` | PJ ↔ PNJ | oui |
| `reaction` | Réaction & Persuasion (deux jetons : cible = porte la réaction, jeton sélectionné = jet de Persuasion) | oui |
| `chute` | Dégâts de chute | non |
| `deviation` | Déviation | non |
| `vision` | Vision du jeton | non |
| `voyage` | Calcul de voyage | oui |
| `taches-dramatiques` | Scène dramatique | oui |
| `conflits-sociaux` | Conflit social | oui |
| `combat-de-masse` | Combats de masse (socketlib recommandé, état dans le réglage monde `swade-arnoks-macros.state`) | non |

Hors périmètre : `macro-import-desck.js`, macros ETU et West Marches, modules autonomes (swade-vehicle, swade-chase, swade-clash, ETU-relations, swade-tweaks). Les macros West Marches (boutique, temps libre, butin d'expédition, coût de la vie) ont leur propre module frère : `swade-arnok-westmarches` (alias `SAW`, dépôt `Torgan-net/swade-arnok-westmarches`, v0.1.0 publiée le 16/12/2026).

## Architecture

- JavaScript natif, **modules ES, aucun build, aucune dépendance npm** (`package.json` ne sert qu'aux tests).
- `scripts/main.js` : hooks `init` / `ready`, API, `globalThis.SAM`. `registry.js` : table des macros. `constants.js` : `ID`, `VERSION`.
- `scripts/rules/` : **règles pures**, aucune référence à `game`, `foundry`, `ui`, `CONFIG`, `Hooks`. Une règle de jeu = une fonction pure testée.
- `scripts/services/` : accès Foundry (acteurs, flags, chat, dialogues, sockets). Ils lisent les documents, appellent les règles, écrivent. `dom.js` fournit `nativeDom(root)` (remplace jQuery).
- Interfaces : **DialogV2** et **ApplicationV2** uniquement (`foundry.applications.api.*`). Aucune API V1 ni dépréciée (pas de `Dialog`, pas de `renderChatMessage`, pas de `mode` numérique d'effet).
- `assets/icons/*.svg` (13 icônes), `assets/images/` (dont `voyage/*.webp`).

## Conventions du projet

- Détecter atouts, capacités et compétences par `system.swid` (repli sur le nom), jamais par le nom seul : indépendant de la langue.
- **Ne jamais deviner un chemin de données SWADE** : le vérifier par dump console avec Arnok (ex. `equipStatus` ≥ 2 = équipé, `equipped` souvent `undefined`).
- Écrire des valeurs précises, jamais l'objet `system` entier. Confirmer les actions destructives par `DialogV2.confirm`.
- Un seul MJ pour les automatismes : `game.users.activeGM?.isSelf`. L'état partagé vit côté MJ ; les joueurs passent par socketlib.
- Utiliser les pipelines natifs SWADE pour les jets (`actor.rollSkill`, etc.) afin de conserver jetons, dé Joker et malus.
- Règles SWADE appliquées à la lettre (ex. « Soutien » ≠ « Action de combat » ; seuls les Jokers participent aux actions de combat).
- Normes de mise en forme Torgan : minuscule après deux-points sauf terme de jeu ; titres de section en gris `#666666` italique ; sorts en gras italique ; Mineur/Majeur affichés seulement si `system.severity === "either"`.
- Crédits des auteurs d'origine conservés dans chaque fichier.
- Libellés de formulaire : éviter les retours à la ligne (`white-space:nowrap`), alignement propre des champs (retour d'Arnok sur le dialogue de voyage).

## Workflow : le test d'abord

1. Écrire ou modifier le test qui décrit le résultat attendu ; vérifier qu'il échoue.
2. Modifier le code au minimum pour le faire passer.
3. Relancer **toute** la suite, puis nettoyer.
4. Commandes :
   - `npm test` (= `node --test tests/unit/*.test.js`, sans dépendance ; faux Foundry dans `tests/helpers/foundry-stubs.js`)
   - `npm run check` (`node --check` sur tous les fichiers)
5. Chaque livraison : incrémenter la version **partout** (`module.json`, `scripts/constants.js`, en-tête de `API.md`), ajouter l'entrée de `CHANGELOG.md`, puis tests + check. `tests/unit/manifest.test.js` vérifie que `download` suit la version.
6. Dire clairement ce qui n'a **pas** été essayé dans Foundry. Rien n'a jamais été exécuté dans Foundry par Claude : seuls les tests Node tournent ici.

## Publier une version (mise à jour par Foundry)

Foundry ne voit une mise à jour que si une release GitHub publie `module.json` et `module.zip`.

```bash
git add -A && git commit -m "0.x.y : …"
git push
git tag v0.x.y && git push origin v0.x.y
```

Le workflow `.github/workflows/release.yml` (déclenché par le tag `v*`) vérifie que tag = version du manifeste, lance `npm test` et `npm run check`, zippe `module.json scripts assets API.md CHANGELOG.md` à la racine de l'archive et publie la release. Vérifier ensuite que `https://github.com/Torgan-net/swade-arnoks-macros/releases/latest/download/module.json` affiche la bonne version.

Côté Foundry : le manifeste n'est relu qu'au **démarrage du serveur** → redémarrage complet, puis Ctrl+F5 chez les joueurs. Le zip de livraison manuelle (hors GitHub) a, lui, un dossier racine nommé comme l'identifiant.

## État (au 16/12/2026) et reste à faire

- Les 12 macros sont portées, 76 tests Node passent. **Validé en jeu** : `jetons`, installateur, affichage du compteur chez un joueur, `export-markdown`, affichage du dialogue de `voyage`.
- **À essayer en jeu** : `gabarit`, `reaction` (deux jetons), `chute`, `deviation`, `vision`, `taches-dramatiques`, `conflits-sociaux`, `combat-de-masse` (panneau ApplicationV2, le plus risqué : tester côté MJ et côté joueur).
- Points non vérifiés :
  - `chute` : règle des blessures (déjà secoué : un nouvel état secoué devient une blessure, plus une par augmentation ; Coriace : pas de blessure due au secoué) non confirmée au livre ; formule `(1d6x+1)*ceil(profondeur/2)` plafonnée à 10 reprise telle quelle.
  - `conflits-sociaux` : drapeau des jetons du MJ `swade.bennies` ; repli « Unskilled Attempt ».
  - `vision` : couleur « magnésium » `#e52424` conservée, à confirmer ; dépend de SUCC pour l'effet torche.
  - `combat-de-masse` : l'état est stocké sous l'id du module, les anciens combats ne sont pas repris ; socketlib requis pour cette seule macro.
  - `voyage` : l'image est partagée aux joueurs (`shareImage`) sauf en mode discret.
- Ouvert : export statblock (absent du dépôt) — à inclure ou non.
- Tranché le 16/12/2026 : le butin d'expédition (`West Marches/macro-reward.js`) **n'entre pas dans SAM** ; il est repris dans `swade-arnok-westmarches` (`SAW.run("butin")`).
- À faire à part : un futur module des macros **ETU**, qui corrigera l'échelle de réaction d'ETU-relations (« Récalcitrant » manquant, « Amical » et « Coopératif » inversés) en convertissant les relations déjà enregistrées pour que chaque PNJ garde le même libellé.
- Idées proposées, non décidées : `.gitignore` (`node_modules/`, `*.zip`), section « Publier une version » dans un README.

## Référence : table des réactions (2d6, livre VF)

2 Hostile ; 3 Inamical ; 4–5 Récalcitrant ; 6–8 Neutre ; 9–10 Coopératif ; 11 Amical ; 12 Serviable.

## Pièges Foundry v14 déjà rencontrés

- `renderChatMessageHTML` (élément HTML), pas `renderChatMessage`.
- Espaces de noms : `foundry.applications.apps.FilePicker.implementation`, `…apps.ImagePopout`, `foundry.applications.ux.TextEditor.implementation`, `foundry.applications.api.DialogV2` / `ApplicationV2`.
- ApplicationV2 : action `tab` réservée ; champs sans `name` pour éviter toute écriture involontaire ; rendu par `_renderHTML` / `_replaceHTML`, listeners dans `_onRender`.
- Un module de joueur n'est pris en compte qu'après redémarrage serveur + Ctrl+F5.
- Données dérivées recalculées par SWADE : envelopper `prepareDerivedData` au hook `setup`, pas ailleurs.

## Documents de référence (projet claude.ai « FoundryVTT for SWADE »)

Ce fichier résume `claude/swade-arnoks-macros-conception.md` et `claude/foundryvtt-module-dev.md`. En cas d'écart, le code et `CHANGELOG.md` font foi pour l'état technique ; Arnok fait foi pour les règles de jeu et la terminologie.
