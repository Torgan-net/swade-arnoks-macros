/** Construit le Markdown d'une fiche de PJ ou de PNJ. */
import { cleanCompendiumRefs, firstDefined, findNamedModifiers, firstNonZeroMod, deepFindByKeyPattern, renderTableOrList, isEquipped } from "../rules/markdown.js";

const gp = (obj, path) => foundry.utils.getProperty(obj, path);

// Convertit un bloc HTML (ou du texte contenant encore des balises
// <a> déjà enrichies) en texte brut. Les liens <a> sont convertis en
// leur seul texte visible via textContent (le href est ignoré).
function stripHtml(html) {
  // Certains champs (ex. biographie) peuvent être des objets selon la
  // version : on cherche alors le texte dans leurs sous-champs usuels.
  if (html && typeof html === "object") {
    html = [html.value, html.text, html.content, html.public, html.html]
      .find(v => typeof v === "string") ?? "";
  }
  if (!html || typeof html !== "string") return "";
  const div = document.createElement("div");
  div.innerHTML = cleanCompendiumRefs(html);
  return div.textContent.trim();
}

export function buildMarkdown(actor, { includeDetails, flavor }) {
  const sys = actor.system;
  const isNpc = actor.type === "npc";

  // ------------------------------------------------------------
  // Attributs / rangs / dés
  // ------------------------------------------------------------
  const formatDie = (sides, mod) => {
    const s = sides ?? 4;
    if (!mod) return `d${s}`;
    return `d${s}${mod > 0 ? "+" + mod : mod}`;
  };

  const rankFromAdvances = (adv) => {
    if (adv >= 16) return "Légendaire";
    if (adv >= 12) return "Héroïque";
    if (adv >= 8) return "Vétéran";
    if (adv >= 4) return "Aguerri";
    return "Novice";
  };

  const attrNames = {
    agility: "Agilité",
    smarts: "Intellect",
    spirit: "Âme",
    strength: "Force",
    vigor: "Vigueur"
  };

  let md = "";

  // ------------------------------------------------------------
  // En-tête
  // ------------------------------------------------------------
  md += `# ${actor.name}\n\n`;

  const archetype = gp(sys, "details.archetype") || "";
  const ancestryItem = actor.items.find(i => i.type === "ancestry");
  const speciesName = ancestryItem?.name
    || gp(sys, "details.species.name") || gp(sys, "details.ancestry") || "";
  const advancesCount = gp(sys, "advances.value") ?? 0;
  const storedRank = gp(sys, "details.rank") || gp(sys, "advances.rank");
  const rank = storedRank || rankFromAdvances(advancesCount);
  const wildcard = sys.wildcard ? "Oui" : "Non";
  // Un PNJ n'a souvent ni rang ni avancements ; un Extra n'a ni Jetons ni Conviction.
  const showRank = !isNpc || !!storedRank || advancesCount > 0;
  const showBennies = !isNpc || !!sys.wildcard;

  if (archetype) md += `**Archétype :** ${archetype}  \n`;
  if (speciesName) md += `**Ascendance :** ${speciesName}  \n`;
  if (showRank) md += `**Rang :** ${rank} (${advancesCount} avancement${advancesCount > 1 ? "s" : ""})  \n`;
  md += `**Joker :** ${wildcard}\n\n`;

  // ------------------------------------------------------------
  // Attributs
  // ------------------------------------------------------------
  md += `## Attributs\n\n`;
  {
    const rows = [];
    const attrModifierNotes = [];
    for (const [key, label] of Object.entries(attrNames)) {
      const attr = gp(sys, `attributes.${key}`);
      const sides = gp(attr, "die.sides") ?? 4;
      const mod = firstNonZeroMod(gp(attr, "die.mod"), gp(attr, "modifier"), gp(attr, "bonus"));
      rows.push([label, formatDie(sides, mod)]);

      const named = findNamedModifiers(attr);
      if (named.length) attrModifierNotes.push(`- **${label} :** ${named.join(", ")}`);
    }

    md += renderTableOrList(["Attribut", "Dé"], rows, flavor);

    if (attrModifierNotes.length) {
      md += `**Modificateurs situationnels :**\n\n${attrModifierNotes.join("\n")}\n\n`;
    }
  }

  // ------------------------------------------------------------
  // Statistiques dérivées (dont Allure détaillée)
  // ------------------------------------------------------------
  md += `## Statistiques dérivées\n\n`;

  const parry = gp(sys, "stats.parry.value") ?? "—";
  const toughness = gp(sys, "stats.toughness.value") ?? "—";
  const armorTough = gp(sys, "stats.toughness.armor") ?? 0;
  const bennies = gp(sys, "bennies.value") ?? "—";
  const beniesMax = gp(sys, "bennies.max") ?? "—";
  const wounds = gp(sys, "wounds.value") ?? 0;
  const woundsMax = gp(sys, "wounds.max") ?? 0;
  const fatigue = gp(sys, "fatigue.value") ?? 0;
  const fatigueMax = gp(sys, "fatigue.max") ?? 0;
  const conviction = gp(sys, "conviction.value");

  md += `- **Parade :** ${parry}\n`;
  md += `- **Résistance :** ${toughness}${armorTough ? ` (${armorTough})` : ""}\n`;
  if (showBennies) md += `- **Jetons :** ${bennies} / ${beniesMax}\n`;
  md += `- **Blessures :** ${wounds} / ${woundsMax}\n`;
  md += `- **Fatigue :** ${fatigue} / ${fatigueMax}\n`;
  if (showBennies && conviction !== undefined) md += `- **Conviction :** ${conviction}\n`;

  const paceGround = firstDefined(
    gp(sys, "pace.ground"), gp(sys, "pace.default"),
    gp(sys, "pace.ground.value"), gp(sys, "pace.base"),
    gp(sys, "stats.speed.adjusted"), gp(sys, "stats.speed.value")
  );
  const paceSwim = firstDefined(gp(sys, "pace.swim"), gp(sys, "pace.swim.value"));
  const paceFly = firstDefined(gp(sys, "pace.fly"), gp(sys, "pace.fly.value"));
  const paceBurrow = firstDefined(gp(sys, "pace.burrow"), gp(sys, "pace.burrow.value"));

  const runningDieSides = firstDefined(
    gp(sys, "pace.running.die"), gp(sys, "pace.runningDie.sides"),
    gp(sys, "stats.runningDie.sides"), gp(sys, "runningDie.sides")
  );
  const runningDieMod = firstDefined(
    gp(sys, "pace.running.mod"), gp(sys, "pace.runningDie.mod"),
    gp(sys, "stats.runningDie.mod"), gp(sys, "runningDie.mod"), 0
  ) ?? 0;
  const runningDieLabel = runningDieSides
    ? `d${runningDieSides}${runningDieMod > 0 ? "+" + runningDieMod : runningDieMod < 0 ? runningDieMod : ""}`
    : "d6";

  md += `- **Allure (Terrestre) :** ${paceGround ?? "—"}\n`;
  if (paceSwim !== undefined) md += `  - Nage : ${paceSwim}\n`;
  if (paceFly !== undefined) md += `  - Vol : ${paceFly}\n`;
  if (paceBurrow !== undefined) md += `  - Fouissement : ${paceBurrow}\n`;
  md += `- **Dé de course :** ${runningDieLabel}\n`;
  md += `\n`;

  const additionalStats = gp(sys, "additionalStats") || {};
  const additionalStatEntries = Object.entries(additionalStats);
  if (additionalStatEntries.length) {
    md += `**Statistiques additionnelles :**\n\n`;
    for (const [key, stat] of additionalStatEntries) {
      const label = firstDefined(stat?.label, stat?.short, key);
      let value = stat?.value;
      if (value === undefined || value === null) {
        value = (stat !== null && typeof stat === "object") ? undefined : stat;
      }
      if (value === undefined || value === null || typeof value === "object") value = "N/A";
      md += `- **${label} :** ${value}\n`;
    }
    md += `\n`;
  }

  // ------------------------------------------------------------
  // Progression / Avancements détaillés (masquée si vide)
  // ------------------------------------------------------------
  const advancesRoot = gp(sys, "advances") || {};

  const progArrayKeys = ["list", "entries", "items", "advances", "records"];
  let advancesArray = null;

  for (const k of progArrayKeys) {
    const candidate = advancesRoot[k];
    if (Array.isArray(candidate) && candidate.length) {
      advancesArray = candidate;
      break;
    }
    if (candidate && typeof candidate === "object" && !Array.isArray(candidate)) {
      const vals = Object.values(candidate);
      if (vals.length && typeof vals[0] === "object") {
        advancesArray = vals;
        break;
      }
    }
  }

  const legacyAdvancesText = stripHtml(firstDefined(
    advancesRoot.text, advancesRoot.summary, advancesRoot.notes, advancesRoot.value,
    gp(sys, "details.advances")
  ));

  const hasProgressionContent = advancesCount > 0 || (advancesArray && advancesArray.length) || !!legacyAdvancesText;

  if (hasProgressionContent) {
    md += `## Progression\n\n`;
    md += `**Nombre d'avancements :** ${advancesCount}\n\n`;

    if (advancesArray && advancesArray.length) {
      const headers = ["#", "Rang", "Bénéfice", "Détail"];
      const rows = advancesArray.map((entry, i) => {
        const entryRank = firstDefined(entry.rank, entry.rankLabel, entry.label, "—");
        const benefit = firstDefined(entry.benefit, entry.type, entry.name, entry.title, "—");
        const detail = stripHtml(firstDefined(entry.notes, entry.description, entry.text, entry.value, "")) || "—";
        return [String(i + 1), entryRank, benefit, detail];
      });
      md += renderTableOrList(headers, rows, flavor);
    } else if (legacyAdvancesText) {
      md += `${legacyAdvancesText}\n\n`;
    } else {
      md += `_Détail des avancements non trouvé dans un champ standard. Vérifiez \`actor.system.advances\` dans la console si le mode "Expanded" est actif._\n\n`;
    }
  }

  // ------------------------------------------------------------
  // Compétences
  // ------------------------------------------------------------
  const skills = actor.items.filter(i => i.type === "skill").sort((a, b) => a.name.localeCompare(b.name));
  if (skills.length) {
    md += `## Compétences\n\n`;
    const rows = [];
    const skillModifierNotes = [];
    for (const s of skills) {
      const attrKey = gp(s.system, "attribute") || "";
      const attrLabel = attrKey ? (attrNames[attrKey] || attrKey) : "";
      const displayName = attrLabel ? `${s.name} (${attrLabel})` : s.name;

      const sides = gp(s.system, "die.sides") ?? 4;
      const mod = firstNonZeroMod(
        gp(s.system, "die.mod"), gp(s.system, "modifier"), gp(s.system, "bonus"), gp(s.system, "mod")
      );
      rows.push([displayName, formatDie(sides, mod)]);

      const named = findNamedModifiers(s.system);
      if (named.length) skillModifierNotes.push(`- **${s.name} :** ${named.join(", ")}`);
    }

    md += renderTableOrList(["Compétence", "Dé"], rows, flavor);

    if (skillModifierNotes.length) {
      md += `**Modificateurs situationnels :**\n\n${skillModifierNotes.join("\n")}\n\n`;
    }
  }

  // ------------------------------------------------------------
  // Atouts (Edges) — noms seuls par défaut, détail sur option
  // ------------------------------------------------------------
  const edges = actor.items.filter(i => i.type === "edge").sort((a, b) => a.name.localeCompare(b.name));
  if (edges.length) {
    md += `## Atouts\n\n`;
    if (!includeDetails) {
      md += edges.map(e => `- ${e.name}`).join("\n") + "\n\n";
    } else {
      for (const e of edges) {
        const desc = stripHtml(gp(e.system, "description"));
        md += `### ${e.name}\n${desc || "_Pas de description_"}\n\n`;
      }
    }
  }

  // ------------------------------------------------------------
  // Handicaps (Hindrances) — noms seuls par défaut, détail sur option
  // ------------------------------------------------------------
  const hindrances = actor.items.filter(i => i.type === "hindrance").sort((a, b) => a.name.localeCompare(b.name));
  if (hindrances.length) {
    md += `## Handicaps\n\n`;
    if (!includeDetails) {
      md += hindrances.map(h => {
        const major = gp(h.system, "major") ? "Majeur" : "Mineur";
        return `- ${h.name} (${major})`;
      }).join("\n") + "\n\n";
    } else {
      for (const h of hindrances) {
        const major = gp(h.system, "major") ? "Majeur" : "Mineur";
        const desc = stripHtml(gp(h.system, "description"));
        md += `### ${h.name} (${major})\n${desc || "_Pas de description_"}\n\n`;
      }
    }
  }

  // ------------------------------------------------------------
  // Capacités spéciales (abilities liées à l'Ascendance/Ancestry ou
  // granted par d'autres sources). Le nom exact du type d'objet varie
  // selon la version du système ; plusieurs candidats sont tentés.
  // ------------------------------------------------------------
  const abilityTypeCandidates = ["ability", "special-ability", "feature", "racial-ability"];
  const specialAbilities = actor.items
    .filter(i => abilityTypeCandidates.includes(i.type))
    .sort((a, b) => a.name.localeCompare(b.name));

  if (specialAbilities.length) {
    md += `## Capacités spéciales\n\n`;
    if (!includeDetails) {
      md += specialAbilities.map(a => `- ${a.name}`).join("\n") + "\n\n";
    } else {
      for (const a of specialAbilities) {
        const desc = stripHtml(gp(a.system, "description"));
        md += `### ${a.name}\n${desc || "_Pas de description_"}\n\n`;
      }
    }
  }

  // ------------------------------------------------------------
  // Pouvoirs (Powers) — infos mécaniques toujours visibles,
  // description complète seulement si includeDetails est actif.
  // ------------------------------------------------------------
  const powers = actor.items.filter(i => i.type === "power").sort((a, b) => a.name.localeCompare(b.name));
  if (powers.length) {
    md += `## Pouvoirs\n\n`;
    if (!includeDetails) {
      md += powers.map(p => {
        const pp = gp(p.system, "pp") ?? "—";
        const range = gp(p.system, "range") || "—";
        const duration = gp(p.system, "duration") || "—";
        return `- ${p.name} (PP: ${pp}, Portée: ${range}, Durée: ${duration})`;
      }).join("\n") + "\n\n";
    } else {
      for (const p of powers) {
        const pp = gp(p.system, "pp") ?? "—";
        const range = gp(p.system, "range") || "—";
        const duration = gp(p.system, "duration") || "—";
        const desc = stripHtml(gp(p.system, "description"));
        md += `### ${p.name}\n`;
        md += `**PP :** ${pp} | **Portée :** ${range} | **Durée :** ${duration}\n\n`;
        md += `${desc || "_Pas de description_"}\n\n`;
      }
    }
  }

  // ------------------------------------------------------------
  // Argent : Dé de Richesse (system.details.wealth = {die, modifier,
  // "wild-die"}) si la règle "Wealth" est active pour ce monde ;
  // sinon numéraire classique (system.details.currency). On n'affiche
  // jamais les deux en même temps : le Dé de Richesse remplace le
  // numéraire quand il est configuré. Affiché dans la section
  // Équipement, juste avant la liste des objets.
  // ------------------------------------------------------------
  function formatWealthDie(val) {
    if (!val || typeof val !== "object" || val.die === undefined) return null;
    const mod = Number(val.modifier) || 0;
    let label = `d${val.die}${mod > 0 ? "+" + mod : mod < 0 ? mod : ""}`;
    const wildDie = val["wild-die"];
    if (wildDie !== undefined && wildDie !== val.die) {
      label += ` (dé sauvage : d${wildDie})`;
    }
    return label;
  }

  const wealthData = gp(sys, "details.wealth");
  let wealthLabel = formatWealthDie(wealthData);

  if (!wealthLabel) {
    // Repli : autre emplacement possible selon le monde/module tiers.
    const wealthMatch = deepFindByKeyPattern(sys, /wealth|richesse|fortune/i, 4);
    if (wealthMatch) {
      const val = wealthMatch.value;
      if (val && typeof val === "object") {
        wealthLabel = formatWealthDie(val) || firstDefined(val.value, null);
      } else {
        wealthLabel = val;
      }
    }
  }

  const currency = gp(sys, "details.currency");
  const money = isNpc && !Number(currency) ? undefined : currency;

  // ------------------------------------------------------------
  // Équipement
  // ------------------------------------------------------------
  const gear = actor.items.filter(i => ["gear", "weapon", "armor", "shield", "consumable"].includes(i.type))
    .sort((a, b) => a.name.localeCompare(b.name));

  const hasEquipmentSection = gear.length > 0 || !!wealthLabel || money !== undefined;

  if (hasEquipmentSection) {
    md += `## Équipement\n\n`;

    if (wealthLabel) {
      md += `**Richesse (dé) :** ${wealthLabel}\n\n`;
    } else if (money !== undefined) {
      md += `**Argent :** ${money}\n\n`;
    }

    const weapons = gear.filter(i => i.type === "weapon");
    const armors = gear.filter(i => i.type === "armor" || i.type === "shield");
    const misc = gear.filter(i => i.type === "gear" || i.type === "consumable");

    // Nombre de charges restantes d'un consommable (plusieurs noms de
    // champs possibles selon la version du système).
    function getCharges(item) {
      const root = gp(item.system, "charges");
      if (!root || !root.hasCharges) return null;
      const list = root.charges;
      if (!Array.isArray(list) || !list.length) return null;
      return list
        .map(c => (list.length > 1 ? `${c.name} : ${c.value}/${c.max}` : `${c.value}/${c.max}`))
        .join(", ");
    }

    if (weapons.length) {
      md += `### Armes\n\n`;

      // Résolution de "@str" dans les formules de dégâts (ex: "@str+d4")
      // en le dé de Force réel du personnage (ex: "d4+d4").
      const strAttr = gp(sys, "attributes.strength");
      const strSides = gp(strAttr, "die.sides") ?? 4;
      const strMod = firstNonZeroMod(gp(strAttr, "die.mod"), gp(strAttr, "modifier"), gp(strAttr, "bonus"));
      const strengthDieLabel = formatDie(strSides, strMod);
      const resolveDamage = (dmg) => dmg ? String(dmg).replace(/@str/gi, strengthDieLabel) : dmg;

      if (flavor === "discord") {
        // Rendu compact : on omet les infos non pertinentes ou par
        // défaut (PA à 0, CdT à 1, portée non chiffrée type "Corps à
        // corps", et le statut "Équipée" qui n'apporte rien ici).
        const isRanged = (range) => /^\d+\s*\/\s*\d+\s*\/\s*\d+$/.test(String(range || "").trim());
        const rows = weapons.map(w => {
          const name = w.name;
          const damage = resolveDamage(gp(w.system, "damage")) || "—";
          const range = gp(w.system, "range");
          const rof = gp(w.system, "rof");
          const ap = gp(w.system, "ap");

          const parts = [`Dégâts : ${damage}`];
          if (isRanged(range)) parts.push(`Portée : ${range}`);
          if (rof !== undefined && rof !== null && Number(rof) !== 1) parts.push(`CdT : ${rof}`);
          if (ap !== undefined && ap !== null && Number(ap) !== 0) parts.push(`PA : ${ap}`);

          return `- **${name}** — ${parts.join(", ")}`;
        });
        md += rows.join("\n") + "\n\n";
      } else {
        const headers = ["Nom", "Dégâts", "Portée", "CdT", "PA", "Équipée"];
        const rows = weapons.map(w => [
          w.name,
          resolveDamage(gp(w.system, "damage")) || "—",
          gp(w.system, "range") || "—",
          gp(w.system, "rof") ?? "—",
          gp(w.system, "ap") ?? "—",
          isEquipped(w.system) ? "Oui" : "Non"
        ]);
        md += renderTableOrList(headers, rows, flavor);
      }
    }

    if (armors.length) {
      md += `### Armures / Boucliers\n\n`;
      if (flavor === "discord") {
        const rows = armors.map(a => `- **${a.name}** — Armure : ${gp(a.system, "armor") ?? "—"}`);
        md += rows.join("\n") + "\n\n";
      } else {
        const headers = ["Nom", "Armure", "Équipée"];
        const rows = armors.map(a => [
          a.name,
          gp(a.system, "armor") ?? "—",
          isEquipped(a.system) ? "Oui" : "Non"
        ]);
        md += renderTableOrList(headers, rows, flavor);
      }
    }

    if (misc.length) {
      md += `### Divers\n\n`;
      if (flavor === "discord") {
        const rows = misc.map(g => {
          const qty = gp(g.system, "quantity") ?? 1;
          const weight = gp(g.system, "weight");
          const charges = g.type === "consumable" ? getCharges(g) : null;
          const parts = [];
          if (Number(qty) !== 1) parts.push(`Quantité : ${qty}`);
          if (weight !== undefined && weight !== null && Number(weight) !== 0) {
            parts.push(`Poids : ${weight}`);
          }
          if (charges !== null) parts.push(`Charges : ${charges}`);
          return `- **${g.name}**${parts.length ? ` — ${parts.join(", ")}` : ""}`;
        });
        md += rows.join("\n") + "\n\n";
      } else {
        const headers = ["Nom", "Quantité", "Poids", "Charges"];
        const rows = misc.map(g => [
          g.name,
          gp(g.system, "quantity") ?? 1,
          gp(g.system, "weight") ?? "—",
          g.type === "consumable" ? (getCharges(g) ?? "—") : "—"
        ]);
        md += renderTableOrList(headers, rows, flavor);
      }
    }
  }

  // ------------------------------------------------------------
  // Filet de sécurité : tout type d'objet non explicitement géré
  // ci-dessus (au cas où le nom réel du type "Ascendance" ou
  // "Capacité spéciale" différerait des candidats testés plus haut).
  // Les items de type "action" sont volontairement ignorés (aucun
  // intérêt pour une fiche exportée). Rien d'autre n'est donc perdu
  // silencieusement.
  // ------------------------------------------------------------
  const knownItemTypes = new Set([
    "skill", "edge", "hindrance", "power",
    "gear", "weapon", "armor", "shield", "consumable",
    "ancestry", "action", ...abilityTypeCandidates
  ]);
  const otherItems = actor.items
    .filter(i => !knownItemTypes.has(i.type))
    .sort((a, b) => a.name.localeCompare(b.name));

  if (otherItems.length) {
    md += `## Autres éléments\n\n`;
    md += `_Objets d'un type non géré explicitement par ce script (vérifiez s'il s'agit de capacités spéciales, d'un module tiers, etc.) :_\n\n`;
    md += otherItems.map(o => `- ${o.name} (type : \`${o.type}\`)`).join("\n") + "\n\n";
  }

  // ------------------------------------------------------------
  // Biographie (3 sous-parties) + Notes séparées
  // ------------------------------------------------------------
  const bioDescription = stripHtml(firstDefined(
    gp(sys, "details.biography.value"), gp(sys, "details.biography"), ""
  ));
  const bioAppearance = stripHtml(firstDefined(
    gp(sys, "details.appearance.value"), gp(sys, "details.appearance"), ""
  ));
  const bioGoals = stripHtml(firstDefined(
    gp(sys, "details.goals.value"), gp(sys, "details.goals"),
    gp(sys, "details.motivation.value"), gp(sys, "details.motivation"), ""
  ));
  const notes = stripHtml(firstDefined(
    gp(sys, "details.notes.value"), gp(sys, "details.notes"), ""
  ));

  if (bioDescription || bioAppearance || bioGoals) {
    md += `## Biographie\n\n`;
    if (bioDescription) md += `### Description\n\n${bioDescription}\n\n`;
    if (bioAppearance) md += `### Apparence\n\n${bioAppearance}\n\n`;
    if (bioGoals) md += `### Motivations / Objectifs\n\n${bioGoals}\n\n`;
  }

  if (notes) {
    md += `## Notes\n\n${notes}\n\n`;
  }
  return md;
}
