// Home page: connected keyboards and the "add a keyboard" card.

import { hidSupport, hex4, pickDatabaseBoard } from "../../devices.js";
import { exactLayout, assignCodes } from "../../layouts.js";
import * as via from "@openmouse/keyboard-protocol/via";
import {
  definitionFileName,
  definitionIssueUrl,
  definitionUsbId,
  describeDefinition,
  listDefinitions,
  parseDefinition,
  removeDefinition,
  saveDefinition,
  savedDefinitionText,
  shareDefinitionText,
} from "../../definitions.js";
import { sizeClass } from "../../layouts.js";
import { KeyboardView } from "../../render.js";
import { connect, demo, loadKeymapLabels, openDevice, removeDevice } from "../connect.js";
import { $, $$, SOURCE_URL, esc, icons, onDesktop, toast } from "../dom.js";
import { layoutFor } from "../layout-choice.js";
import { views } from "../loop.js";
import { render } from "../shell.js";
import { currentProfile, state } from "../state.js";

const NO_HID = {
  missing:
    "This browser can’t reach USB keyboards. Open allkeebs in Chrome or Edge on a computer to " +
    "connect one. The demo board works anywhere.",
  blocked:
    "This preview window blocks USB access. Download the allkeebs file and open it in Chrome or " +
    "Edge to connect a keyboard. The demo board works here.",
};

function addKeyboardCard() {
  const support = hidSupport();
  const notice =
    support === "ok"
      ? ""
      : `<div class="notice">${icons.alert}<span>${NO_HID[support] || NO_HID.blocked}</span></div>`;
  const first = !state.devices.length;
  const hasDemo = state.devices.some((d) => d.demo);
  const definitionTargets = state.devices.filter(
    (kb) => !kb.demo && typeof kb.attachDefinition === "function",
  );
  return `
    <div class="dev add ${first ? "big" : ""}">
      <h3>Add a keyboard</h3>
      <p>
        Plug it in with a cable, then ${onDesktop() ? "click Connect keyboard and tick it in the list" : "pick it from the list Chrome shows"}. allkeebs recognises it
        from a database of more than 4,500 keyboards. Lighting, keymap and macros work on VIA,
        Vial and QMK boards from any brand. Keychron Hall effect boards get keymaps, and Razer,
        Logitech, SteelSeries and Arbiter models get lighting.
        <button class="linkish" data-go="supported">See what’s supported</button>
      </p>
      ${notice}
      <div class="btns">
        <button class="btn ${first ? "primary" : ""} lg" id="addBtn">${icons.plug}Connect keyboard</button>
        ${hasDemo ? "" : `<button class="btn ghost lg" id="demoBtn">Try the demo board</button>`}
      </div>
      <p class="sub" style="margin:10px 0 0">
        Can’t find your keyboard in the list?
        <button class="linkish" id="addAnyBtn">Show every HID device</button>
      </p>
      <p class="sub" style="margin:8px 0 0">
        Setting up a Rainy75?
        <button class="linkish" data-go="supported">Open the Rainy75 setup guide</button>
      </p>
      <div style="margin-top:10px">
        <button class="btn ghost sm" id="addDefToggle">${icons.file}Add custom keyboard JSON</button>
      </div>
      <div id="addDefBox" hidden>
        <p class="sub" style="margin:12px 0">
          Load or paste the VIA/Vial definition JSON from your keyboard’s software. This adds its
          exact layout, and enables VIA controls when the keyboard supports them. It won’t make a
          proprietary keyboard protocol compatible.
        </p>
        <label class="field">
          <span>Use this keyboard if the JSON has no USB ID</span>
          <select
            class="inp"
            id="addDefTarget"
            ${definitionTargets.length ? "" : "disabled"}
          >
            <option value="">Select a connected keyboard…</option>
            ${definitionTargets
              .map(
                (kb) =>
                  `<option value="${esc(kb.id)}">${esc(kb.name)} · ${hex4(kb.vid)}:${hex4(kb.pid)}</option>`,
              )
              .join("")}
          </select>
        </label>
        <div class="btns">
          <label class="btn sm">
            ${icons.upload}Load .json
            <input type="file" accept=".json,application/json" id="addDefFile" hidden>
          </label>
          <button class="btn ghost sm" id="addDefPaste">${icons.file}Paste JSON</button>
        </div>
        <div id="addDefPasteBox" hidden style="margin-top:10px">
          <textarea class="inp mono" id="addDefPasteText" rows="10" spellcheck="false" placeholder="Paste the definition .json here…"></textarea>
          <div id="defPreview" class="sub" style="margin:8px 0"></div>
          <canvas id="defPreviewCanvas" style="width:100%;max-width:420px;margin:8px 0;display:none"></canvas>
          <div class="btns" style="margin-top:8px">
            <button class="btn sm" id="addDefUse">Use this definition</button>
            <button class="btn ghost sm" id="addDefCancel">Cancel</button>
          </div>
        </div>
        <p class="sub" style="margin-top:10px">
          JSON with a USB ID is matched automatically. For JSON without one, connect the keyboard
          and select it above. The file stays ${onDesktop() ? "on this computer" : "in this browser"}.
        </p>
        <div id="defList"></div>
      </div>
    </div>`;
}

// The saved definitions, name + USB id, with a way to remove each one.
function savedDefinitionsHtml() {
  const defs = listDefinitions();
  if (!defs.length) return "";
  return `
    <p class="sub" style="margin:12px 0 0"><b>Saved definitions</b></p>
    <div class="rows">
      ${defs
        .map(
          (d) => `
        <div class="row">
          <span>${esc(d.name)} <span class="mono">${esc(hex4(d.vid))}:${esc(hex4(d.pid))}</span></span>
          <span class="btns">
            <button class="btn ghost sm" data-sharedef="${d.vpid}">Share</button>
            <button class="btn ghost sm" data-rmdef="${d.vpid}">Remove</button>
          </span>
        </div>`,
        )
        .join("")}
    </div>`;
}

function renderSavedDefinitions() {
  const box = $("#defList");
  if (!box) return;
  box.innerHTML = savedDefinitionsHtml();
  for (const b of $$("[data-rmdef]", box))
    b.onclick = async () => {
      const vpid = Number(b.dataset.rmdef);
      removeDefinition(vpid);
      const connected = state.devices.filter(
        (kb) => !kb.demo && kb.vid * 65536 + kb.pid === vpid && kb.attachDefinition,
      );
      const errors = [];
      for (const kb of connected) {
        try {
          if (kb.family === "identified") {
            await kb.attachDefinition({ def: null, source: null, error: null });
          } else {
            await pickDatabaseBoard(kb, kb.dbEntry?.name || "");
            await loadKeymapLabels(kb);
          }
        } catch (e) {
          errors.push(`${kb.name}: ${e.message}`);
        }
      }
      if (errors.length)
        toast(`Removed the saved definition, but couldn’t reload ${errors.join("; ")}`, "bad");
      else toast("Removed the saved definition");
      render();
    };
  // Share: a copy with the USB id filled in, ready to attach to an issue, so the keyboard
  // can be added to the built-in database.
  for (const b of $$("[data-sharedef]", box))
    b.onclick = () => {
      const vpid = Number(b.dataset.sharedef);
      const entry = listDefinitions().find((d) => d.vpid === vpid);
      const text = savedDefinitionText(vpid);
      if (!entry || !text) {
        toast("Couldn’t read that saved definition", "bad");
        return;
      }
      let shared;
      try {
        shared = shareDefinitionText(text, { vid: entry.vid, pid: entry.pid });
      } catch (e) {
        toast(e.message, "bad");
        return;
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([shared], { type: "application/json" }));
      a.download = definitionFileName(entry.name, entry.vid, entry.pid);
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      const url = definitionIssueUrl(entry, SOURCE_URL);
      toast(
        `Saved ${a.download} with its USB id`,
        "ok",
        url ? { label: "Open issue", fn: () => window.open(url, "_blank", "noreferrer") } : undefined,
      );
    };
}

async function saveHomeDefinition(text) {
  try {
    const def = parseDefinition(text);
    let target;
    if (!definitionUsbId(def)) {
      const kb = state.devices.find((device) => device.id === $("#addDefTarget")?.value);
      if (!kb || kb.demo)
        throw new Error("Connect the keyboard and select it above to use JSON without a USB ID.");
      target = { vid: kb.vid, pid: kb.pid };
    }
    const entry = saveDefinition(text, target);
    const live = state.devices.filter(
      (kb) =>
        !kb.demo &&
        kb.vid === entry.vid &&
        kb.pid === entry.pid &&
        typeof kb.attachDefinition === "function",
    );
    for (const kb of live) {
      await kb.attachDefinition({ def, source: "file" });
      await loadKeymapLabels(kb);
    }
    toast(
      `Saved ${entry.name} for ${hex4(entry.vid)}:${hex4(entry.pid)}${
        live.length
          ? ` and applied it to the connected keyboard${live.length === 1 ? "" : "s"}`
          : ". It loads when that keyboard connects"
      }`,
    );
    $("#addDefPasteBox").hidden = true;
    $("#addDefPasteText").value = "";
    render();
  } catch (e) {
    toast(e.message, "bad");
  }
}

function keyboardCard(kb) {
  const layout = layoutFor(kb);
  const layoutName = layout.exact ? `${sizeClass(layout)} · exact layout` : layout.name;
  return `
    <div class="dev">
      <canvas data-c="${kb.id}"></canvas>
      <div>
        <h3>${esc(kb.name)}</h3>
        <div class="meta-line">
          <span class="${kb.demo ? "" : "ok"}">${kb.demo ? "Simulated" : "Connected"}</span>
          <span>${esc(kb.brand)}</span>
          <span>${esc(layoutName)}</span>
        </div>
      </div>
      <div class="btns">
        <button class="btn sm" data-open="${kb.id}">Open</button>
        <button class="btn ghost sm" data-rm="${kb.id}">${kb.demo ? "Remove" : "Disconnect"}</button>
      </div>
    </div>`;
}

export function pageHome(page) {
  page.innerHTML = `
    <h1>Keyboards</h1>
    <p class="lede">
      Change lighting, keymaps and macros on the keyboards plugged into this computer. ${
        onDesktop()
          ? "Everything runs in this app, on this computer, so nothing leaves your machine."
          : "Everything runs in this browser tab over WebHID, so there’s nothing to install and nothing leaves your machine."
      }
    </p>
    <div class="shelf ${state.devices.length ? "" : "solo"}">
      ${state.devices.map(keyboardCard).join("")}
      ${addKeyboardCard()}
    </div>`;
  $("#addBtn").onclick = () => connect(false);
  const any = $("#addAnyBtn");
  if (any) any.onclick = () => connect(true);
  const db = $("#demoBtn");
  if (db) db.onclick = demo;
  const dt = $("#addDefToggle");
  if (dt)
    dt.onclick = () => {
      $("#addDefBox").hidden = !$("#addDefBox").hidden;
      if (!$("#addDefBox").hidden) renderSavedDefinitions();
    };
  const df = $("#addDefFile");
  if (df)
    df.onchange = () => {
      const file = df.files[0];
      if (!file) return;
      file
        .text()
        .then(saveHomeDefinition)
        .catch((e) => toast(e.message, "bad"));
    };
  const dp = $("#addDefPaste");
  if (dp)
    dp.onclick = () => {
      $("#addDefPasteBox").hidden = false;
      $("#addDefPasteText").focus();
    };
    const previewEl = $("#defPreview");
  const previewCanvas = $("#defPreviewCanvas");
  const ta = $("#addDefPasteText");
  let previewView = null;
  if (ta && previewEl) {
    const renderPreview = () => {
      const text = ta.value.trim();
      if (!text) {
        previewEl.innerHTML = "";
        if (previewCanvas) previewCanvas.style.display = "none";
        return;
      }
      try {
        const def = parseDefinition(text);
        const info = describeDefinition(def);
        const usb = definitionUsbId(def);
        previewEl.innerHTML =
          `<b>Preview: ${esc(info.name)}</b> · ${info.keys} keys · matrix ${info.rows}×${info.cols}` +
          (usb ? ` · USB ${hex4(usb.vid)}:${hex4(usb.pid)}` : " · no USB id (pick a keyboard below)") +
          `<br><span class="sub">Unlocks: ${esc(info.features.join(", ")) || "none"}</span>`;
        if (previewCanvas) {
          try {
            const choices = via.viaLayoutChoices(def.labels, 0);
            const keys = via.viaActiveKeys(def, choices);
            const layout = exactLayout("def-preview", def.name, keys);
            assignCodes(layout);
            if (!previewView) previewView = new KeyboardView(previewCanvas, { mini: true });
            previewView.setLayout(layout);
            previewCanvas.style.display = "block";
            previewView.resize();
            previewView.draw(null, null);
          } catch {
            previewCanvas.style.display = "none";
          }
        }
      } catch (e) {
        previewEl.innerHTML = `<span style="color:var(--bad)">${esc(e.message)}</span>`;
        if (previewCanvas) previewCanvas.style.display = "none";
      }
    };
    ta.oninput = renderPreview;
  }
  const du = $("#addDefUse");
  if (du) du.onclick = () => saveHomeDefinition($("#addDefPasteText").value);
  const dc = $("#addDefCancel");
  if (dc)
    dc.onclick = () => {
      $("#addDefPasteBox").hidden = true;
      $("#addDefPasteText").value = "";
    };
  renderSavedDefinitions();
  $$("[data-open]").forEach(
    (b) => (b.onclick = () => openDevice(state.devices.find((d) => d.id === b.dataset.open))),
  );
  $$("[data-rm]").forEach(
    (b) => (b.onclick = () => removeDevice(state.devices.find((d) => d.id === b.dataset.rm))),
  );
  for (const a of state.devices) {
    const view = new KeyboardView($(`[data-c="${a.id}"]`), { mini: true });
    view.setLayout(layoutFor(a));
    views.push({
      view,
      kind: "lit",
      mini: true,
      profile: currentProfile,
      simKey: () => "home:" + a.id,
    });
  }
}
