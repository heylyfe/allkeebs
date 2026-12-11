// Changes wait in a bar at the bottom until you press Apply (the same idea as OpenMouse's
// pending-changes bar), so nothing is written to a keyboard by accident.
// Before applying, the bar shows exactly what will be written (before -> after), and a
// bulk or multi-layer apply asks for a clear confirmation.

import { $, esc, log, toast } from "./dom.js";
import { refreshCurrentTab } from "./pages/device.js";
import { state } from "./state.js";

/** How many individual changes a pending item carries (1 for a whole-tab change). */
export function pendingChangeCount(p) {
  return Math.max(1, p?.count || 1);
}

/** True when an apply is bulk: many items, many key edits, or changes on several layers. */
export function isBulkPending(items) {
  if (!items?.length) return false;
  const total = items.reduce((n, p) => n + pendingChangeCount(p), 0);
  if (total > 8) return true;
  const layers = new Set();
  for (const p of items) for (const l of p.layers || []) layers.add(l);
  if (layers.size > 1 && total > 1) return true;
  return items.length > 2;
}

/** The before/after lines for the bar. Each item can supply `preview` lines or one change. */
export function pendingPreviewLines(items) {
  const lines = [];
  for (const p of items || []) {
    if (Array.isArray(p.preview) && p.preview.length) lines.push(...p.preview);
    else if (p.change) lines.push(`${p.label}: ${p.change.before} → ${p.change.after}`);
    else lines.push(p.label);
  }
  return lines;
}

/**
 * Add a pending change. `opts` is optional: { count, layers, preview, change }.
 * `change` is { before, after } for a single before/after line. `preview` is ready lines.
 */
export function setPending(id, label, run, revert, opts = {}) {
  const i = state.pending.findIndex((p) => p.id === id);
  const item = {
    id,
    label,
    run,
    revert,
    dev: state.cur,
    count: opts.count,
    layers: opts.layers,
    preview: opts.preview,
    change: opts.change,
  };
  if (i >= 0) state.pending[i] = { ...item, revert: state.pending[i].revert || revert };
  else state.pending.push(item);
  renderPending();
}

export function dropPending(id) {
  state.pending = state.pending.filter((p) => p.id !== id);
  renderPending();
}

let confirming = false;

export function renderPending() {
  const el = $("#pending");
  if (!el) return;
  if (!state.pending.length) {
    el.hidden = true;
    confirming = false;
    return;
  }
  const n = state.pending.length,
    dev = state.pending[0].dev;
  el.hidden = false;
  const what = state.pending.map((p) => p.label).join(", ");
  const where = dev?.name || "the keyboard";
  const bulk = isBulkPending(state.pending);
  const lines = pendingPreviewLines(state.pending);
  const detail = lines.map((l) => `<div class="sub">${esc(l)}</div>`).join("");
  el.innerHTML = `
    <div class="what">
      <b>${n} ${n === 1 ? "change" : "changes"}</b> not on ${esc(where)} yet · ${esc(what)}
      ${detail}
    </div>
    <div class="btns">
      <button class="btn ghost sm" id="pDiscard">Discard</button>
      ${
        confirming
          ? `<span class="sub">Write ${n} ${n === 1 ? "change" : "changes"} to ${esc(where)}?</span>
             <button class="btn ghost sm" id="pCancelApply">Back</button>
             <button class="btn primary sm" id="pConfirmApply">Yes, write them</button>`
          : `<button class="btn primary sm" id="pApply">${bulk ? "Review changes" : "Apply"}</button>`
      }
    </div>`;
  $("#pDiscard").onclick = discardPending;
  const apply = $("#pApply");
  if (apply)
    apply.onclick = () => {
      if (isBulkPending(state.pending)) {
        confirming = true;
        renderPending();
      } else {
        void applyPending();
      }
    };
  const back = $("#pCancelApply");
  if (back)
    back.onclick = () => {
      confirming = false;
      renderPending();
    };
  const yes = $("#pConfirmApply");
  if (yes) yes.onclick = () => void applyPending();
}

function discardPending() {
  for (const p of [...state.pending].reverse())
    try {
      p.revert?.();
    } catch {
      /* ignore */
    }
  state.pending = [];
  confirming = false;
  renderPending();
  refreshCurrentTab();
}

async function applyPending() {
  const items = [...state.pending],
    btn = $("#pConfirmApply") || $("#pApply");
  confirming = false;
  if (btn) {
    btn.disabled = true;
    btn.textContent = "Applying";
  }
  let ok = 0;
  for (const p of items) {
    try {
      await p.run();
      ok++;
      dropPending(p.id);
      log(`Applied ${p.label}`);
    } catch (e) {
      log(`Failed ${p.label}: ${e.message}`);
      toast(`${p.label} didn’t apply. ${e.message}`, "bad");
      break;
    }
  }
  if (state.lightSnap && !state.pending.some((p) => p.id === "light")) state.lightSnap = null;
  renderPending();
  if (ok === items.length)
    toast(
      items[0].dev?.demo
        ? "Applied to the demo board. Nothing left this browser"
        : `Saved to ${items[0].dev?.name || "the keyboard"}`,
    );
  refreshCurrentTab();
}
