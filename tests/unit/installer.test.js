import test from "node:test";
import assert from "node:assert/strict";
import { installStubs } from "../helpers/foundry-stubs.js";
import { installMacros } from "../../scripts/services/installer.js";

const ID = "swade-arnoks-macros";

test("crée le dossier et la macro avec appel et icône", async () => {
  const log = installStubs();
  await installMacros();
  assert.equal(log.createdFolders[0].type, "Macro");
  const m = log.createdMacros[0];
  assert.equal(m.command, `game.modules.get("${ID}")?.api.run("jetons");`);
  assert.equal(m.img, `modules/${ID}/assets/icons/jetons.svg`);
  assert.equal(m.folder, "F1");
  assert.equal(m.flags[ID].key, "jetons");
});

test("relancé : met à jour sans doublon ni déplacement", async () => {
  const old = { id: "M1", name: "ancien", command: "x", img: "y", flags: { [ID]: { key: "jetons" } } };
  const log = installStubs({ macros: [old] });
  await installMacros();
  assert.equal(log.createdMacros.some((m) => m.flags[ID].key === "jetons"), false);
  assert.equal(log.updatedMacros[0]._id, "M1");
  assert.equal("folder" in log.updatedMacros[0], false);
});

test("déjà à jour : rien d'écrit", async () => {
  const log = installStubs();
  await installMacros();
  const done = log.createdMacros.map((m, i) => ({ id: `M${i}`, ...m }));
  const again = installStubs({ macros: done });
  await installMacros();
  assert.equal(again.createdMacros.length + again.updatedMacros.length, 0);
});

test("macros ouvertes aux joueurs : droit Observateur par défaut ; macros MJ : inchangé", async () => {
  const log = installStubs();
  await installMacros();
  const by = (k) => log.createdMacros.find((m) => m.flags[ID].key === k);
  assert.deepEqual(by("combat-de-masse").ownership, { default: 2 });
  assert.equal(by("jetons").ownership, undefined);
});
