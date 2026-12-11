// Named setups per keyboard: the lighting profile and its tweaks, plus any pending keymap
// edits. Stored under "boardProfiles.<key>" so they stay with the board. Pure data helpers
// here; the pages apply them through the pending-changes bar.

import { store } from "../devices.js";

const LIMIT = 24;

/** The saved profiles for one board key, oldest first. */
export function listBoardProfiles(boardKey) {
  if (!boardKey) return [];
  const raw = store.get("boardProfiles." + boardKey, []);
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((p) => p && typeof p.name === "string" && p.lighting && typeof p.lighting === "object")
    .slice(-LIMIT);
}

/**
 * Save a profile for a board. `data` is { lighting, keymapEdits? } where lighting holds
 * h/s/br/speed/fw values and keymapEdits is a list of { layer, index, code }.
 * Returns the stored profile with its name.
 */
export function saveBoardProfile(boardKey, name, data) {
  const clean = String(name || "").trim();
  if (!boardKey) throw new Error("No keyboard is selected, so there is nowhere to save this yet.");
  if (!clean) throw new Error("Give this profile a name first.");
  if (!data?.lighting || typeof data.lighting !== "object")
    throw new Error("This profile has no lighting settings to save.");
  const edits = Array.isArray(data.keymapEdits)
    ? data.keymapEdits
        .filter(
          (e) =>
            e &&
            Number.isInteger(e.layer) &&
            e.layer >= 0 &&
            Number.isInteger(e.index) &&
            e.index >= 0 &&
            Number.isInteger(e.code),
        )
        .map((e) => ({ layer: e.layer, index: e.index, code: e.code }))
    : [];
  const profile = {
    name: clean.slice(0, 80),
    savedAt: new Date().toISOString(),
    lighting: { ...data.lighting },
    keymapEdits: edits,
  };
  const list = listBoardProfiles(boardKey).filter((p) => p.name !== profile.name);
  list.push(profile);
  store.set("boardProfiles." + boardKey, list.slice(-LIMIT));
  return profile;
}

/** Remove one named profile from a board. Returns true when something was removed. */
export function removeBoardProfile(boardKey, name) {
  if (!boardKey || !name) return false;
  const list = listBoardProfiles(boardKey);
  const next = list.filter((p) => p.name !== name);
  if (next.length === list.length) return false;
  store.set("boardProfiles." + boardKey, next);
  return true;
}
