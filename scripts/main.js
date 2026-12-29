import { ID } from "./constants.js";
import { createApi } from "./api.js";
import { startCompteur } from "./services/compteur.js";
import { registerCombatSocket, initCombatDeMasse } from "./services/combat-de-masse.js";
import { autoInstall } from "./services/auto-install.js";
import { bindEchecGlobal } from "./services/taches-dramatiques.js";

Hooks.once("init", () => {
  const api = createApi();
  game.modules.get(ID).api = api;
  globalThis.SAM = api;
  game.settings.register(ID, "installedVersion", { scope: "world", config: false, type: String, default: "" });
});

// Les relais socket du combat de masse doivent exister chez tous les clients dès le chargement.
Hooks.once("socketlib.ready", registerCombatSocket);

// Bouton « Échec global » de la scène dramatique, y compris sur les messages déjà dans le chat.
Hooks.on("renderChatMessageHTML", bindEchecGlobal);

Hooks.once("ready", () => {
  initCombatDeMasse();
  // Deux compteurs actifs se marcheraient dessus (même fenêtre, mêmes données).
  if (game.modules.get("swrc-compteur-rounds")?.active) {
    ui.notifications.warn("SAM : désactive le module swrc-compteur-rounds, remplacé par SAM.");
  } else startCompteur().catch((err) => console.error("SAM | compteur de rounds", err));
  autoInstall().catch((err) => console.error("SAM | installation automatique", err));
  Hooks.callAll(`${ID}.ready`, game.modules.get(ID).api);
});
