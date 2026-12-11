// Keymap tab: click a key on the drawing, pick what it should do.

import { loadKeymapLabels } from "../connect.js";
import { $, $$, esc, icons, toast } from "../dom.js";
import { markDirty } from "../loop.js";
import { hero } from "./device.js";
import { dropPending, setPending } from "../pending.js";
import {
  keymapBatch,
  mergedLayer,
  pasteLayerEdits,
  searchKeycodes,
  starterLayer,
  undoBatch,
} from "../keymap-tools.js";
import { state } from "../state.js";
import { store } from "../../devices.js";

export function keymapState(i) {
  const keymapEdit = state.keymapEdit,
    kb = state.cur;
  if (!keymapEdit || !keymapEdit.layers) return null;
  const key = `${keymapEdit.layer}:${i}`,
    code = keymapEdit.edits.has(key)
      ? keymapEdit.edits.get(key)
      : keymapEdit.layers[keymapEdit.layer]?.[i];
  const d = code == null ? { label: "" } : kb.keymap.describe(code);
  return {
    label: code === 0 ? "" : d.label,
    sub: null,
    selected: keymapEdit.sel === i,
    changed: keymapEdit.edits.has(key),
  };
}

export async function tabKeymap(el, kb) {
  if (!state.keymapEdit || state.keymapEdit.adapter !== kb)
    state.keymapEdit = {
      adapter: kb,
      layers: null,
      layer: 0,
      sel: null,
      group: "letters",
      q: "",
      edits: new Map(),
      history: [],
      error: null,
    };
  const keymapEdit = state.keymapEdit;
  const layerButtons = Array.from({ length: kb.keymap.layers }, (_, l) => {
    const on = l === keymapEdit.layer ? "on" : "";
    return `<button data-layer="${l}" class="${on}">${l}</button>`;
  }).join("");

  el.innerHTML = `
    <div class="grid2">
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Layer</h2>
            <p class="sub">Click a key on the keyboard above, then pick what it should do</p>
          </div>
        </div>
        <div class="caps" id="kmLayers">${layerButtons}</div>
        <div class="btns" style="margin:12px 0 0">
          <button class="btn ghost sm" id="kmReset">Reset to keyboard</button>
          ${keymapEdit.history?.length ? `<button class="btn ghost sm" id="kmUndoWrite">Undo last write</button>` : ""}
          <button class="btn ghost sm" id="kmCopyLayer">Copy layer</button>
          <button class="btn ghost sm" id="kmPasteLayer">Paste layer</button>
          <button class="btn ghost sm" id="kmStarter">Starter: transparent layer</button>
        </div>
        <div style="margin:12px 0 0">
          <select class="inp" id="kmStarterPick" style="max-width:260px">
            <option value="">Starter layer…</option>
            <option value="base">Base (restore saved layer)</option>
            <option value="transparent">Transparent (KC_TRNS)</option>
            <option value="blank">Blank (KC_NO)</option>
            <option value="gaming">Gaming (disable Win keys)</option>
            <option value="media">Media (transparent base)</option>
            <option value="numpad">Numpad (transparent base)</option>
          </select>
        </div>
        <p class="sub" style="margin:12px 0 0">
          Layer 0 is what you type normally. The others switch on with Fn or a layer key.
        </p>
      </div>
      <div class="panel" id="kmKey"></div>
    </div>`;
  $$("[data-layer]", el).forEach(
    (b) =>
      (b.onclick = () => {
        keymapEdit.layer = +b.dataset.layer;
        $$("[data-layer]", el).forEach((x) => x.classList.toggle("on", x === b));
        renderKeymapPanel();
        markDirty();
      }),
  );
  const resetBtn = $("#kmReset");
  if (resetBtn)
    resetBtn.onclick = async () => {
      keymapEdit.edits.clear();
      dropPending("km");
      keymapEdit.layers = null;
      keymapEdit.history = [];
      // Drop the cached layers too, or Reset would show the keymap from before the last write.
      delete kb.keymapCache;
      await tabKeymap($("#tab"), kb);
      toast("Keymap reset to what’s on the keyboard");
    };
  const undoWrite = $("#kmUndoWrite");
  if (undoWrite)
    undoWrite.onclick = () => {
      const batch = (keymapEdit.history || []).pop();
      if (!batch?.length) return;
      for (const [key, code] of undoBatch(batch)) keymapEdit.edits.set(key, code);
      queueKeymap();
      renderKeymapPanel();
      markDirty();
      toast("Queued undo of the last write");
    };
  // Copy/paste the whole current layer's pending+saved keycodes.
  const copyBtn = $("#kmCopyLayer");
  if (copyBtn)
    copyBtn.onclick = () => {
      if (!keymapEdit.layers) return;
      const merged = mergedLayer(keymapEdit.layers, keymapEdit.edits, keymapEdit.layer);
      store.set("km.clipboard", { layer: merged });
      toast("Copied layer " + keymapEdit.layer);
    };
  const pasteBtn = $("#kmPasteLayer");
  if (pasteBtn)
    pasteBtn.onclick = () => {
      const clip = store.get("km.clipboard", null);
      if (!clip?.layer) {
        toast("Nothing copied yet", "bad");
        return;
      }
      if (!keymapEdit.layers) return;
      const target = keymapEdit.layers[keymapEdit.layer];
      for (const [key, code] of pasteLayerEdits(keymapEdit.layer, clip.layer, target))
        keymapEdit.edits.set(key, code);
      queueKeymap();
      renderKeymapPanel();
      markDirty();
      toast("Pasted into layer " + keymapEdit.layer);
    };
  const starterBtn = $("#kmStarter");
  if (starterBtn)
    starterBtn.onclick = () => {
      if (!keymapEdit.layers) return;
      const layer = keymapEdit.layer;
      for (const [i, code] of starterLayer("transparent", hero.layout?.keys))
        keymapEdit.edits.set(`${layer}:${i}`, code);
      queueKeymap();
      renderKeymapPanel();
      markDirty();
      toast("Layer " + layer + " set to transparent");
    };
  const starterPick = $("#kmStarterPick");
  if (starterPick)
    starterPick.onchange = () => {
      const kind = starterPick.value;
      if (!kind || !keymapEdit.layers) return;
      const layer = keymapEdit.layer;
      if (kind === "base") {
        for (const k of [...keymapEdit.edits.keys()]) {
          const [l] = k.split(":").map(Number);
          if (l === layer) keymapEdit.edits.delete(k);
        }
      } else {
        for (const [i, code] of starterLayer(kind, hero.layout?.keys)) {
          const base = keymapEdit.layers[layer][i];
          if (code === base) keymapEdit.edits.delete(`${layer}:${i}`);
          else keymapEdit.edits.set(`${layer}:${i}`, code);
        }
      }
      queueKeymap();
      renderKeymapPanel();
      markDirty();
      toast("Starter applied: " + kind);
      starterPick.value = "";
    };
  renderKeymapPanel();
  if (!keymapEdit.layers) {
    try {
      const layers = kb.keymapCache && !kb.demo ? kb.keymapCache : await kb.keymap.read();
      if (!layers?.length) throw new Error("The keyboard returned an empty keymap");
      keymapEdit.layers = layers;
    } catch (e) {
      toast("Couldn’t read the keymap. " + e.message, "bad");
      keymapEdit.error = e?.message || "Unknown error";
    }
    renderKeymapPanel();
    markDirty();
  }
}

export function renderKeymapPanel() {
  const el = $("#kmKey");
  if (!el) return;
  const keymapEdit = state.keymapEdit,
    kb = state.cur,
    layout = hero.layout;
  if (keymapEdit.error) {
    el.innerHTML = `<h2>Key</h2><p class="sub">Couldn’t read the keymap: ${esc(keymapEdit.error)}</p><button class="btn sm" id="kmRetry">Retry</button>`;
    $("#kmRetry").onclick = () => {
      keymapEdit.error = null;
      tabKeymap($("#tab"), kb);
    };
    return;
  }
  if (!keymapEdit.layers) {
    el.innerHTML = `<h2>Key</h2><p class="sub">Reading the keymap from the keyboard</p>`;
    return;
  }
  if (keymapEdit.sel == null || !layout.keys[keymapEdit.sel]) {
    el.innerHTML = `<h2>Key</h2>
      <p class="sub">No key selected</p>
      <div class="empty">Click any key on the keyboard above</div>`;
    return;
  }
  const k = layout.keys[keymapEdit.sel],
    key = `${keymapEdit.layer}:${keymapEdit.sel}`,
    cur = keymapEdit.edits.has(key)
      ? keymapEdit.edits.get(key)
      : keymapEdit.layers[keymapEdit.layer]?.[keymapEdit.sel],
    d = kb.keymap.describe(cur);
  const groups = kb.keymap.picker.filter((g) => g.keycodes.length);
  if (!groups.some((g) => g.id === keymapEdit.group)) keymapEdit.group = groups[0]?.id;
  const q = keymapEdit.q.trim().toLowerCase();
  const list = q
    ? searchKeycodes(groups, keymapEdit.q, kb.keymap.describe)
    : groups.find((g) => g.id === keymapEdit.group)?.keycodes || [];
  const NAMES = {
    letters: "Letters",
    numbers: "Numbers",
    symbols: "Symbols",
    function: "Function",
    navigation: "Navigation",
    keypad: "Keypad",
    modifiers: "Modifiers",
    media: "Media",
    special: "Special",
    layers: "Layers",
    macros: "Macros",
    lighting: "Lighting",
    custom: "Board",
  };
  // Show the matrix position next to the title when we know it; it helps when a key misbehaves.
  const position =
    k.mrow != null
      ? `<span class="mono" style="color:var(--text-3)">${k.mrow},${k.mcol}</span>`
      : "";
  const undo = keymapEdit.edits.has(key)
    ? `<button class="btn ghost sm" id="kmUndo">${icons.reset}Undo</button>`
    : "";
  const groupTabs = groups
    .map((g) => {
      const on = g.id === keymapEdit.group ? "on" : "";
      return `<button data-g="${g.id}" class="${on}">${NAMES[g.id] || g.id}</button>`;
    })
    .join("");
  const keys = list
    .map((c) => {
      const x = kb.keymap.describe(c);
      const on = c === cur ? "cur" : "";
      return `<button data-code="${c}" title="${esc(x.title)}" class="${on}">${esc(x.label)}</button>`;
    })
    .join("");

  el.innerHTML = `
    <div class="panel-head">
      <div>
        <h2>Key ${position}</h2>
        <p class="sub">
          Layer ${keymapEdit.layer} · now
          <span class="kbd" title="${esc(d.title)}">${esc(d.label || "none")}</span>
        </p>
      </div>
      ${undo}
      <button class="btn ghost sm" id="kmCopyKey">Copy key</button>
      <button class="btn ghost sm" id="kmPasteKey">Paste key</button>
    </div>
    <div class="search" style="margin:0 0 12px;max-width:none">
      ${icons.search}
      <input class="inp" id="kmQ" placeholder="Search" value="${esc(keymapEdit.q)}">
    </div>
    ${q ? "" : `<div class="picker-tabs">${groupTabs}</div>`}
    <div class="kgrid">${keys || `<span class="sub">Nothing matches</span>`}</div>`;
  const qi = $("#kmQ");
  qi.oninput = () => {
    keymapEdit.q = qi.value;
    const pos = qi.selectionStart;
    renderKeymapPanel();
    const n = $("#kmQ");
    n.focus();
    n.setSelectionRange(pos, pos);
  };
  $$("[data-g]", el).forEach(
    (b) =>
      (b.onclick = () => {
        keymapEdit.group = b.dataset.g;
        renderKeymapPanel();
      }),
  );
  const u = $("#kmUndo");
  if (u)
    u.onclick = () => {
      keymapEdit.edits.delete(key);
      queueKeymap();
      renderKeymapPanel();
      markDirty();
    };
  const ck = $("#kmCopyKey");
  if (ck)
    ck.onclick = () => {
      store.set("km.key.clipboard", cur);
      toast("Copied key");
    };
  const pk = $("#kmPasteKey");
  if (pk)
    pk.onclick = () => {
      const code = store.get("km.key.clipboard", null);
      if (code == null) {
        toast("Nothing copied yet", "bad");
        return;
      }
      const base = keymapEdit.layers[keymapEdit.layer]?.[keymapEdit.sel];
      if (code === base) keymapEdit.edits.delete(key);
      else keymapEdit.edits.set(key, code);
      queueKeymap();
      renderKeymapPanel();
      markDirty();
      toast("Pasted key");
    };
  $$("[data-code]", el).forEach(
    (b) =>
      (b.onclick = () => {
        const code = +b.dataset.code;
        if (code === keymapEdit.layers[keymapEdit.layer]?.[keymapEdit.sel])
          keymapEdit.edits.delete(key);
        else keymapEdit.edits.set(key, code);
        queueKeymap();
        renderKeymapPanel();
        markDirty();
      }),
  );
}

function queueKeymap() {
  const keymapEdit = state.keymapEdit,
    kb = state.cur;
  if (!keymapEdit.edits.size) {
    dropPending("km");
    return;
  }
  setPending(
    "km",
    `${keymapEdit.edits.size} ${keymapEdit.edits.size === 1 ? "key" : "keys"}`,
    async () => {
      const batch = keymapBatch(keymapEdit.edits, keymapEdit.layers);
      for (const [key, code] of [...keymapEdit.edits]) {
        const [l, i] = key.split(":").map(Number);
        const got = await kb.keymap.set(l, i, code);
        keymapEdit.layers[l][i] = got ?? code;
        keymapEdit.edits.delete(key);
      }
      keymapEdit.history = [...(keymapEdit.history || []), batch].slice(-20);
      if (keymapEdit.layers[0]) loadKeymapLabels(kb);
    },
    () => {
      keymapEdit.edits.clear();
    },
  );
}
