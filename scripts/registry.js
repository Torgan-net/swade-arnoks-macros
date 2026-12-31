import { resetBennies } from "./services/bennies.js";
import { applyGabarit } from "./services/gabarit.js";
import { toggleCompteur } from "./services/compteur.js";
import { chute } from "./services/chute.js";
import { deviation } from "./services/deviation.js";
import { vision } from "./services/vision.js";
import { voyage } from "./services/voyage.js";
import { tachesDramatiques } from "./services/taches-dramatiques.js";
import { conflitsSociaux } from "./services/conflits-sociaux.js";
import { combatDeMasse } from "./services/combat-de-masse.js";
import { reaction } from "./services/reaction.js";
import { exportMarkdown } from "./services/export-markdown.js";
import { basculePjPnj } from "./services/bascule-pj-pnj.js";

/** Une entrée par macro : la clé sert à SAM.run() et au nom de l'icône. */
export const MACROS = {
  jetons: { name: "Réinitialisation des jetons", gm: true, run: resetBennies },
  gabarit: { name: "Dégâts/Résistance Gabarit individuel", gm: true, run: applyGabarit },
  "compteur-rounds": { name: "Compteur de rounds", gm: false, run: toggleCompteur },
  "export-markdown": { name: "Export Markdown (PJ, PNJ)", gm: false, run: exportMarkdown },
  "bascule-pj-pnj": { name: "PJ ↔ PNJ", gm: true, run: basculePjPnj },
  reaction: { name: "Réaction & Persuasion", gm: true, run: reaction },
  chute: { name: "Dégâts de chute", gm: false, run: chute },
  deviation: { name: "Déviation", gm: false, run: deviation },
  vision: { name: "Vision du jeton", gm: false, run: vision },
  voyage: { name: "Calcul de voyage", gm: true, run: voyage },
  "taches-dramatiques": { name: "Scène dramatique", gm: true, run: tachesDramatiques },
  "conflits-sociaux": { name: "Conflit social", gm: true, run: conflitsSociaux },
  "combat-de-masse": { name: "Combats de masse", gm: false, run: combatDeMasse }
};
