/** Export d'une fiche de PJ ou de PNJ : choix de l'acteur, options, copie dans le presse-papiers. */
import { canExport } from "../rules/markdown.js";
import { buildMarkdown } from "./markdown-build.js";

async function copyToClipboard(text) {
  try {
    if (game.clipboard?.copyPlainText) {
      await game.clipboard.copyPlainText(text);
      return true;
    }
  } catch (err) {
    console.warn("Export SWADE | game.clipboard a échoué :", err);
  }
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (err) {
    console.warn("Export SWADE | navigator.clipboard a échoué :", err);
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch (err) {
    console.warn("Export SWADE | execCommand a échoué :", err);
  }
  return false;
}

export async function exportMarkdown() {
  const { DialogV2 } = foundry.applications.api;

  // ------------------------------------------------------------
  // 1. Sélection de l'acteur (PJ, ou PNJ que l'on possède)
  // ------------------------------------------------------------
  let actor = null;

  if (canvas.tokens.controlled.length > 0) {
    actor = canvas.tokens.controlled[0].actor;
  } else if (game.user.targets.size > 0) {
    actor = Array.from(game.user.targets)[0].actor;
  } else if (game.user.character) {
    actor = game.user.character;
  }

  if (actor && !canExport(actor)) {
    ui.notifications.warn(`Vous ne pouvez pas exporter ${actor.name} : seuls les PJ et les PNJ que vous possédez sont exportables.`);
    actor = null;
  }

  if (!actor) {
    const owned = game.actors.filter(a => a.isOwner && canExport(a))
      .sort((a, b) => a.name.localeCompare(b.name));
    if (owned.length === 0) {
      ui.notifications.error("Aucun PJ ni PNJ exportable. Sélectionnez un jeton ou possédez l'acteur.");
      return;
    }
    const group = (label, type) => {
      const options = owned.filter(a => a.type === type)
        .map(a => `<option value="${a.id}">${a.name}</option>`).join("");
      return options ? `<optgroup label="${label}">${options}</optgroup>` : "";
    };
    const options = group("Personnages Joueurs", "character") + group("PNJ", "npc");
    actor = await DialogV2.wait({
      window: { title: "Choisir un personnage" },
      content: `<div class="form-group"><label>Personnage :</label><select name="actor-select">${options}</select></div>`,
      buttons: [
        {
          action: "ok",
          label: "Suivant",
          default: true,
          callback: (event, button, dialog) => {
            const id = dialog.element.querySelector('[name="actor-select"]').value;
            return game.actors.get(id);
          }
        }
      ],
      rejectClose: false
    });
  }

  if (!actor) return;

  // ------------------------------------------------------------
  // 2. Options d'export
  // ------------------------------------------------------------
  const exportOptions = await DialogV2.wait({
    window: { title: "Options d'export" },
    content: `
      <div class="form-group">
        <label>
          <input type="checkbox" name="opt-details">
          Inclure le détail (description) des Atouts, Handicaps et Pouvoirs
        </label>
        <p class="notes">Par défaut, seuls les noms sont exportés.</p>
      </div>
      <div class="form-group">
        <label for="opt-flavor">Format Markdown :</label>
        <select name="opt-flavor" style="width:100%;">
          <option value="standard">Standard (avec tableaux)</option>
          <option value="discord">Compatible Discord (listes à puces, sans tableaux)</option>
        </select>
      </div>
    `,
    buttons: [
      {
        action: "ok",
        label: "Exporter",
        default: true,
        callback: (event, button, dialog) => ({
          includeDetails: dialog.element.querySelector('[name="opt-details"]').checked,
          flavor: dialog.element.querySelector('[name="opt-flavor"]').value
        })
      },
      {
        action: "cancel",
        label: "Annuler",
        callback: () => false
      }
    ],
    rejectClose: false
  });

  if (!exportOptions) return;
  const { includeDetails, flavor } = exportOptions;

  const md = buildMarkdown(actor, { includeDetails, flavor });

  const autoCopied = await copyToClipboard(md);

  const lenWarning = flavor === "discord" && md.length > 2000
    ? `<p><strong>⚠️ ${md.length} caractères</strong> — dépasse la limite de 2000 d'un message Discord standard, il faudra le couper.</p>`
    : "";

  const resultDialog = new DialogV2({
    window: { title: `Fiche Markdown — ${actor.name}` },
    content: `
      <p>${autoCopied
        ? "Le texte a normalement été copié dans le presse-papiers. Si le collage ne donne rien, cliquez sur <strong>Copier</strong>."
        : "La copie automatique a été bloquée par le navigateur : cliquez sur <strong>Copier</strong>, ou sélectionnez le texte et faites <kbd>Ctrl+C</kbd>."}</p>
      ${lenWarning}
      <textarea name="md-output" rows="20" style="width:100%; font-family: monospace;" readonly></textarea>
    `,
    buttons: [
      {
        action: "copy",
        label: "Copier",
        icon: "fa-solid fa-copy",
        default: true,
        callback: async (event, button, dialog) => {
          const ok = await copyToClipboard(md);
          if (ok) {
            ui.notifications.info(`Fiche de ${actor.name} copiée dans le presse-papiers.`);
          } else {
            const ta = dialog.element.querySelector('[name="md-output"]');
            ta?.focus();
            ta?.select();
            ui.notifications.warn("Copie bloquée : le texte est sélectionné, faites Ctrl+C.");
          }
        }
      },
      { action: "close", label: "Fermer" }
    ],
    position: { width: 640 }
  });
  await resultDialog.render({ force: true });
  const outputArea = resultDialog.element?.querySelector('[name="md-output"]');
  if (outputArea) outputArea.value = md;
}
