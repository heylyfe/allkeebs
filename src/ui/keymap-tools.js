// Pure helpers behind the Keymap tab: layer copy/paste, starter layers, keycode search and
// the history of applied writes, so undo can put the old keycodes back.

export const KC_NO = 0;
export const KC_TRNS = 1;

const labelOf = (key) =>
  String(key?.label || key?.code || "")
    .trim()
    .toLowerCase();

const MEDIA_BY_FN = {
  f1: 168, // Mute
  f2: 170, // Vol-
  f3: 169, // Vol+
  f4: 172, // Prev
  f5: 174, // Play
  f6: 171, // Next
  f7: 173, // Stop
};

const MEDIA_BY_DIGIT = { 1: 168, 2: 170, 3: 169, 4: 172, 5: 174, 6: 171, 7: 173 };

// Keypad keycodes: digits, then the operators. A numpad layer leaves every other key
// transparent, so the rest of the board keeps working through the lower layer.
const NUMPAD_BY_LETTER = {
  u: 89,
  i: 90,
  o: 91,
  j: 92,
  k: 93,
  l: 94,
  m: 95,
  ",": 96,
  ".": 97,
  space: 98,
};
const NUMPAD_BY_DIGIT = { 7: 89, 8: 90, 9: 91, 4: 92, 5: 93, 6: 94, 1: 95, 2: 96, 3: 97, 0: 98 };
const NUMPAD_OPERATORS = { "/": 84, "*": 85, "-": 86, "=": 87, "+": 87, enter: 88 };

const WIN_LABEL = /^(win|gui|super|meta)$/;

/** The layer as it would be written now: saved codes with the pending edits merged in. */
export function mergedLayer(layers, edits, layer) {
  const base = layers?.[layer] || [];
  return base.map((code, i) => {
    const key = `${layer}:${i}`;
    return edits?.has(key) ? edits.get(key) : code;
  });
}

/** Copying a layer stores the merged codes; pasting turns them into pending edits. */
export function pasteLayerEdits(layer, clip, target) {
  const out = new Map();
  if (!Array.isArray(clip)) return out;
  clip.forEach((code, i) => {
    if (target?.[i] !== code) out.set(`${layer}:${i}`, code);
  });
  return out;
}

/**
 * A complete starter layer as Map(index -> keycode). Every key starts transparent, then the
 * chosen keys get their codes. `base` is handled by the caller (it removes the pending edits).
 */
export function starterLayer(kind, keys) {
  const list = Array.isArray(keys) ? keys : [];
  const out = new Map(list.map((_, i) => [i, KC_TRNS]));
  if (kind === "transparent") return out;
  if (kind === "blank") return new Map(list.map((_, i) => [i, KC_NO]));
  if (kind === "gaming") {
    list.forEach((key, i) => {
      if (WIN_LABEL.test(labelOf(key))) out.set(i, KC_NO);
    });
    return out;
  }
  if (kind === "media") {
    const byFn = list.some((key) => MEDIA_BY_FN[labelOf(key)] != null);
    const map = byFn ? MEDIA_BY_FN : MEDIA_BY_DIGIT;
    list.forEach((key, i) => {
      const code = map[labelOf(key)];
      if (code != null) out.set(i, code);
    });
    return out;
  }
  if (kind === "numpad") {
    // Prefer the letters on the right hand (U I O / J K L / M , . / Space). Boards without
    // those fall back to the top-row digits.
    const labels = list.map(labelOf);
    const byLetter = labels.filter((l) => NUMPAD_BY_LETTER[l] != null).length >= 5;
    const map = byLetter ? NUMPAD_BY_LETTER : NUMPAD_BY_DIGIT;
    list.forEach((key, i) => {
      const label = labelOf(key);
      const code = map[label] ?? NUMPAD_OPERATORS[label];
      if (code != null) out.set(i, code);
    });
    return out;
  }
  return new Map();
}

/** Keycodes whose label or title contains the search text. Empty search gives no list. */
export function searchKeycodes(groups, query, describe) {
  const q = String(query || "")
    .trim()
    .toLowerCase();
  if (!q) return [];
  return (groups || [])
    .flatMap((g) => g.keycodes || [])
    .filter((code) => {
      const d = describe(code) || {};
      return `${d.label || ""} ${d.title || ""}`.toLowerCase().includes(q);
    })
    .slice(0, 160);
}

/**
 * The keys an apply will write, with the value each key had before it. One batch is kept in
 * the history so "Undo last write" can queue the old codes again.
 */
export function keymapBatch(edits, layers) {
  const out = [];
  for (const [key, code] of edits || []) {
    const [layer, index] = String(key).split(":").map(Number);
    out.push({ layer, key: index, before: layers?.[layer]?.[index], code });
  }
  return out;
}

/** Pending edits that put a batch's old codes back. */
export function undoBatch(batch) {
  const out = new Map();
  for (const c of batch || []) {
    // A key that had no code recorded (read failed) cannot be put back.
    if (c.before == null) continue;
    out.set(`${c.layer}:${c.key}`, c.before);
  }
  return out;
}
