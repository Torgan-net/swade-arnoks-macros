/**
 * Règles pures du combat de masse : état partagé et mutations (reprises de macro-mass-battle 2.12.0).
 * Aucun accès à Foundry : l'identifiant aléatoire est injecté.
 */

export function defaultState() {
  return {
    initialized: false,
    round: 0,
    revealEnemyToPlayers: false,
    config: {
      // Si vrai : en cas d'Échec ou d'Échec critique en Action de combat,
      // un Joker (PJ ou PNJ important) ne subit que de la Fatigue,
      // jamais de Blessure. C'est une variante adoucie, désactivée par
      // défaut (la règle de base inflige bien des Blessures).
      onlyFatigueForJokers: false,
    },
    camps: [
      { id: "A", name: "Camp A", color: "#7a1f1f", forceMarkers: 10, startMarkers: 10,
        modifiers: [], actionMods: [], moraleMods: [], commandantId: null,
        fortified: false, fearless: false, pinned: false, noMorale: false, routed: false },
      { id: "B", name: "Camp B", color: "#1f3a5f", forceMarkers: 10, startMarkers: 10,
        modifiers: [], actionMods: [], moraleMods: [], commandantId: null,
        fortified: false, fearless: false, pinned: false, noMorale: false, routed: false },
    ],
    // Marqueurs de forces au début du round en cours, pour calculer le
    // récapitulatif ("marqueurs perdus ce round").
    roundStartMarkers: {},
    // Participants à l'Action de combat POUR CE ROUND. Vidé après chaque
    // jet de Stratégie appliqué (ou manuellement par le MJ).
    // { id, actorId, actorName, campId, status: "pending"|"done", summary }
    roundActions: [],
    // IDs de camps devant faire un jet de Moral (perte de marqueurs de
    // forces ce round). Vidé au fur et à mesure de leur résolution.
    moraleQueue: [],
    // userId -> { campId, ammo, pp }
    playerResources: {},
    log: [], // { round, text }
    // Historique des jets de Stratégie (pour le récap de fin de combat)
    history: [],   // { round, totalA, totalB, lossA, lossB, winnerId|null, prowess }
    highlights: [], // { round, actorName, campId, summary } — Prouesses, échecs critiques
    moraleFailures: [], // { campId, crit } — échecs de Moral du round en cours
    // Fin de combat : { type, winnerId, loserId, reason, round } ou null
    ended: null,
    endAnnounced: false,
  };
}


export function addLog(state, text) {
  state.log.unshift({ round: state.round, text });
  if (state.log.length > 80) state.log.length = 80;
  return state;
}

export function snapshotRoundStartMarkers(state) {
  state.roundStartMarkers = { [state.camps[0].id]: state.camps[0].forceMarkers, [state.camps[1].id]: state.camps[1].forceMarkers };
  return state;
}


/** Ajoute un camp à la file des jets de Moral — sauf s'il est réglé
 *  "Sans moral" (machines, insectes, zombies…) : il ne fait jamais de jet
 *  de Moral, donc ne peut ni battre en retraite ni être mis en déroute ;
 *  il se bat jusqu'à son dernier marqueur. Retourne true si mis en file. */
export function queueMoraleFor(state, camp, { force = false } = {}) {
  if (!camp || state.ended) return false;
  if (camp.noMorale && !force) {
    addLog(state, `${camp.name} n'a pas de moral : pas de jet de Moral.`);
    return false;
  }
  state.moraleQueue ??= [];
  if (!state.moraleQueue.includes(camp.id)) state.moraleQueue.push(camp.id);
  return true;
}

/** Marque la fin du combat (une seule fois). Plus de Moral à faire. */
export function setEnded(state, ended) {
  if (state.ended) return state;
  state.ended = { ...ended, round: state.round };
  state.moraleQueue = [];
  state.moraleFailures = [];
  for (const p of (state.roundActions || [])) p.pending = null;
  addLog(state, "🏁 Fin du combat de masse.");
  return state;
}

/** Un camp à 0 marqueur → combat terminé (les deux à 0 → anéantissement mutuel). */
export function checkAnnihilation(state) {
  if (state.ended) return state;
  const [a, b] = state.camps;
  const deadA = a.forceMarkers <= 0, deadB = b.forceMarkers <= 0;
  if (deadA && deadB) return setEnded(state, { type: "mutual", reason: "annihilated", winnerId: null, loserId: null });
  if (deadA) return setEnded(state, { type: "victory", reason: "annihilated", winnerId: b.id, loserId: a.id });
  if (deadB) return setEnded(state, { type: "victory", reason: "annihilated", winnerId: a.id, loserId: b.id });
  return state;
}

// Fonctions de mutation d'état, exécutées côté MJ uniquement, appelées
// soit localement (si l'utilisateur courant est MJ), soit via socket.
export function createPatchers(randomID) {
  return {
  markEndAnnounced(state) {
    state.endAnnounced = true;
    return state;
  },

  setupCamps(state, campA, campB) {
    // On préserve commandantId : il a déjà pu être choisi dans l'écran
    // Configuration avant de cliquer sur "Démarrer le combat" (le
    // sélecteur de commandant s'applique immédiatement, indépendamment
    // de ce bouton). Ne PAS le réinitialiser ici.
    state.camps[0] = { ...state.camps[0], ...campA, startMarkers: campA.forceMarkers };
    state.camps[1] = { ...state.camps[1], ...campB, startMarkers: campB.forceMarkers };
    state.initialized = true;
    state.round = 0;
    state.log = [];
    state.roundActions = [];
    state.moraleQueue = [];
    state.history = [];
    state.highlights = [];
    state.moraleFailures = [];
    state.ended = null;
    state.endAnnounced = false;
    for (const c of state.camps) { c.routed = false; c.retreated = false; }
    snapshotRoundStartMarkers(state);
    addLog(state, `Mise en place : ${state.camps[0].name} (${state.camps[0].forceMarkers} marqueurs) contre ${state.camps[1].name} (${state.camps[1].forceMarkers} marqueurs).`);
    return state;
  },

  /** Ajuste nom/couleur/marqueurs SANS toucher au round en cours, au
   *  journal, ni aux participants — pour un renfort ou une correction en
   *  cours de combat (contrairement à setupCamps qui repart de zéro). */
  reconfigureCamps(state, campA, campB) {
    [[0, campA], [1, campB]].forEach(([idx, patch]) => {
      const camp = state.camps[idx];
      const delta = Number(patch.forceMarkers) - camp.forceMarkers;
      camp.name = patch.name;
      camp.color = patch.color;
      camp.forceMarkers = Number(patch.forceMarkers);
      camp.startMarkers += delta; // préserve le calcul des pertes cumulées
    });
    addLog(state, `Configuration ajustée : ${state.camps[0].name} (${state.camps[0].forceMarkers} marqueurs) / ${state.camps[1].name} (${state.camps[1].forceMarkers} marqueurs).`);
    return state;
  },

  /** Réinitialise TOUT l'état à zéro (fin de combat). */
  resetAll(state) {
    const fresh = defaultState();
    for (const key of Object.keys(state)) delete state[key];
    Object.assign(state, fresh);
    return state;
  },

  addModifier(state, campId, label, value) {
    const camp = state.camps.find(c => c.id === campId);
    camp.modifiers.push({ id: randomID(), label, value: Number(value) });
    addLog(state, `${camp.name} reçoit un modificateur "${label}" (${value >= 0 ? "+" : ""}${value}).`);
    return state;
  },

  removeModifier(state, campId, modId) {
    const camp = state.camps.find(c => c.id === campId);
    camp.modifiers = camp.modifiers.filter(m => m.id !== modId);
    return state;
  },

  setFlag(state, campId, flag, value) {
    const camp = state.camps.find(c => c.id === campId);
    camp[flag] = value;
    if (flag === "noMorale") {
      addLog(state, value ? `${camp.name} est réglé "Sans moral" : aucun jet de Moral.` : `${camp.name} fait de nouveau ses jets de Moral.`);
      // Décoché/coché en cours de round : on retire un Moral en attente.
      if (value) state.moraleQueue = (state.moraleQueue || []).filter(id => id !== campId);
    }
    return state;
  },

  setCommandant(state, campId, actorId) {
    const camp = state.camps.find(c => c.id === campId);
    if (actorId) {
      const otherCamp = state.camps.find(c => c.id !== campId);
      if (otherCamp?.commandantId === actorId) {
        // Déjà commandant de l'autre camp — refusé (l'UI filtre déjà
        // normalement ce choix, ceci est une sécurité supplémentaire).
        return state;
      }
    }
    if ((camp.commandantId || null) !== (actorId || null)) camp.strategieSkill = null;
    camp.commandantId = actorId || null;
    return state;
  },

  setConfig(state, key, value) {
    state.config ??= {};
    state.config[key] = value;
    return state;
  },

  setResource(state, userId, patch) {
    state.playerResources[userId] = { ammo: 0, pp: 0, campId: state.camps[0].id, ...state.playerResources[userId], ...patch };
    return state;
  },

  adjustResource(state, userId, key, delta) {
    const res = state.playerResources[userId] ??= { ammo: 0, pp: 0, campId: state.camps[0].id };
    res[key] = Math.max(0, (res[key] ?? 0) + delta);
    return state;
  },

  setRevealEnemy(state, value) {
    state.revealEnemyToPlayers = value;
    return state;
  },

  logMessage(state, text) {
    addLog(state, text);
    return state;
  },

  // ---- Participants à l'Action de combat (par round) ----

  addParticipant(state, actorId, actorName, campId) {
    state.roundActions ??= [];
    state.roundActions.push({ id: randomID(), actorId, actorName, campId, status: "pending", summary: null });
    const camp = state.camps.find(c => c.id === campId);
    addLog(state, `${actorName} rejoint l'Action de combat pour ${camp?.name ?? "?"} (reste inscrit d'un round à l'autre).`);
    return state;
  },

  removeParticipant(state, participantId) {
    state.roundActions = (state.roundActions || []).filter(p => p.id !== participantId);
    return state;
  },

  clearParticipants(state) {
    state.roundActions = [];
    return state;
  },

  markParticipantDone(state, participantId, summary) {
    const p = (state.roundActions || []).find(x => x.id === participantId);
    if (p) {
      p.status = "done"; p.summary = summary; p.pending = null;
      if (/^(Prouesse|Échec critique)/.test(summary || "")) {
        state.highlights ??= [];
        state.highlights.push({ round: state.round + 1, actorName: p.actorName, campId: p.campId, summary });
      }
    }
    return state;
  },

  /** Compétence choisie pour un participant : stockée dans l'état partagé,
   *  donc conservée entre les rendus, les rounds, et visible MJ + joueur. */
  setParticipantSkill(state, participantId, skill) {
    const p = (state.roundActions || []).find(x => x.id === participantId);
    if (p) p.skill = skill || null;
    return state;
  },

  /** Jet en attente de validation (partagé : le joueur peut relancer avec
   *  un Jeton depuis SON client sans attendre le MJ). pending = null pour
   *  effacer. */
  setParticipantPending(state, participantId, pending) {
    const p = (state.roundActions || []).find(x => x.id === participantId);
    if (p) p.pending = pending ? { ...(p.pending || {}), ...pending } : null;
    return state;
  },

  setStrategieSkill(state, campId, skill) {
    const camp = state.camps.find(c => c.id === campId);
    if (camp) camp.strategieSkill = skill || null;
    return state;
  },

  /** Bonus/malus ponctuel (consommé au prochain jet de Stratégie de ce
   *  camp, puis effacé — voir applyStrategieResult). */
  queueActionMod(state, campId, label, value) {
    const camp = state.camps.find(c => c.id === campId);
    camp.actionMods ??= [];
    camp.actionMods.push({ id: randomID(), label, value: Number(value) });
    addLog(state, `${camp.name} reçoit un modificateur temporaire "${label}" (${value >= 0 ? "+" : ""}${value}) pour son prochain jet de Stratégie.`);
    return state;
  },

  /** Applique la conséquence d'un résultat de la table Effets des combats.
   *  `campId` = le camp du personnage qui a agi ; l'autre camp est déduit
   *  comme adversaire. */
  applyActionEffets(state, campId, effet) {
    const camp = state.camps.find(c => c.id === campId);
    const enemyCamp = state.camps.find(c => c.id !== campId);
    switch (effet.name) {
      case "Inspiration":
        camp.forceMarkers += 1;
        addLog(state, `${camp.name} regagne immédiatement 1 marqueur de forces (Inspiration).`);
        break;
      case "Terreur":
        enemyCamp.moraleMods ??= [];
        enemyCamp.moraleMods.push({ id: randomID(), label: "Terreur (subi)", value: -2 });
        addLog(state, `${enemyCamp.name} subira -2 à son prochain jet de Moral (Terreur).`);
        break;
      case "Valeur":
        camp.actionMods ??= [];
        camp.actionMods.push({ id: randomID(), label: "Soutien (Valeur)", value: 2 });
        addLog(state, `${camp.name} reçoit +2 pour son prochain jet de Stratégie (Valeur).`);
        break;
      case "Carnage":
        enemyCamp.actionMods ??= [];
        enemyCamp.actionMods.push({ id: randomID(), label: "Carnage (subi)", value: -2 });
        addLog(state, `${enemyCamp.name} subira -2 à son prochain jet de Stratégie (Carnage).`);
        break;
      case "Une armée à lui seul":
        enemyCamp.forceMarkers = Math.max(0, enemyCamp.forceMarkers - 1);
        addLog(state, `${enemyCamp.name} perd immédiatement 1 marqueur de forces (Une armée à lui seul) !${enemyCamp.noMorale ? "" : ` Un jet de Moral est à faire pour ${enemyCamp.name} même s'il remporte le round.`}`);
        queueMoraleFor(state, enemyCamp);
        checkAnnihilation(state);
        break;
    }
    return state;
  },

  // ---- Moral ----

  queueMoraleCheck(state, campId) {
    // Outil MJ "Forcer un Moral" : décision explicite, appliquée même à un
    // camp réglé "Sans moral".
    queueMoraleFor(state, state.camps.find(c => c.id === campId), { force: true });
    return state;
  },

  applyStrategieResult(state, resultPayload) {
    const { campATotal, campBTotal, campALabel, campBLabel } = resultPayload;
    state.round += 1;
    const diff = campATotal - campBTotal;
    const [campA, campB] = state.camps;
    const beforeA = campA.forceMarkers, beforeB = campB.forceMarkers;
    let winnerId = null, prowess = false;
    state.moraleQueue ??= [];
    state.moraleFailures = [];
    const queueMorale = (camp) => queueMoraleFor(state, camp);
    let outcome;
    if (diff === 0) {
      campA.forceMarkers = Math.max(0, campA.forceMarkers - 1);
      campB.forceMarkers = Math.max(0, campB.forceMarkers - 1);
      queueMorale(campA); queueMorale(campB);
      outcome = "Égalité : chaque camp perd 1 marqueur de forces.";
    } else {
      const winner = diff > 0 ? campA : campB;
      const loser = diff > 0 ? campB : campA;
      const margin = Math.abs(diff);
      winnerId = winner.id;
      prowess = margin >= 4;
      if (margin >= 4) {
        loser.forceMarkers = Math.max(0, loser.forceMarkers - 2);
        queueMorale(loser);
        outcome = `Prouesse de ${winner.name} : ${loser.name} perd 2 marqueurs de forces (${winner.name} n'en perd aucun).`;
      } else {
        winner.forceMarkers = Math.max(0, winner.forceMarkers - 1);
        loser.forceMarkers = Math.max(0, loser.forceMarkers - 2);
        queueMorale(winner); queueMorale(loser);
        outcome = `Victoire de ${winner.name} : ${loser.name} perd 2 marqueurs, ${winner.name} en perd 1.`;
      }
    }
    addLog(state, `Round ${state.round} — Stratégie : ${campALabel} (${campATotal}) vs ${campBLabel} (${campBTotal}). ${outcome}`);
    for (const camp of state.camps) {
      if (camp.forceMarkers <= 0 && !camp.routed) {
        camp.routed = true;
        addLog(state, `${camp.name} n'a plus de marqueurs de forces : l'armée est rompue !`);
      }
    }
    state.history ??= [];
    state.history.push({
      round: state.round, totalA: campATotal, totalB: campBTotal,
      lossA: beforeA - campA.forceMarkers, lossB: beforeB - campB.forceMarkers,
      winnerId, prowess,
    });
    checkAnnihilation(state);
    campA.actionMods = [];
    campB.actionMods = [];
    // Les participants RESTENT d'un round à l'autre (plus simple d'en
    // retirer que d'en rajouter) : on les remet simplement en attente, en
    // gardant camp et compétence choisie.
    for (const p of (state.roundActions || [])) {
      p.status = "pending"; p.summary = null; p.pending = null;
    }
    return state;
  },

  applyMoraleResult(state, campId, total, target, critFail) {
    const camp = state.camps.find(c => c.id === campId);
    state.moraleFailures ??= [];
    if (critFail) {
      camp.routed = true;
      state.moraleFailures.push({ campId, crit: true });
      addLog(state, `Moral de ${camp.name} : échec critique (${total} vs ${target}) — l'armée est en déroute !`);
    } else if (total < target) {
      camp.retreated = true;
      state.moraleFailures.push({ campId, crit: false });
      addLog(state, `Moral de ${camp.name} : échec (${total} vs ${target}) — l'armée entame une retraite en ordre.`);
    } else {
      addLog(state, `Moral de ${camp.name} : succès (${total} vs ${target}) — les troupes tiennent leurs positions.`);
    }
    camp.moraleMods = [];
    state.moraleQueue = (state.moraleQueue || []).filter(id => id !== campId);
    // Tous les Moral du round sont faits : un échec met fin au combat
    // (retraite ou déroute) ; deux échecs → les deux armées se retirent.
    if (!state.ended && state.moraleQueue.length === 0 && state.moraleFailures.length) {
      const fails = state.moraleFailures;
      if (fails.length >= 2) {
        setEnded(state, { type: "mutual", reason: "retreat", winnerId: null, loserId: null });
      } else {
        const loserId = fails[0].campId;
        const winnerId = state.camps.find(c => c.id !== loserId)?.id ?? null;
        setEnded(state, { type: "victory", reason: fails[0].crit ? "rout" : "retreat", winnerId, loserId });
      }
    }
    return state;
  },

  snapshotRoundStart(state) {
    snapshotRoundStartMarkers(state);
    return state;
  },
};
}
