// Overview tab: what we read from the keyboard, what can be changed, and its VIA definition.

import { hex4, pickDatabaseBoard, store } from "../../devices.js";
import {
  definitionUsbId,
  parseDefinition,
  removeDefinition,
  saveDefinition,
} from "../../definitions.js";
import { connectSettingsInterface, loadKeymapLabels } from "../connect.js";
import { definitionFeatures } from "../definition-preview.js";
import { wirelessInfo } from "../wireless.js";
import { compatReportText, compatIssueUrl } from "../compat-report.js";
import { $, esc, icons, onDesktop, SOURCE_URL, toast } from "../dom.js";
import { render } from "../shell.js";

const DEFINITION_SOURCES = {
  file: "your file",
  cache: "the saved copy",
  db: "the built-in keyboard database",
  vial: "the keyboard itself, which runs Vial",
  usevia: "usevia.app",
};

function lightingSummary(kb) {
  const lighting = kb.lighting;
  if (!lighting) return kb.notes[0] || "Not available for this keyboard";
  if (!lighting.effects) return "Solid colour";
  const guessed = lighting.guessed
    ? ", using the standard VIA set because this board has no definition"
    : "";
  return `${lighting.effects.length} effects on the keyboard${guessed}`;
}

function keymapSummary(kb) {
  if (kb.keymap) return `${kb.keymap.layers} layers, any key, any layer`;
  if (kb.family === "via") return "Needs this board’s VIA definition";
  return "Not available for this keyboard";
}

// Each row: [title, available?, detail]
function capabilities(kb) {
  return [
    ["Lighting", !!kb.lighting, lightingSummary(kb)],
    ["Keymap", !!kb.keymap, keymapSummary(kb)],
    [
      "Macros",
      !!kb.macros,
      kb.macros
        ? `${kb.macros.count} slots, ${kb.macros.size} bytes of memory`
        : "Not available for this keyboard",
    ],
    [
      "Switch matrix test",
      !!kb.matrix,
      kb.matrix
        ? "Reads every switch straight from the board, Fn included"
        : "Uses the keys your computer receives",
    ],
  ];
}

function capabilityRow([title, available, detail]) {
  return `
    <div class="cap-row">
      ${available ? icons.check : icons.minus}
      <div><b>${title}</b><small>${esc(detail)}</small></div>
    </div>`;
}

// Validate the pasted text and show what it unlocks before anything is saved.
function showDefinitionPreview(text, box) {
  if (!box) return null;
  if (!text?.trim()) {
    box.hidden = true;
    box.innerHTML = "";
    return null;
  }
  try {
    const def = parseDefinition(text);
    const rows = definitionFeatures(def)
      .map(
        (r) => `
        <div class="cap-row">
          ${r.on ? icons.check : icons.minus}
          <div><b>${esc(r.title)}</b><small>${esc(r.detail)}</small></div>
        </div>`,
      )
      .join("");
    box.hidden = false;
    box.innerHTML = `
      <div class="panel" style="margin-top:16px">
        <h2>Preview: ${esc(def.name || "Saved definition")}</h2>
        <p class="sub">${def.matrix.rows} × ${def.matrix.cols} matrix. Nothing is saved yet. Press Use this definition to save it</p>
        ${rows}
      </div>`;
    return def;
  } catch (e) {
    box.hidden = false;
    box.innerHTML = `
      <div class="panel" style="margin-top:16px">
        <h2>Preview</h2>
        <p class="sub">${esc(e.message)}</p>
      </div>`;
    return null;
  }
}

function definitionStatus(kb) {
  const def = kb.definition;
  if (def) {
    const from = DEFINITION_SOURCES[kb.definitionSource] || "usevia.app";
    return `${esc(def.name)}, ${def.matrix.rows} × ${def.matrix.cols} matrix, from ${from}`;
  }
  if (kb.definitionError === "offline") {
    return "Couldn’t reach usevia.app. Lighting uses the standard VIA set until the definition loads";
  }
  if (kb.definitionError === "badFile") {
    return "The saved definition couldn’t be read. Load the .json again, or forget it";
  }
  if (kb.family === "identified") {
    return "No definition loaded. If the maker publishes a VIA .json, loading it gives this keyboard its exact layout here";
  }
  return (
    "This board isn’t in the database, on the keyboard or on usevia.app yet. " +
    "If the maker publishes a VIA .json, loading it adds the exact layout and keymap"
  );
}

// When boards share a USB id, let the user say which one this is.
function boardPicker(kb) {
  const e = kb.dbEntry;
  if (kb.definitionSource !== "db" || !e?.others?.length) return "";
  const names = [e.name, ...e.others];
  const options = names
    .map((n) => `<option ${n === e.name ? "selected" : ""}>${esc(n)}</option>`)
    .join("");
  const why =
    e.matchedBy === "guess"
      ? "Several keyboards share this USB id and its name didn’t settle it. Pick yours for the right layout and lighting menus"
      : "Several keyboards share this USB id. If this isn’t yours, pick the right one";
  return `
    <label class="field" style="margin-top:16px">
      <span>Which keyboard is this?</span>
      <select class="inp" id="dbPick">${options}</select>
    </label>
    <p class="sub" style="margin:8px 0 0">${why}</p>`;
}

// The Rainy 75 shares USB id 320F:5055 with other boards, so its typing interface alone
// does not unlock VIA. Guide through wired mode, the settings interface, its JSON, and
// detection checks. Shown only for that board.
function isRainy75(kb) {
  return (
    kb.vid === 0x320f &&
    kb.pid === 0x5055 &&
    /rainy/i.test(`${kb.name || ""} ${kb.device?.productName || ""}`)
  );
}

function rainy75SetupPanel(kb) {
  const wired = wirelessInfo(kb).kind === "wired";
  const steps = [
    [
      "Plug in with a cable and set wired mode",
      wired
        ? "This board is connected over a cable. VIA can now be reached."
        : "Use the USB cable, not Bluetooth or the 2.4 GHz dongle. VIA needs a wired connection.",
    ],
    [
      "Connect the settings interface",
      kb.settingsInterface
        ? "This entry is the typing interface only. Press Connect its settings interface above, then pick the one entry it offers."
        : kb.definition
          ? "The settings interface is connected. Its keymap and lighting tabs are on."
          : "Connect the board again and pick its settings (VIA) entry in the list the browser shows.",
    ],
    [
      "Load the Rainy75 VIA JSON",
      kb.definition
        ? `Loaded: ${esc(kb.definition.name)}. Its exact layout and lighting menus are on. Reload it below if the keys look wrong.`
        : "Use Load .json below and pick the VIA file from Wobkey. It is saved for this board and loads by itself next time.",
    ],
    [
      "If it still is not detected",
      "Close VIA and the Wobkey app first, try another cable or port, then connect again. Wired mode must be on, with the dongle out.",
    ],
  ];
  return `
  <div class="panel">
    <h2>${icons.info}Rainy75 setup guide</h2>
    <p class="sub">For the Wobkey Rainy 75 (USB id 320F:5055), which shares its id with other boards</p>
    ${steps
      .map(
        ([t, d], i) => `
      <div class="cap-row">
        ${icons.check}
        <div><b>Step ${i + 1}: ${esc(t)}</b><small>${esc(d)}</small></div>
      </div>`,
      )
      .join("")}
  </div>`;
}

function definitionPanel(kb) {
  const secondary =
    kb.definitionSource === "file"
      ? `<button class="btn ghost sm" id="defForget">Forget my file</button>`
      : kb.family === "identified"
        ? ""
        : `<button class="btn ghost sm" id="defRetry">${icons.refresh}Check usevia.app again</button>`;
  const identifiedNote =
    kb.family === "identified"
      ? `<p class="sub">The layout from the definition is used here, in the key test and the layout view. Lighting and key remapping need the keyboard’s VIA settings interface.</p>`
      : "";
  return `
    <div class="panel">
      <h2>${icons.file}Custom keyboard JSON</h2>
      <p class="sub">${definitionStatus(kb)}</p>
      <p class="sub">
        Load the VIA/Vial definition JSON from your keyboard’s software. This provides its layout;
        keymap and lighting controls still require a VIA-compatible interface.
      </p>
      ${identifiedNote}
      ${boardPicker(kb)}
      <div class="btns">
        <label class="btn sm">
          ${icons.upload}Load .json
          <input type="file" accept=".json,application/json" id="defFile" hidden>
        </label>
        <button class="btn ghost sm" id="defPaste">${icons.file}Paste JSON</button>
        ${secondary}
      </div>
      <div id="defPasteBox" hidden>
        <textarea class="inp mono" id="defPasteText" rows="10" spellcheck="false" placeholder="Paste the definition .json here…"></textarea>
        <div class="btns" style="margin-top:8px">
          <button class="btn sm" id="defPasteUse">Use this definition</button>
          <button class="btn ghost sm" id="defPasteCancel">Cancel</button>
        </div>
      </div>
      <div id="defPreview" hidden></div>
      <p class="sub" style="margin-top:10px">The file stays ${onDesktop() ? "on this computer" : "in this browser"}.</p>
    </div>`;
}

function wirelessPanel(kb) {
  const info = wirelessInfo(kb);
  const icon =
    info.kind === "wired" ? icons.check : info.kind === "wireless" ? icons.info : icons.minus;
  return `
  <div class="panel">
    <h2>Connection</h2>
    <div class="cap-row">${icon}<div><b>${esc(info.title)}</b><small>${esc(info.detail)}</small></div></div>
  </div>`;
}

function compatPanel(kb) {
  const report = compatReportText(kb);
  const issueUrl = compatIssueUrl(SOURCE_URL, kb);
  return `
  <div class="panel">
    <h2>Compatibility report</h2>
    <p class="sub">Help improve the supported-keyboard database. This sends only the model, USB id, driver and which features this app found. No serial number or personal data.</p>
    <div class="btns">
      <button class="btn sm" id="compatCopy">Copy report</button>
      ${issueUrl ? `<a class="btn ghost sm" href="${esc(issueUrl)}" target="_blank" rel="noopener noreferrer">Open a GitHub issue</a>` : ""}
    </div>
    <details style="margin-top:8px"><summary class="sub">Preview the report</summary><pre class="mono" style="white-space:pre-wrap">${esc(report)}</pre></details>
  </div>`;
}

// Shown when the picked entry is only the keyboard's typing interface: its settings live
// on a separate interface of the same keyboard, one connect away.
function settingsInterfacePanel(kb) {
  return `
  <div class="panel">
    <h2>${icons.plug}Its settings live on another interface</h2>
    <p class="sub">This is the keyboard’s typing interface. Its keymap, lighting and macros live on a separate “settings (VIA)” interface of the same keyboard.</p>
    <div class="btns">
      <button class="btn primary" id="settingsInterface">${icons.plug}Connect its settings interface</button>
    </div>
  </div>`;
}

export function tabOverview(el, kb) {
  const facts = kb.facts
    .map(
      ([label, value]) => `<div class="fig"><small>${esc(label)}</small><b>${esc(value)}</b></div>`,
    )
    .join("");
  const notes = kb.notes
    .slice(kb.lighting ? 0 : 1) // without lighting, the first note is already shown above
    .map((n) => `<div class="cap-row">${icons.info}<div><small>${esc(n)}</small></div></div>`)
    .join("");
  const identity = kb.identity
    .map(
      ([label, value]) =>
        `<div class="row"><span>${esc(label)}</span><span class="mono">${esc(value)}</span></div>`,
    )
    .join("");

  el.innerHTML = `
    <div class="grid2">
      <div class="col">
        ${kb.settingsInterface ? settingsInterfacePanel(kb) : ""}
        ${isRainy75(kb) ? rainy75SetupPanel(kb) : ""}
        <div class="panel">
          <h2>Current setup</h2>
          <p class="sub">Read from the keyboard when it connected</p>
          <div class="figs">${facts}</div>
        </div>
        <div class="panel">
          <h2>What allkeebs can change here</h2>
          <p class="sub">Only what this keyboard’s driver supports is shown</p>
          ${capabilities(kb).map(capabilityRow).join("")}
          ${notes}
        </div>
        ${wirelessPanel(kb)}
        ${compatPanel(kb)}
      </div>
      <div class="col">
        <div class="panel">
          <h2>Identity</h2>
          <div class="rows">${identity}</div>
        </div>
        ${kb.family === "via" || kb.family === "identified" ? definitionPanel(kb) : ""}
      </div>
    </div>`;
  const s = $("#settingsInterface");
  if (s)
    s.onclick = async () => {
      s.disabled = true;
      try {
        await connectSettingsInterface(kb);
      } finally {
        s.disabled = false;
      }
    };
  const compatCopy = $("#compatCopy");
  if (compatCopy)
    compatCopy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(compatReportText(kb));
        toast("Compatibility report copied");
      } catch {
        toast("Could not copy. Your browser blocked the clipboard", "bad");
      }
    };
  const pick = $("#dbPick");
  if (pick)
    pick.onchange = async () => {
      await pickDatabaseBoard(kb, pick.value);
      await loadKeymapLabels(kb).catch(() => {});
      toast(`Using the layout and menus for ${pick.value}`);
      render();
    };
  const f = $("#defFile");
  if (f)
    f.onchange = () => {
      const file = f.files[0];
      if (!file) return;
      file.text().then((t) => loadDefinition(kb, t, $("#defPreview")));
    };
  const paste = $("#defPaste");
  if (paste)
    paste.onclick = () => {
      $("#defPasteBox").hidden = false;
      $("#defPasteText").focus();
    };
  const pasteUse = $("#defPasteUse");
  if (pasteUse)
    pasteUse.onclick = () => {
      loadDefinition(kb, $("#defPasteText").value, $("#defPreview"));
    };
  const pasteText = $("#defPasteText");
  if (pasteText) pasteText.oninput = () => showDefinitionPreview(pasteText.value, $("#defPreview"));
  const pasteCancel = $("#defPasteCancel");
  if (pasteCancel)
    pasteCancel.onclick = () => {
      $("#defPasteBox").hidden = true;
      $("#defPasteText").value = "";
    };
  const r = $("#defRetry");
  if (r) r.onclick = () => reloadDefinition(kb);
  const fg = $("#defForget");
  if (fg)
    fg.onclick = () => {
      removeDefinition(kb.vid * 65536 + kb.pid);
      reloadDefinition(kb);
    };
}

async function loadDefinition(kb, text, previewBox) {
  try {
    const def = previewBox ? showDefinitionPreview(text, previewBox) : parseDefinition(text);
    if (!def) return;
    const theirs = definitionUsbId(def);
    if (theirs && (theirs.vid !== kb.vid || theirs.pid !== kb.pid)) {
      toast(
        `That file is for ${hex4(theirs.vid)}:${hex4(theirs.pid)}, not this keyboard (${hex4(kb.vid)}:${hex4(kb.pid)}). Loaded it anyway`,
        "bad",
      );
    }
    saveDefinition(text, { vid: kb.vid, pid: kb.pid });
    await kb.attachDefinition({ def, source: "file" });
    await loadKeymapLabels(kb);
    toast(`Loaded ${def.name}`);
    render();
  } catch (e) {
    toast(e.message, "bad");
  }
}

async function reloadDefinition(kb) {
  const { def, source, error } = await (async () => {
    try {
      const t = store.get("def.file." + (kb.vid * 65536 + kb.pid), null);
      if (t) return { def: parseDefinition(t), source: "file" };
    } catch {
      /* ignore */
    }
    if (kb.family === "identified") return { def: null, source: null, error: null };
    try {
      for (const v of ["v3", "v2"]) {
        const r = await fetch(
          `https://usevia.app/definitions/${v}/${kb.vid * 65536 + kb.pid}.json`,
        );
        if (r.ok) {
          try {
            return { def: parseDefinition(await r.text()), source: "usevia" };
          } catch {
            /* html */
          }
        }
      }
      return { def: null, error: "notFound" };
    } catch {
      return { def: null, error: "offline" };
    }
  })();
  await kb.attachDefinition({ def, source, error });
  await loadKeymapLabels(kb);
  render();
}
