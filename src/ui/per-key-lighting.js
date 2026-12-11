// Per-key lighting helpers: which keyboards expose per-key colours, and how a colour
// map is stored. The editor in the Lighting tab paints exceptions on top of the profile
// colour; only keyboards whose driver offers `perKey` get the editor and the write.

import { store } from "../devices.js";

/** True when this keyboard's lighting can set colours key by key. */
export function supportsPerKey(kb) {
  return !!(kb?.lighting?.perKey && typeof kb.lighting.perKey.apply === "function");
}

/** The key index a per-key colour applies to, or null. Keys are addressed by layout index. */
export function perKeyIndex(key) {
  return Number.isInteger(key?.i) ? key.i : null;
}

/**
 * Colours saved for one board: { "<layoutIndex>": "#rrggbb" }.
 * Stored under "perKey.<boardKey>" so they stay with that USB id.
 */
export function loadPerKeyColors(boardKey) {
  if (!boardKey) return {};
  const raw = store.get("perKey." + boardKey, {});
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out = {};
  for (const [k, v] of Object.entries(raw)) {
    if (/^\d+$/.test(k) && typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v))
      out[k] = v.toLowerCase();
  }
  return out;
}

export function savePerKeyColors(boardKey, colors) {
  if (!boardKey) return;
  store.set("perKey." + boardKey, colors && typeof colors === "object" ? colors : {});
}

/** A copy of `colors` with one key changed. Pass null to clear that key. */
export function withPerKeyColor(colors, index, hex) {
  const next = { ...(colors || {}) };
  if (hex == null) delete next[String(index)];
  else if (/^#[0-9a-f]{6}$/i.test(hex)) next[String(index)] = hex.toLowerCase();
  return next;
}

/** Group a colour map into contiguous runs for the wire: [{ row, startColumn, colors }]. */
export function colorRuns(indexToColor, keys, { defaultRow = 0 } = {}) {
  const byRow = new Map();
  for (const key of keys || []) {
    const idx = perKeyIndex(key);
    if (idx == null) continue;
    const hex = indexToColor?.[String(idx)];
    if (!hex) continue;
    const row = Number.isInteger(key.mrow) ? key.mrow : defaultRow;
    const col = Number.isInteger(key.mcol) ? key.mcol : idx;
    if (!byRow.has(row)) byRow.set(row, []);
    byRow.get(row).push({ col, hex });
  }
  const runs = [];
  for (const [row, items] of [...byRow.entries()].sort((a, b) => a[0] - b[0])) {
    items.sort((a, b) => a.col - b.col);
    let run = null;
    for (const { col, hex } of items) {
      if (run && col === run.startColumn + run.colors.length) {
        run.colors.push(hexToRgb(hex));
      } else {
        run = { row, startColumn: col, colors: [hexToRgb(hex)] };
        runs.push(run);
      }
    }
  }
  return runs;
}

const hexToRgb = (hex) => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

/** The lines shown in the before/after preview for a per-key write. */
export function perKeyPreviewLines(colors, keys) {
  const runs = colorRuns(colors, keys);
  const n = Object.keys(colors || {}).length;
  if (!n) return ["Per-key colours: none. The profile colour applies to every key."];
  return [
    `Per-key colours: ${n} ${n === 1 ? "key" : "keys"} get their own colour`,
    `${runs.length} ${runs.length === 1 ? "row segment" : "row segments"} will be written to the keyboard.`,
  ];
}
