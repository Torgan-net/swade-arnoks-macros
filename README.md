# SWADE Arnok's Macros

Les macros classiques pour **SWADE** sous Foundry VTT v14, réunies dans un seul module et tenues à jour au même endroit : jetons, gabarits, chutes, déviation, vision, voyages, scènes dramatiques, conflits sociaux, combats de masse…

## Installation

1. Dans Foundry : **Modules complémentaires → Installer un module**.
2. Coller l'adresse du manifeste :
   `https://github.com/Torgan-net/swade-arnoks-macros/releases/latest/download/module.json`
3. Activer **SWADE Arnok's Macros** dans le monde.

**Prérequis** : Foundry VTT v14, système SWADE 6.0 ou plus récent.

**Modules facultatifs** :

| Module | Utile pour |
|---|---|
| [socketlib](https://foundryvtt.com/packages/socketlib) | **Combats de masse** (obligatoire pour cette macro seulement) |
| [SUCC](https://foundryvtt.com/packages/succ) | **Vision du jeton** : effet « torche » sur le jeton |
| [Challenge Tracker](https://foundryvtt.com/packages/challenge-tracker) | **Scène dramatique** : affichage des jetons de tâche à l'écran |

## Où trouver les macros

Au lancement du monde, le MJ reçoit automatiquement les macros dans un dossier **« SWADE Arnok's Macros »** du répertoire des macros, chacune avec son icône. Après chaque mise à jour du module, elles sont recréées ou mises à jour.

- Faites-les glisser dans la barre de macros pour les avoir sous la main.
- Les macros marquées « joueurs » ci-dessous sont visibles des joueurs (droit Observateur) : ils peuvent les placer dans leur propre barre.
- Chaque macro tient en une ligne : tout le code reste dans le module, qui se met à jour seul.

Pour recréer les macros à la main (par exemple après en avoir supprimé une), le MJ tape dans la console : `SAM.installer()`.

## Les macros

| Macro | Pour qui | En bref |
|---|---|---|
| [Réinitialisation des jetons](#réinitialisation-des-jetons) | MJ | Remet au maximum les Jetons des PNJ Jokers |
| [Dégâts/Résistance Gabarit individuel](#dégâtsrésistance-gabarit-individuel) | MJ | Dégâts ou jet de résistance pour tous les jetons sous un gabarit |
| [Compteur de rounds](#compteur-de-rounds) | MJ, joueurs | Compte les rounds hors combat, avec messages programmés |
| [Export Markdown (PJ, PNJ)](#export-markdown-pj-pnj) | MJ, joueurs | Copie la fiche d'un PJ ou d'un PNJ en texte Markdown |
| [PJ ↔ PNJ](#pj--pnj) | MJ | Transforme un PJ en PNJ et inversement |
| [Réaction & Persuasion](#réaction--persuasion) | MJ | Réaction initiale d'un PNJ, puis jet de Persuasion |
| [Dégâts de chute](#dégâts-de-chute) | MJ, joueurs | Calcule et applique les dégâts d'une chute |
| [Déviation](#déviation) | MJ, joueurs | Direction et distance de déviation d'un gabarit |
| [Vision du jeton](#vision-du-jeton) | MJ, joueurs | Source de lumière, illumination et type de vision d'un jeton |
| [Calcul de voyage](#calcul-de-voyage) | MJ | Durée d'un trajet selon la distance et le moyen de transport |
| [Scène dramatique](#scène-dramatique) | MJ | Jetons de tâche et rounds d'une tâche dramatique |
| [Conflit social](#conflit-social) | MJ | Conflit social complet, round par round |
| [Combats de masse](#combats-de-masse) | MJ, joueurs | Panneau partagé pour mener une bataille |

### Réinitialisation des jetons

À lancer en début de session. Remet au maximum les Jetons (bennies) :

- de tous les **PNJ Jokers** du monde et de leurs jetons posés sur les scènes ;
- des **PJ qui ne sont attribués à aucun joueur** (PJ de réserve, prétirés).

Les PJ des joueurs ne sont pas touchés. Une notification indique combien de fiches ont été remises au maximum ; celles sans maximum défini sont ignorées et listées dans la console (F12).

### Dégâts/Résistance Gabarit individuel

Pour une explosion, un souffle ou un sort de zone : sélectionnez les jetons touchés, **ou** sélectionnez une région de la scène (tous les jetons qui la touchent sont pris en compte), puis lancez la macro.

Deux modes :

- **Dégâts** : saisissez la formule (`3d6x`…) et la PA. Les dégâts sont tirés **une fois par jeton**, comparés à sa Résistance, et les états ou blessures sont appliqués. Chaque victime peut tenter un **jet d'encaissement** avec un Jeton (le sien, ou celui du MJ pour un PNJ). Les capacités utiles sont prises en compte : Mâchoire de fer, Héros sans armure, bonus d'encaissement, encaissement gratuit…
- **Jet de résistance (états)** : indiquez le seuil (jet de l'attaquant) et l'attribut de résistance. Cochez les états infligés en cas de **Succès** de l'attaquant, et ceux qui s'y ajoutent sur une **Prouesse**. Chaque cible lance son jet, avec relance possible par Jeton.

« Appliquer directement » applique les résultats sans demander de confirmation pour chaque jeton. La fenêtre se souvient de vos derniers choix.

### Compteur de rounds

Un compteur de rounds **hors combat** (exploration, rituel, poursuite à pied, compte à rebours…).

- **MJ** : la macro ouvre ou ferme le panneau. On y avance ou recule les rounds, on donne un intitulé (« exploration de la crypte ») et on peut noter chaque round dans le chat, chuchoté au MJ.
- **Messages programmés** : un texte qui se déclenche à un round précis, ou tous les N rounds à partir de ce round. Chaque message va au MJ seul ou à tous, en bandeau et éventuellement dans le chat.
- **Joueurs** : quand le MJ l'affiche, le compteur apparaît automatiquement chez eux. Si un joueur l'a fermé, la macro le réaffiche.

Ce compteur remplace le module `swrc-compteur-rounds`, à désactiver.

### Export Markdown (PJ, PNJ)

Copie la fiche d'un PJ ou d'un PNJ dans le presse-papiers, en texte Markdown, pour la coller dans Discord, un wiki, Obsidian…

1. Sélectionnez ou ciblez le jeton (sinon, la macro propose les PJ et PNJ que vous possédez).
2. Choisissez les options : avec ou sans la description des Atouts, Handicaps et Pouvoirs ; format **standard** (avec tableaux) ou **compatible Discord** (listes à puces, sans tableaux).
3. Le texte est copié. Si le navigateur bloque la copie, le texte s'affiche sélectionné : faites Ctrl+C.

Un PNJ n'est exportable que par son propriétaire (le MJ, ou un joueur pour un allié qu'il contrôle). Les véhicules ne sont pas exportables.

### PJ ↔ PNJ

Transforme un PJ en PNJ (personnage d'un joueur absent ou parti) ou un PNJ en PJ (allié repris par un joueur). La fiche est conservée : attributs, compétences, objets et biographie.

1. Sélectionnez un ou plusieurs jetons (sinon, la macro propose la liste des PJ et PNJ).
2. Pour un PJ, choisissez s'il devient un PNJ **Joker** (coché par défaut) ou un Extra.
3. Pour un Extra dont le jeton n'est pas lié (un garde parmi d'autres), la macro demande s'il faut le **dupliquer** (coché par défaut).
4. Validez avec « Transformer ».

- Avec la duplication, le jeton sélectionné est rattaché au nouveau PJ ; l'original et ses autres jetons restent des Extras. Sans elle, l'acteur du répertoire devient PJ, avec tous ses jetons.
- Un **Extra** passe à 0 Blessure et 0 Jeton au maximum ; les anciennes valeurs reviennent s'il redevient PJ.
- Un PNJ devenu PJ reçoit au moins 3 Blessures et 3 Jetons au maximum, et son jeton type devient lié et amical. Les jetons déjà posés ne sont pas modifiés.
- Les droits des joueurs ne changent pas : attribuez la propriété de la fiche vous-même.

### Réaction & Persuasion

Pour la première rencontre avec un PNJ :

1. **Ciblez** le PNJ (il porte la réaction) et **sélectionnez** le jeton du PJ qui parle.
2. Tirez la **réaction initiale** (2d6 sur la table du livre : Hostile, Inamical, Récalcitrant, Neutre, Coopératif, Amical, Serviable), ou fixez-la à la main.
3. Le PJ fait son **jet de Persuasion** ; il peut relancer en dépensant un Jeton. Validez le meilleur résultat : la réaction du PNJ s'améliore ou se dégrade selon le livre.

Chaque étape est annoncée dans le chat. La fenêtre reste ouverte tant que l'échange dure ; « Réinitialiser » repart de zéro. La réaction n'est pas enregistrée sur le PNJ : relancer la macro plus tard repart d'une nouvelle réaction initiale.

### Dégâts de chute

Sélectionnez (ou ciblez) les jetons qui tombent, puis indiquez pour chacun :

- la **hauteur** de la chute ;
- la **neige** éventuelle à l'arrivée, qui amortit ;
- une chute dans l'**eau** : résultat du jet d'Athlétisme (Réussite ou Prouesse) pour un plongeon.

Eau et neige ne se combinent pas. Les dégâts sont lancés, comparés à la Résistance, et le résultat (Secoué, blessures) est posté dans le chat pour chaque jeton. Un personnage déjà Secoué subit une blessure de plus ; Coriace est pris en compte.

### Déviation

Quand une arme à gabarit rate sa cible : choisissez le **type d'arme** (lancée ou projectile) et la **portée** (courte, moyenne, longue, extrême). Le chat indique de combien de cases déplacer le gabarit et dans quelle direction, sur un cadran d'horloge (1 à 12 h).

Rappel affiché : une attaque ne dévie jamais de plus de la moitié de la distance initiale.

### Vision du jeton

Sélectionnez **un seul** jeton, puis choisissez :

- la **source de lumière** portée : aucune, bougie, lanterne, lanterne à capuchon, torche, lampe torche ;
- sa **couleur** : bougie, feu de torche, magnésium, blanc de lampe torche, ou personnalisée ;
- l'**illumination** ambiante : pleine lumière, pénombre, obscurité, ténèbres (proposée d'après l'obscurité de la scène) ;
- le **type de vision** : aucune, vision en lumière faible, infravision, vision nocturne (proposées si le personnage a la capacité), dispositif de vision amplifiée.

« Pas de changement » laisse le réglage actuel. Le jeton est mis à jour (rayon et forme de la lumière, mode de vision). Avec le module **SUCC**, l'état « torche » est aussi posé sur le jeton.

### Calcul de voyage

Indiquez la **distance** (en kilomètres ou en miles) et le **moyen de voyage** : à pied, à cheval, voiture ancienne ou moderne, bateau à voiles, à vapeur ou moderne, ferry rapide, train à vapeur ou moderne, avion à hélices, avion de ligne.

Une fenêtre donne la durée du trajet, à raison de 8 h de voyage par jour et sans arrêt. L'image du moyen de transport s'affiche aussi chez les joueurs, sauf en **mode discret** : seul le lanceur voit alors le résultat.

### Scène dramatique

Prépare une **tâche dramatique** : indiquez le nombre de joueurs et la difficulté.

| Difficulté | Jetons de tâche | Rounds |
|---|---|---|
| Délicat | 4 par joueur | 3 |
| Difficile | 6 par joueur | 4 |
| Complexe | 8 par joueur | 5 |

L'option **Échec global sur complication**, cochée par défaut, ajoute au message la règle suivante : avec un Trèfle à l'initiative, le jet subit -2 et, s'il échoue, la scène s'achève sur un échec global. Le MJ applique le -2 ; en cas d'échec, il clique sur le bouton **Échec global** du message, confirme, et l'échec est annoncé à toute la table. La fenêtre de Challenge Tracker reste ouverte.

On peut aussi fixer sur mesure le nombre de jetons et de rounds, ou préparer **une scène par joueur**. Le résultat est posté dans le chat ; avec **Challenge Tracker**, les jetons de tâche (et éventuellement les rounds) s'affichent dans une fenêtre de suivi.

### Conflit social

Pour un débat, une négociation ou un procès :

1. **Sélectionnez** le jeton du PJ qui argumente et **ciblez** le PNJ à convaincre.
2. Choisissez la compétence du PJ, la manière dont le PNJ résiste (son attribut, ou une opposition active avec sa propre compétence) et le nombre de rounds (3 par défaut).
3. À chaque round, les jets sont faits pour vous ; chaque camp peut relancer avec un Jeton (celui du PJ, celui du PNJ ou celui du MJ). L'influence gagnée s'accumule.

À la fin, le chat affiche le récapitulatif des rounds et le résultat selon le livre : échec total, succès limité, succès ou succès majeur.

### Combats de masse

Un **panneau partagé** entre le MJ et les joueurs pour mener une bataille selon les règles de combat de masse de SWADE. **Nécessite socketlib.**

- **Mise en place (MJ)** : deux camps avec leurs nom, couleur, marqueurs de forces et commandant ; options Fortifié, Morts-vivants/sans peur, Acculé, sans Moral ; modificateurs permanents.
- **Chaque round** : on ajoute les Jokers qui participent à l'**Action de combat** et leur camp. Chaque joueur fait son jet depuis son propre écran (le MJ peut lancer à la place d'un joueur absent) ; une Prouesse fait tirer sur la table des **Effets des combats**. Ensuite, le **jet de Stratégie** des commandants retire des marqueurs de forces au camp perdant.
- **Moral** : un camp qui perd des marqueurs fait un jet de Moral ; il peut battre en retraite ou être mis en déroute.
- **Suivi** : barre de forces de chaque camp, journal des rounds, récapitulatif en fin de combat. Le MJ peut masquer aux joueurs l'état du camp ennemi.

Les joueurs ouvrent le panneau avec la même macro, ou par le lien que le MJ poste dans le chat.

## Pour aller plus loin

- [CHANGELOG.md](CHANGELOG.md) : nouveautés de chaque version.
- [API.md](API.md) : appeler les macros depuis vos propres scripts (`SAM.run("chute")`…).
- Signaler un problème : [issues GitHub](https://github.com/Torgan-net/swade-arnoks-macros/issues).

## Crédits

Plusieurs macros reprennent, en les adaptant à Foundry v14 et en les traduisant, le travail d'auteurs de la communauté SWADE : **SalieriC** (chute, déviation, vision, voyage, scène dramatique), **brunocalado** (déviation, idée de la scène dramatique), **Kyane von Schnitzel** (mise en forme de la chute), **Sky-Captain-13** (inspiration de la vision). Leurs crédits sont conservés dans le code.

Licence MIT.
