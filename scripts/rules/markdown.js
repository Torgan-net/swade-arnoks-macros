/** Outils purs de l'export Markdown (repris de macro-export-markdown-character 1.2.2). */

// Retire les références de compendium Foundry non-enrichies, du type
// @UUID[Compendium.swade.edges.Item.abc123]{Combat Reflexes} ou
// @Compendium[swade.edges.abc123]{Combat Reflexes}, et ne garde que
// le texte affiché (ou rien s'il n'y a pas de libellé).
export function cleanCompendiumRefs(text) {
  if (!text || typeof text !== "string") return "";
  return text
    .replace(/@(?:UUID|Compendium)\[[^\]]+\]\{([^}]+)\}/g, "$1")
    .replace(/@(?:UUID|Compendium)\[[^\]]+\]/g, "");
}

export function firstDefined(...values) {
  return values.find(v => v !== undefined && v !== null && v !== "");
}

export function fmtMod(mod) {
  const n = Number(mod);
  if (!n) return null;
  return n > 0 ? `+${n}` : `${n}`;
}

export function findNamedModifiers(source) {
  if (!source) return [];
  const candidateKeys = ["rollMods", "modifiers", "situationalMods", "mods"];
  for (const key of candidateKeys) {
    const list = source[key];
    if (Array.isArray(list) && list.length) {
      return list.map(m => {
        const label = firstDefined(m.label, m.name, m.text, "Modificateur");
        const value = firstDefined(m.value, m.mod, m.bonus);
        const valStr = value !== undefined ? fmtMod(value) : null;
        return valStr ? `${label} (${valStr})` : label;
      });
    }
  }
  return [];
}

// Renvoie la première valeur numérique NON NULLE parmi plusieurs
// chemins candidats (contrairement à firstDefined, qui s'arrêterait
// sur un premier "0" légitime et masquerait un champ alternatif
// contenant le vrai bonus).
export function firstNonZeroMod(...values) {
  for (const v of values) {
    const n = Number(v);
    if (n) return n;
  }
  return 0;
}

// Recherche récursive (profondeur limitée) d'une clé dont le nom
// correspond à un motif (ex: /wealth|richesse|fortune/i), utile pour
// les champs dont le chemin exact varie selon le monde/la version.
export function deepFindByKeyPattern(obj, pattern, maxDepth = 4, path = "") {
  if (!obj || typeof obj !== "object" || maxDepth < 0) return null;
  for (const [k, v] of Object.entries(obj)) {
    if (pattern.test(k)) {
      return { path: path ? `${path}.${k}` : k, value: v };
    }
  }
  for (const [k, v] of Object.entries(obj)) {
    if (v && typeof v === "object" && !Array.isArray(v)) {
      const found = deepFindByKeyPattern(v, pattern, maxDepth - 1, path ? `${path}.${k}` : k);
      if (found) return found;
    }
  }
  return null;
}

// PJ : toujours exportable. PNJ : seulement par son propriétaire, pour qu'un
// joueur ne puisse pas lire la fiche d'un adversaire en le ciblant.
export function canExport(actor) {
  if (actor?.type === "character") return true;
  return actor?.type === "npc" && !!actor.isOwner;
}

// Rendu générique d'un tableau : vrai tableau Markdown en mode
// "standard", liste à puces en mode "discord" (Discord ne rend pas
// les tableaux Markdown à base de pipes).
export function renderTableOrList(headers, rows, flavor) {
  if (!rows.length) return "";
  if (flavor === "discord") {
    if (headers.length <= 2) {
      return rows.map(r => `- ${r.join(" ")}`).join("\n") + "\n\n";
    }
    // Plus de 2 colonnes : on labellise chaque valeur pour rester
    // lisible sans les en-têtes d'un tableau (Discord ne rend pas
    // les tableaux Markdown).
    return rows.map(r => {
      const [first, ...rest] = r;
      const labeled = rest.map((val, i) => `${headers[i + 1]} : ${val}`).join(", ");
      return `- **${first}** — ${labeled}`;
    }).join("\n") + "\n\n";
  }
  let out = `| ${headers.join(" | ")} |\n|${headers.map(() => "---").join("|")}|\n`;
  out += rows.map(r => `| ${r.join(" | ")} |`).join("\n") + "\n\n";
  return out;
}

/** SWADE : equipStatus 0 rangé, 1 porté, 2 main non directrice, 3 équipé, 4 main directrice, 5 deux mains. */
export function isEquipped(system) {
  if (system?.equipped === true) return true;
  return Number(system?.equipStatus) >= 2;
}
