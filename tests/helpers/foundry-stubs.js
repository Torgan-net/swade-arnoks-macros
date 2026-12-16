/** Faux objets Foundry : enregistrent ce qui serait écrit. */
export function installStubs({ isGM = true, users = [], actors = [], scenes = [], macros = [], folders = [] } = {}) {
  const log = { updates: [], tokenUpdates: [], createdMacros: [], updatedMacros: [], createdFolders: [], warn: [], info: [], error: [] };
  globalThis.game = { user: { isGM }, users, actors, scenes, macros, folders };
  globalThis.ui = { notifications: {
    warn: (m) => log.warn.push(m), info: (m) => log.info.push(m), error: (m) => log.error.push(m)
  } };
  globalThis.Actor = { updateDocuments: async (u) => log.updates.push(...u) };
  globalThis.Folder = { create: async (d) => { log.createdFolders.push(d); const f = { id: "F1", ...d }; folders.push(f); return f; } };
  globalThis.Macro = {
    createDocuments: async (d) => log.createdMacros.push(...d),
    updateDocuments: async (d) => log.updatedMacros.push(...d)
  };
  return log;
}
