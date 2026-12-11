// Lighting tab: the profile gallery, the colour and speed controls, and every option from
// the board's own VIA menus.

import {
  evaluateViaCondition,
  viaNumberToBytes,
  viaValueToNumber,
} from "@openmouse/keyboard-protocol/via";
import { store } from "../../devices.js";
import {
  boardProfileKey,
  keymapChanges,
  keymapForBoard,
  keymapSnapshot,
  profileBlockReason,
  profileContents,
  readBoardProfiles,
  writeBoardProfiles,
} from "../board-profiles.js";
import {
  FX,
  GROUPS,
  PRESETS,
  hsv,
  matchEffect,
  presetWords,
  rgbToHsv,
  toHex,
} from "../../effects.js";
import { rankByMeaning } from "../../search.js";
import { KeyboardView } from "../../render.js";
import { $, $$, esc, icons, toast } from "../dom.js";
import { layoutFor } from "../layout-choice.js";
import { markDirty, views } from "../loop.js";
import { dropPending, setPending } from "../pending.js";
import { lightingLines, perKeyPreviewLines, profileKeymapLines } from "../preview-lines.js";
import {
  PROFILE_FIELDS,
  currentProfile,
  profiles,
  profilesById,
  saveProfiles,
  state,
} from "../state.js";

function lightingSnapshot() {
  if (!state.lightSnap)
    state.lightSnap = {
      id: state.profileId,
      data: JSON.stringify(profiles.map((p) => PROFILE_FIELDS.map((f) => p[f]))),
    };
}

function restoreLighting() {
  const s = state.lightSnap;
  if (!s) return;
  state.profileId = s.id;
  const d = JSON.parse(s.data);
  profiles.forEach((p, i) => PROFILE_FIELDS.forEach((f, j) => (p[f] = d[i][j])));
  saveProfiles();
  store.set("profile", state.profileId);
  state.lightSnap = null;
}

function hardwareEffectFor(kb, p) {
  const L = kb.lighting;
  if (!L?.effects) return null;
  if (p.fw) {
    const f = L.effects.find((e) => e.name === p.fw);
    if (f) return f;
  }
  return matchEffect(p, L.effects);
}

function queueLighting() {
  const kb = state.cur,
    p = currentProfile();
  state.off = false;
  setPending(
    "light",
    `Lighting: ${p.name}`,
    async () => {
      await kb.lighting.apply({ ...p }, hardwareEffectFor(kb, p));
    },
    restoreLighting,
  );
}

const PROFILES_PER_PAGE = 24;

// The group filter, then the search ranked by meaning ("calm sea", "spooky", "hacker").
function profileList() {
  const inGroup = profiles.filter((p) => state.lg === "all" || p.group === state.lg);
  return rankByMeaning(inGroup, state.lq, presetWords, (p) => p.name);
}

let miniObs = null;

export function tabLighting(el, kb) {
  const lighting = kb.lighting;
  if (!lighting) {
    const why = kb.notes[0] || "Its driver doesn’t change lighting yet.";
    el.innerHTML = `<div class="empty"><b>No lighting control for this keyboard</b>${esc(why)}</div>`;
    return;
  }
  const groupButtons = GROUPS.map(
    ([id, label]) =>
      `<button data-lg="${id}" class="${state.lg === id ? "on" : ""}">${label}</button>`,
  ).join("");
  const hasBoardMenus = lighting.kind === "via" && !lighting.guessed;

  el.innerHTML = `
    <div class="grid2">
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Profiles</h2>
            <p class="sub">
              ${profiles.length} profiles in ${GROUPS.length - 1} groups. Previews are simulated;
              your keyboard plays its closest built-in effect
            </p>
          </div>
        </div>
        <div class="lfilter">
          <div class="caps scroll" id="lGroups">${groupButtons}</div>
          <div class="search">
            ${icons.search}
            <input class="inp" id="lQ" placeholder="Search" value="${esc(state.lq)}">
          </div>
        </div>
        <div class="pgrid" id="pgrid"></div>
        <div class="more" id="pMore"></div>
      </div>
      <div class="panel tune" id="tune"></div>
    </div>
    ${hasBoardMenus ? `<div class="panel" id="board" style="margin-top:16px"></div>` : ""}
    <div class="panel" id="boardProfiles" style="margin-top:16px"></div>
    <div class="panel" id="perKey" style="margin-top:16px"></div>`;
  $$("[data-lg]", el).forEach(
    (b) =>
      (b.onclick = () => {
        state.lg = b.dataset.lg;
        $$("[data-lg]", el).forEach((x) => x.classList.toggle("on", x === b));
        fillProfiles(true);
      }),
  );
  $("#lQ").oninput = (e) => {
    state.lq = e.target.value;
    fillProfiles(true);
  };
  fillProfiles(false);
  renderTune();
  if ($("#board")) renderBoard();
  renderBoardProfiles();
  renderPerKey();
}

function profileCard(p) {
  // Only show the effect name when the profile name doesn't already say it.
  const effect = FX[p.fx].name;
  const saysEffect = p.name.toLowerCase().includes(effect.toLowerCase());
  return `
    <button class="pcard ${p.id === state.profileId ? "on" : ""}" data-pid="${p.id}">
      <canvas></canvas>
      <div><b>${esc(p.name)}</b>${saysEffect ? "" : `<span>${esc(effect)}</span>`}</div>
    </button>`;
}

function fillProfiles(reset) {
  const grid = $("#pgrid");
  if (!grid) return;
  const layout = layoutFor(state.cur),
    list = profileList();
  const pages = Math.max(1, Math.ceil(list.length / PROFILES_PER_PAGE));
  if (reset) state.lpage = 0;
  state.lpage = Math.min(Math.max(0, state.lpage || 0), pages - 1);
  const first = state.lpage * PROFILES_PER_PAGE,
    shown = list.slice(first, first + PROFILES_PER_PAGE);

  views.splice(1);
  if (miniObs) miniObs.disconnect();
  miniObs = new IntersectionObserver((ents) => {
    for (const e of ents) {
      const v = views.find((x) => x.el === e.target);
      if (!v) continue;
      v.hidden = !e.isIntersecting;
      if (e.isIntersecting) v.drawn = false; // sized and on screen now: draw its still frame
    }
    markDirty();
  });
  grid.innerHTML = shown.length
    ? shown.map(profileCard).join("")
    : `<div class="empty" style="grid-column:1/-1">
        <b>No profile matches</b>Try another word or group
      </div>`;
  $$(".pcard", grid).forEach((b) => {
    const profile = profilesById.get(b.dataset.pid),
      view = new KeyboardView($("canvas", b), { mini: true });
    view.setLayout(layout);
    const v = {
      view,
      el: b,
      kind: "lit",
      mini: true,
      live: profile.id === state.profileId,
      profile: () => profile,
      simKey: () => "mini:" + profile.id,
    };
    views.push(v);
    miniObs.observe(b);
    // Cards hold a still frame and play while hovered, or while they're the chosen profile.
    b.onmouseenter = () => (v.live = true);
    b.onmouseleave = () => (v.live = profile.id === state.profileId);
    b.onclick = () => {
      lightingSnapshot();
      state.profileId = profile.id;
      store.set("profile", profile.id);
      $$(".pcard", grid).forEach((x) => x.classList.toggle("on", x === b));
      for (const other of views) if (other.mini) other.live = other === v;
      renderTune();
      queueLighting();
      markDirty();
    };
  });

  const more = $("#pMore");
  if (pages > 1) {
    more.innerHTML = `
      <button class="btn sm" id="pPrev" ${state.lpage === 0 ? "disabled" : ""}>Previous</button>
      <span class="sub">Page ${state.lpage + 1} of ${pages} · ${list.length} profiles</span>
      <button class="btn sm" id="pNext" ${state.lpage === pages - 1 ? "disabled" : ""}>Next</button>`;
    const turn = (by) => {
      state.lpage += by;
      fillProfiles(false);
      $("#pgrid")?.scrollIntoView({ block: "nearest" });
    };
    $("#pPrev").onclick = () => turn(-1);
    $("#pNext").onclick = () => turn(1);
  } else {
    more.innerHTML = list.length > 1 ? `<span class="sub">${list.length} profiles</span>` : "";
  }
  markDirty();
}

function setFill(r) {
  r.style.setProperty("--v", ((r.value - r.min) / (r.max - r.min)) * 100 + "%");
}

// Quick picks under the colour heading: [hue, saturation]. The last one is white.
const SWATCHES = [
  [0, 85],
  [24, 90],
  [45, 90],
  [140, 70],
  [175, 80],
  [205, 85],
  [230, 75],
  [265, 70],
  [320, 80],
  [0, 0],
];

function slider(label, field, value, { max = 100, unit = "%", cls = "" } = {}) {
  return `
    <div class="slider-head"><span>${label}</span><output>${Math.round(value)}${unit}</output></div>
    <input type="range" class="${cls}" min="0" max="${max}" value="${value}" data-f="${field}">`;
}

function effectPicker(p, effects) {
  const closest = matchEffect(p, effects)?.name || "–";
  const options = effects
    .map((e) => `<option ${p.fw === e.name ? "selected" : ""}>${esc(e.name)}</option>`)
    .join("");
  return `
    <label class="field">
      <span>Keyboard effect</span>
      <select class="inp" id="tFx">
        <option value="">Closest match: ${esc(closest)}</option>
        ${options}
      </select>
    </label>`;
}

function colourPicker(p) {
  const swatches = SWATCHES.map(([h, s]) => {
    const title = s ? `Hue ${h}` : "White";
    const bg = toHex(hsv(h, s / 100, 0.95));
    return `<button data-h="${h}" data-s="${s}" title="${title}" style="background:${bg}"></button>`;
  }).join("");
  return `
    <div class="field">
      <span>Colour</span>
      <div class="swatches">
        ${swatches}
        <input type="color" id="tColor" value="${toHex(hsv(p.h, p.s / 100, 1))}" aria-label="Pick a colour">
      </div>
      ${slider("Hue", "h", p.h, { max: 359, unit: "°", cls: "hue" })}
      ${slider("Saturation", "s", p.s)}
    </div>`;
}

function renderTune() {
  const el = $("#tune");
  if (!el) return;
  const kb = state.cur,
    lighting = kb.lighting,
    p = currentProfile(),
    fw = hardwareEffectFor(kb, p);
  const has = lighting.has;
  const onKeyboard = fw ? `, ${esc(fw.name)} on the keyboard` : "";

  el.innerHTML = `
    <h2>${esc(p.name)}</h2>
    <p class="sub">${esc(FX[p.fx].name)} in the preview${onKeyboard}</p>
    ${has.effect && lighting.effects ? effectPicker(p, lighting.effects) : ""}
    ${has.color ? colourPicker(p) : ""}
    ${has.brightness ? slider("Brightness", "br", p.br) : ""}
    ${has.speed ? slider("Speed", "speed", p.speed) : ""}
    ${lighting.note ? `<p class="sub">${esc(lighting.note)}</p>` : ""}
    <div class="btns">
      <button class="btn sm" id="tOff">${icons.power}Lights off</button>
      ${lighting.handBack ? `<button class="btn sm" id="tBack">Hand back</button>` : ""}
      <button class="btn ghost sm" id="tReset">${icons.reset}Reset profile</button>
    </div>`;
  $$("input[type=range]", el).forEach((r) => {
    setFill(r);
    r.oninput = () => {
      lightingSnapshot();
      const f = r.dataset.f;
      p[f] = +r.value;
      saveProfiles();
      setFill(r);
      r.previousElementSibling.querySelector("output").textContent =
        r.value + (f === "h" ? "°" : "%");
      if (f === "h" || f === "s") $("#tColor").value = toHex(hsv(p.h, p.s / 100, 1));
      queueLighting();
      markDirty();
    };
  });
  const fx = $("#tFx");
  if (fx)
    fx.onchange = () => {
      lightingSnapshot();
      p.fw = fx.value || null;
      saveProfiles();
      queueLighting();
      renderTune();
    };
  $$(".swatches [data-h]", el).forEach(
    (b) =>
      (b.onclick = () => {
        lightingSnapshot();
        p.h = +b.dataset.h;
        p.s = +b.dataset.s;
        saveProfiles();
        queueLighting();
        renderTune();
        markDirty();
      }),
  );
  const c = $("#tColor");
  if (c)
    c.oninput = () => {
      lightingSnapshot();
      const v = c.value;
      const [h, s] = rgbToHsv(
        parseInt(v.slice(1, 3), 16) / 255,
        parseInt(v.slice(3, 5), 16) / 255,
        parseInt(v.slice(5, 7), 16) / 255,
      );
      p.h = Math.round(h);
      p.s = Math.round(s * 100);
      saveProfiles();
      queueLighting();
      renderTune();
      markDirty();
    };
  $("#tOff").onclick = async () => {
    state.off = true;
    dropPending("light");
    markDirty();
    try {
      await lighting.off();
      toast("Lights off. Pick a profile and apply to turn them back on");
    } catch (e) {
      toast("Couldn’t turn the lights off. " + e.message, "bad");
    }
  };
  const hb = $("#tBack");
  if (hb)
    hb.onclick = async () => {
      try {
        await lighting.handBack();
        toast("The keyboard is showing its own saved lighting again");
      } catch (e) {
        toast(e.message, "bad");
      }
    };
  $("#tReset").onclick = () => {
    lightingSnapshot();
    const d = PRESETS.find((x) => x.id === p.id);
    Object.assign(p, { h: d.h, s: d.s, br: d.br, speed: d.speed, fw: null });
    saveProfiles();
    queueLighting();
    renderTune();
    markDirty();
  };
}

// One VIA menu item as a form control. `k` identifies the item, `v` is its current value.
function boardControl(c, k, v, raw) {
  switch (c.type) {
    case "range":
      return `
        <span style="display:flex;align-items:center;gap:12px;min-width:220px">
          <input type="range" min="${c.min}" max="${c.max}" value="${v ?? c.min}" data-k="${k}" style="margin:0">
          <output class="mono num" style="min-width:32px">${v ?? "–"}</output>
        </span>`;
    case "toggle":
      return `
        <label class="switch">
          <input type="checkbox" data-k="${k}" ${v === c.on ? "checked" : ""}><i></i>
        </label>`;
    case "dropdown": {
      const options = c.options
        .map((o) => {
          const selected = o.value === v ? "selected" : "";
          return `<option value="${o.value}" ${selected}>${esc(o.label)}</option>`;
        })
        .join("");
      return `<select class="inp" data-k="${k}" style="width:220px">${options}</select>`;
    }
    case "color": {
      const [hue, sat] = raw || [0, 0];
      const hex = toHex(hsv((hue / 255) * 360, sat / 255, 1));
      return `<input type="color" data-k="${k}" value="${hex}">`;
    }
    case "button":
      return `<button class="btn sm" data-k="${k}">Run</button>`;
    default:
      return "";
  }
}

async function renderBoard() {
  const el = $("#board"),
    kb = state.cur,
    lighting = kb.lighting;
  if (!el) return;
  if (!state.viaValues) {
    el.innerHTML = `<h2>Board settings</h2><p class="sub">Reading the values from the keyboard</p>`;
    try {
      state.viaValues = await lighting.read();
    } catch {
      state.viaValues = {};
    }
    if (!$("#board")) return;
  }
  const V = state.viaValues,
    num = (it) => (V[it.ids.join(":")] ? viaValueToNumber(V[it.ids.join(":")]) : undefined);
  const lookup = (token) => {
    const it = lighting.items.find(
      (x) =>
        x.token === token || `{${x.token}}` === token || x.token === token.replace(/[{}]/g, ""),
    );
    return it ? num(it) : undefined;
  };
  const shown = (it) => !it.showIf || evaluateViaCondition(it.showIf, lookup);
  let html = `<h2>Board settings</h2>
    <p class="sub">Every lighting and board option this keyboard’s VIA definition lists</p>`;
  for (const m of lighting.menus)
    for (const s of m.sections) {
      const items = s.items.filter(shown);
      if (!items.length) continue;
      html += `<div class="rows" style="margin-top:8px">`;
      if (s.label) {
        html += `
          <div class="row">
            <span style="color:var(--text-1);font-weight:500">${esc(s.label)}</span><span></span>
          </div>`;
      }
      for (const it of items) {
        const k = it.ids.join(":");
        const control = boardControl(it.control, k, num(it), V[k]);
        html += `<div class="row"><span>${esc(it.label)}</span><span>${control}</span></div>`;
      }
      html += `</div>`;
    }
  el.innerHTML = html;
  const itemOf = (k) => lighting.items.find((x) => x.ids.join(":") === k);
  $$("[data-k]", el).forEach((inp) => {
    const it = itemOf(inp.dataset.k),
      c = it.control,
      k = inp.dataset.k;
    const queue = (bytes, label) => {
      const before = state.viaValues[k];
      state.viaValues[k] = bytes;
      setPending(
        "via:" + k,
        label,
        () => lighting.setItem(it, bytes),
        () => {
          state.viaValues[k] = before;
        },
      );
    };
    if (c.type === "range") {
      setFill(inp);
      inp.oninput = () => {
        setFill(inp);
        inp.nextElementSibling.textContent = inp.value;
        queue(viaNumberToBytes(+inp.value, it.bytes), it.label);
      };
      inp.onchange = () => renderBoard();
    } else if (c.type === "toggle")
      inp.onchange = () => {
        queue(viaNumberToBytes(inp.checked ? c.on : c.off, it.bytes), it.label);
        renderBoard();
      };
    else if (c.type === "dropdown")
      inp.onchange = () => {
        queue(viaNumberToBytes(+inp.value, it.bytes), it.label);
        renderBoard();
      };
    else if (c.type === "color")
      inp.oninput = () => {
        const v = inp.value;
        const [h, s] = rgbToHsv(
          parseInt(v.slice(1, 3), 16) / 255,
          parseInt(v.slice(3, 5), 16) / 255,
          parseInt(v.slice(5, 7), 16) / 255,
        );
        queue([Math.round((h / 360) * 255) & 255, Math.round(s * 255)], it.label);
      };
    else if (c.type === "button")
      inp.onclick = () => queue(viaNumberToBytes(c.value, it.bytes), it.label);
  });
}

export { boardProfileKey, readBoardProfiles, writeBoardProfiles } from "../board-profiles.js";

export function renderBoardProfiles() {
  const el = $("#boardProfiles");
  if (!el) return;
  const kb = state.cur;
  const list = readBoardProfiles(kb);
  // A keymap read for another board must not be saved with, or compared against, this one.
  const keymapEdit = keymapForBoard(state.keymapEdit, kb);
  const keepsKeymap = !!keymapEdit?.layers?.length;
  el.innerHTML = `
    <div class="panel-head">
      <div>
        <h2>Keyboard profiles</h2>
        <p class="sub">
          Save this board's lighting setup, and its keymap when that tab has read it, under a
          name. Apply it later with one click.
        </p>
      </div>
    </div>
    <div class="btns" style="margin:8px 0">
      <input class="inp" id="bpName" placeholder="Profile name" style="max-width:220px">
      <button class="btn sm" id="bpSave">Save current</button>
    </div>
    <p class="sub" style="margin:0 0 8px">
      ${
        keepsKeymap
          ? "This profile will include the keymap layers, with any changes you have queued."
          : "This profile will hold lighting only. Open the Keymap tab first to include keys."
      }
    </p>
    <div class="rows" id="bpList">
      ${list.length ? list.map((p, i) => `<div class="row"><span>${esc(p.name)}<br><span class="sub">${esc(profileContents(p))}</span></span><span class="btns"><button class="btn ghost sm" data-bp="${i}">Apply</button><button class="btn ghost sm" data-bpd="${i}">Delete</button></span></div>`).join("") : `<span class="sub">No saved setups yet</span>`}
    </div>`;
  const save = $("#bpSave");
  if (save)
    save.onclick = () => {
      const name = ($("#bpName").value || "").trim();
      if (!name) {
        toast("Name the profile first", "bad");
        return;
      }
      const p = currentProfile();
      const values = {};
      for (const f of PROFILE_FIELDS) values[f] = p[f];
      const keymap = keymapSnapshot(keymapEdit);
      const arr = readBoardProfiles(kb);
      arr.push({ name, profileId: p.id, values, ...(keymap ? { keymap } : {}) });
      writeBoardProfiles(kb, arr);
      toast(
        `Saved ${name}${keymap ? ` with ${keymap.layerCount} keymap layers` : " (lighting only)"}`,
      );
      renderBoardProfiles();
    };
  $$("#bpList [data-bp]").forEach((b) => {
    b.onclick = () => {
      const arr = readBoardProfiles(kb);
      const p = arr[+b.dataset.bp];
      if (!p) return;
      const blocked = profileBlockReason(kb, p);
      if (blocked) {
        toast(blocked, "bad");
        return;
      }
      // Only compare a keymap that belongs to this board. If the Keymap tab was never
      // opened, Apply reads the layers first instead of silently writing lighting only.
      const keymapEdit = keymapForBoard(state.keymapEdit, kb);
      const changes = p.keymap && keymapEdit ? keymapChanges(p, keymapEdit) : [];
      const layerKeys = (p.keymap?.layers || []).reduce((n, layer) => n + (layer?.length || 0), 0);
      const keyCount = p.keymap ? (keymapEdit ? changes.length : layerKeys) : 0;
      const prof = profilesById.get(p.profileId) || profiles[0];
      const before = { id: prof.id, name: prof.name };
      for (const f of PROFILE_FIELDS) before[f] = prof[f];
      lightingSnapshot();
      for (const f of PROFILE_FIELDS)
        if (p.values && p.values[f] !== undefined) prof[f] = p.values[f];
      state.profileId = prof.id;
      store.set("profile", state.profileId);
      saveProfiles();
      state.off = false;
      const preview = [
        ...lightingLines(before, prof, PROFILE_FIELDS),
        ...(p.keymap ? profileKeymapLines(changes, kb.keymap.describe) : []),
      ];
      if (p.keymap && !keymapEdit)
        preview.push(
          `Keymap: ${p.keymap.layerCount || layerKeys} layers from “${p.name}”. Apply reads them from the keyboard first.`,
        );
      setPending(
        "light",
        `Profile: ${p.name}${keyCount ? ` + ${keyCount} keys` : ""}`,
        async () => {
          let layers = keymapEdit?.layers || null;
          if (p.keymap && !layers) {
            try {
              layers = await kb.keymap.read();
            } catch {
              throw new Error("Couldn’t read the keymap, so nothing was written.");
            }
          }
          const now = currentProfile();
          await lighting.apply({ ...now }, hardwareEffectFor(kb, now));
          if (!p.keymap) return;
          const todo = keymapChanges(p, { layers, edits: new Map() });
          for (const c of todo) {
            const got = await kb.keymap.set(c.layer, c.key, c.code);
            if (layers?.[c.layer]) layers[c.layer][c.key] = got ?? c.code;
            if (keymapEdit?.layers?.[c.layer]) keymapEdit.layers[c.layer][c.key] = got ?? c.code;
          }
        },
        restoreLighting,
        preview,
      );
      renderTune();
      markDirty();
      toast(`Queued ${p.name}${keyCount ? ` with ${keyCount} keys` : ""} for apply`);
    };
  });
  $$("#bpList [data-bpd]").forEach((b) => {
    b.onclick = () => {
      const arr = readBoardProfiles(kb);
      const i = +b.dataset.bpd;
      if (!arr[i]) return;
      const name = arr[i].name;
      arr.splice(i, 1);
      writeBoardProfiles(kb, arr);
      toast("Removed " + name);
      renderBoardProfiles();
    };
  });
}

function perKeyStoreKey(kb) {
  return "perKeyColors." + (kb.key || kb.id);
}

export function renderPerKey() {
  const el = $("#perKey");
  if (!el) return;
  const kb = state.cur;
  const api = kb.lighting?.perKey;
  if (!api) {
    el.innerHTML = `
      <div class="panel-head">
        <div>
          <h2>Per-key lighting</h2>
          <p class="sub">Colour each key on its own, on boards whose firmware exposes per-key RGB.</p>
        </div>
      </div>
      <p class="sub" style="margin:0">
        This board's driver doesn't expose per-key RGB yet, so allkeebs has nothing to write.
        Logitech keyboards that report per-key lighting zones have it, and so does the demo board.
      </p>`;
    return;
  }
  const count = Math.max(0, typeof api.count === "function" ? api.count() : Number(api.count) || 0);
  const label = (i) => (typeof api.label === "function" ? api.label(i) : `Key ${i + 1}`);
  const stored = store.get(perKeyStoreKey(kb), {});
  const colors = stored && typeof stored === "object" ? { ...stored } : {};
  // The colours before this visit, so Discard and Preview can compare against them.
  const initialColors = { ...colors };
  const painted = () => Object.keys(colors).filter((i) => +i < count).length;
  el.innerHTML = `
    <div class="panel-head">
      <div>
        <h2>Per-key lighting</h2>
        <p class="sub">
          Click a zone, then pick a colour. Nothing is sent until you press Apply, and the
          pending bar shows the count first.
        </p>
      </div>
    </div>
    <div class="btns" style="margin:8px 0">
      <input type="color" id="pkColor" value="#ffffff" aria-label="Colour for the next zone">
      <button class="btn sm" id="pkApply">Apply to keyboard</button>
      <button class="btn ghost sm" id="pkClear">Clear all</button>
    </div>
    <div id="pkGrid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(28px,1fr));gap:4px;margin-top:8px"></div>
    <p class="sub" id="pkStatus" style="margin:8px 0 0">${painted()} of ${count} zones have a colour</p>`;
  const grid = $("#pkGrid");
  const status = () => {
    const n = $("#pkStatus");
    if (n) n.textContent = `${painted()} of ${count} zones have a colour`;
  };
  if (grid) {
    for (let i = 0; i < count; i++) {
      const btn = document.createElement("button");
      btn.style.width = "28px";
      btn.style.height = "28px";
      btn.style.background = colors[i] || "#333";
      btn.title = label(i);
      btn.setAttribute("aria-label", label(i));
      btn.onclick = () => {
        const c = $("#pkColor").value;
        colors[i] = c;
        btn.style.background = c;
        store.set(perKeyStoreKey(kb), colors);
        status();
      };
      grid.appendChild(btn);
    }
  }
  const clear = $("#pkClear");
  if (clear)
    clear.onclick = () => {
      for (const k of Object.keys(colors)) delete colors[k];
      store.set(perKeyStoreKey(kb), colors);
      renderPerKey();
    };
  const apply = $("#pkApply");
  if (apply)
    apply.onclick = () => {
      if (typeof kb.lighting.setPerKey !== "function") {
        toast("Per-key RGB isn't available for this board", "bad");
        return;
      }
      const before = { ...initialColors };
      const n = painted();
      if (!n) {
        toast("Pick a colour for at least one zone first", "bad");
        return;
      }
      const previewColors = Object.fromEntries(Object.entries(colors).filter(([i]) => +i < count));
      const previewBefore = Object.fromEntries(Object.entries(before).filter(([i]) => +i < count));
      setPending(
        "perkey",
        `Per-key lighting (${n} zones)`,
        async () => {
          await kb.lighting.setPerKey({ ...colors });
          store.set(perKeyStoreKey(kb), { ...colors });
        },
        () => store.set(perKeyStoreKey(kb), before),
        perKeyPreviewLines(previewColors, label, previewBefore),
      );
      toast("Queued per-key colours for apply");
    };
}
