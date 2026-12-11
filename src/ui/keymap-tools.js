// Keymap tools: copy/paste a key or a layer, and starter layers for common jobs.
// These are pure helpers over the pending-edit map ({ "layer:index": code }) and the
// layer arrays ({ layer: [codes...] }), so the Keymap tab and the tests share the logic.

const keyOf = (layer, index) => `${layer}:${index}`;

/** Group a pending edit map by layer: [{ layer, edits: [{ index, code }] }]. */
export function editsByLayer(edits) {
  const byLayer = new Map();
  if (!edits) return [];
  const entries = edits instanceof Map ? edits.entries() : Object.entries(edits);
  for (const [key, code] of entries) {
    const [layer, index] = String(key).split(":").map(Number);
    if (!Number.isInteger(layer) || !Number.isInteger(index)) continue;
    if (!byLayer.has(layer)) byLayer.set(layer, []);
    byLayer.get(layer).push({ index, code });
  }
  return [...byLayer.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([layer, list]) => ({ layer, edits: list.sort((a, b) => a.index - b.index) }));
}

/** One key's pending value, copied from a layer to another layer. */
export function copyKeyEdit(edits, fromLayer, index, toLayer, fromLayers) {
  const next = new Map(edits instanceof Map ? edits : Object.entries(edits || {}));
  const code = next.get(keyOf(fromLayer, index)) ?? fromLayers?.[fromLayer]?.[index];
  if (code == null) return next;
  next.set(keyOf(toLayer, index), code);
  return next;
}

/** Every key of one layer, as pending edits on another layer. */
export function copyLayerEdits(edits, fromLayer, toLayer, fromLayers) {
  const next = new Map(edits instanceof Map ? edits : Object.entries(edits || {}));
  const row = fromLayers?.[fromLayer];
  if (!Array.isArray(row)) return next;
  row.forEach((code, index) => {
    if (code != null) next.set(keyOf(toLayer, index), code);
  });
  return next;
}

/** Remove every pending edit on one layer. */
export function clearLayerEdits(edits, layer) {
  const next = new Map(edits instanceof Map ? edits : Object.entries(edits || {}));
  for (const key of [...next.keys()]) if (Number(key.split(":")[0]) === layer) next.delete(key);
  return next;
}

/** Rows in a starter layer: [{ find, code }] where `find` is a matcher name. */
export const STARTER_LAYERS = [
  {
    id: "media",
    name: "Media keys",
    detail: "Volume, play and navigation, so the top row stays free for typing",
    codes: {
      volUp: "KC_VOLU",
      volDown: "KC_VOLD",
      mute: "KC_MUTE",
      playPause: "KC_MPLY",
      nextTrack: "KC_MNXT",
      prevTrack: "KC_MPRV",
      stop: "KC_MSTP",
      browserBack: "KC_WBAK",
      browserForward: "KC_WFWD",
      home: "KC_HOME",
      end: "KC_END",
      pageUp: "KC_PGUP",
      pageDown: "KC_PGDN",
    },
  },
  {
    id: "function",
    name: "Function row",
    detail: "F1 to F12 on the number row, for apps that still want them",
    codes: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`f${i + 1}`, `KC_F${i + 1}`])),
  },
  {
    id: "arrows",
    name: "Arrow keys",
    detail: "Arrows under the right hand, Vim style included",
    codes: {
      left: "KC_LEFT",
      down: "KC_DOWN",
      up: "KC_UP",
      right: "KC_RGHT",
      vimLeft: "KC_H",
      vimDown: "KC_J",
      vimUp: "KC_K",
      vimRight: "KC_L",
    },
  },
];

/**
 * Turn a starter layer into pending edits. `slots` maps each starter role to a layout
 * index. Roles without a slot, or names the board cannot resolve, are skipped.
 */
export function starterLayerEdits(starter, layer, slots, resolve) {
  const edits = new Map();
  if (!starter?.codes || !Number.isInteger(layer)) return edits;
  for (const [role, layoutName] of Object.entries(starter.codes)) {
    const index = slots?.[role];
    if (!Number.isInteger(index)) continue;
    const code = resolve?.(layoutName);
    if (code == null) continue;
    edits.set(keyOf(layer, index), code);
  }
  return edits;
}

/** Where each starter role lands by default, by the key code the layout already uses. */
export function defaultStarterSlots(keys) {
  const byCode = new Map();
  (keys || []).forEach((k, i) => {
    if (k?.code && !byCode.has(k.code)) byCode.set(k.code, i);
  });
  const pick = (...codes) => {
    for (const c of codes) if (byCode.has(c)) return byCode.get(c);
    return undefined;
  };
  return {
    volUp: pick("VolumeUp"),
    volDown: pick("VolumeDown"),
    mute: pick("VolumeMute"),
    playPause: pick("MediaPlayPause"),
    nextTrack: pick("MediaTrackNext"),
    prevTrack: pick("MediaTrackPrevious"),
    browserBack: pick("BrowserBack"),
    browserForward: pick("BrowserForward"),
    home: pick("Home"),
    end: pick("End"),
    pageUp: pick("PageUp"),
    pageDown: pick("PageDown"),
    left: pick("ArrowLeft"),
    down: pick("ArrowDown"),
    up: pick("ArrowUp"),
    right: pick("ArrowRight"),
    vimLeft: pick("KeyH"),
    vimDown: pick("KeyJ"),
    vimUp: pick("KeyK"),
    vimRight: pick("KeyL"),
    ...Object.fromEntries(
      Array.from({ length: 12 }, (_, i) => [`f${i + 1}`, pick(`F${i + 1}`)]).filter(
        ([, v]) => v !== undefined,
      ),
    ),
  };
}
