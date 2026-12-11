// Named setups saved per keyboard (board profiles): the lighting profile plus, when the
// keymap tab has read them, the keymap layers. Kept in its own module so it can be tested
// without pulling in the lighting tab's heavier dependencies.
import { store } from "../devices.js";

export function boardProfileKey(kb) {
  return "boardProfiles." + (kb.key || kb.id);
}

export function readBoardProfiles(kb) {
  const v = store.get(boardProfileKey(kb), []);
  return Array.isArray(v) ? v : [];
}

export function writeBoardProfiles(kb, list) {
  store.set(boardProfileKey(kb), list);
}

/** The keymap edit state for this board, or null when it belongs to another keyboard. */
export function keymapForBoard(keymapEdit, kb) {
  return keymapEdit?.adapter === kb ? keymapEdit : null;
}

/** Why a saved profile cannot be applied to this board, or "" when it can. */
export function profileBlockReason(kb, profile) {
  if (!kb?.lighting) return "This keyboard can't take this profile";
  if (profile?.keymap && !kb.keymap)
    return "This profile holds keys, but this keyboard has no keymap control";
  return "";
}

/**
 * The keymap as it would be written now: the keyboard's layers with the pending edits
 * merged in. Returns null until the keymap has been read.
 */
export function keymapSnapshot(keymapEdit) {
  if (!keymapEdit?.layers?.length) return null;
  const layers = keymapEdit.layers.map((layer, l) =>
    layer.map((code, i) => {
      const key = `${l}:${i}`;
      return keymapEdit.edits?.has(key) ? keymapEdit.edits.get(key) : code;
    }),
  );
  return { layerCount: layers.length, layers };
}

/**
 * The keys a saved profile would change in the keymap now, as { layer, key, code, before }.
 * Empty when the profile has no keymap, the layers differ, or the keymap isn't read.
 */
export function keymapChanges(profile, keymapEdit) {
  const saved = profile?.keymap?.layers;
  if (!Array.isArray(saved) || !saved.length || !keymapEdit?.layers?.length) return [];
  const out = [];
  saved.forEach((layer, l) => {
    if (!Array.isArray(layer) || !keymapEdit.layers[l]) return;
    layer.forEach((code, i) => {
      if (i >= keymapEdit.layers[l].length) return;
      const before = keymapEdit.layers[l][i];
      if (before !== code) out.push({ layer: l, key: i, code, before });
    });
  });
  return out;
}

/** What a saved profile holds, for the list. */
export function profileContents(profile) {
  const layers = profile?.keymap?.layers?.length;
  return layers ? `Lighting + keymap (${layers} layers)` : "Lighting";
}
