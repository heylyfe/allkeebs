// Supported keyboards: the built-in database search plus each driver's model list.

import { ARBITER_PRODUCTS } from "@openmouse/keyboard-protocol/arbiter";
import { KEYCHRON_HE_PRODUCTS } from "@openmouse/keyboard-protocol/keychron";
import { LOGITECH_KEYBOARD_PRODUCTS } from "@openmouse/keyboard-protocol/logitech";
import { RAZER_KEYBOARD_PRODUCTS } from "@openmouse/keyboard-protocol/razer";
import { STEELSERIES_KEYBOARD_PRODUCTS } from "@openmouse/keyboard-protocol/steelseries";
import { WOOTING_PRODUCTS } from "@openmouse/keyboard-protocol/wooting";
import { hex4, store } from "../../devices.js";
import { keyboardDb } from "../../kbdb.js";
import { $, $$, SOURCE_URL, esc, icons, toast } from "../dom.js";
import {
  compatIssueUrl,
  compatReportMarkdown,
  queueCompatReport,
} from "../compat-report.js";
import { state } from "../state.js";

const MAX_DB_HITS = 40;

// USB ids are shown without the 0x prefix, as in Device Manager.
const usbId = (vid, pid) => `${hex4(vid).slice(2)}:${hex4(pid).slice(2)}`;

// What the database knows about an entry, shortest first.
function dbStatus(e) {
  if (e.kind === "board") return `${e.via ? "VIA" : "Layout"} · ${e.keyCount} keys`;
  if (e.kind === "id") return e.size ? `Recognised · ${e.size}%` : "Recognised";
  return `By name · ${e.size}%`;
}

function dbRow(e) {
  const maker =
    e.maker && !e.name.toLowerCase().startsWith(e.maker.toLowerCase())
      ? ` <span class="sub">· ${esc(e.maker)}</span>`
      : "";
  return `
    <div class="cat-row">
      <span>${esc(e.name)}${maker}</span>
      <span class="mono">${e.vid != null ? usbId(e.vid, e.pid) : "–"}</span>
      <span class="st">${dbStatus(e)}</span>
    </div>`;
}

function modelRow([name, vid, pids, tested]) {
  const more = pids.length > 1 ? ` +${pids.length - 1}` : "";
  return `
    <div class="cat-row">
      <span>${esc(name)}</span>
      <span class="mono">${usbId(vid, pids[0])}${more}</span>
      <span class="st ${tested ? "ok" : ""}">${tested ? "Tested" : "Recognised"}</span>
    </div>`;
}

export function pageSupported(page) {
  const merge = (items) => {
    const m = new Map();
    for (const [n, vid, pid, ok] of items) {
      const k = n + ":" + vid;
      if (m.has(k)) {
        m.get(k)[2].push(pid);
        m.get(k)[3] ||= ok;
      } else m.set(k, [n, vid, [pid], ok]);
    }
    return [...m.values()];
  };
  const cats = [
    [
      "Keychron Hall effect",
      Object.entries(KEYCHRON_HE_PRODUCTS).map(([pid, p]) => [p.name, 0x3434, +pid, false]),
    ],
    [
      "Wooting",
      Object.entries(WOOTING_PRODUCTS).map(([pid, p]) => [p.name, 0x31e3, +pid, p.verified]),
    ],
    ["Razer", [...RAZER_KEYBOARD_PRODUCTS].map(([pid, p]) => [p.name, 0x1532, pid, p.verified])],
    [
      "Logitech",
      [...LOGITECH_KEYBOARD_PRODUCTS].map(([pid, p]) => [p.name, 0x046d, pid, p.verified]),
    ],
    [
      "SteelSeries",
      [...STEELSERIES_KEYBOARD_PRODUCTS].map(([pid, p]) => [p.name, 0x1038, pid, p.verified]),
    ],
    ["Arbiter Studio", ARBITER_PRODUCTS.map((p) => [p.name, p.vendorId, p.productId, p.verified])],
    ["Wuque Studio", [["BABAO60 HE", 0x1ca6, 0x1b10, true]]],
    ["Kochi", [["Hummingbird 68, Windows and Mac mode only", 0x1ca2, 0x0901, true]]],
  ].map(([n, items]) => [n, merge(items)]);
  const open = state.supOpen || (state.supOpen = new Set());
  page.innerHTML = `
    <h1>Supported keyboards</h1>
    <p class="lede">
      When a keyboard connects, allkeebs looks up its USB id in a database built into this page,
      so it knows the model and layout without you importing anything. The drivers from the
      OpenMouse project then decide what can be changed.
    </p>
    <div class="panel">
      <div class="panel-head">
        <div>
          <h2>Rainy75 setup guide</h2>
          <p class="sub">Connect the right interface, load its VIA JSON, and fix detection</p>
        </div>
      </div>
      <ol class="sub" style="margin:0;padding-left:18px;line-height:1.7">
        <li>Plug the Rainy75 in with a cable. Wireless mode can hide the settings interface.</li>
        <li>Open allkeebs in Chrome or Edge and click Connect keyboard, then pick the entry whose USB id is 320f:5055.</li>
        <li>If only a typing entry appears, click "Show every HID device" and pick the VIA interface (usage page 0xff60).</li>
        <li>Load its VIA definition: the built-in database has it; if not, paste the maker's .json on the Keyboards page.</li>
        <li>If it isn't detected, switch the board to wired mode, close VIA or the vendor app, and try again.</li>
        <li>For a Vial build, the layout is read from the board itself, so no file is needed.</li>
      </ol>
    </div>
    <div class="search">
      ${icons.search}
      <input class="inp" id="supQ" placeholder="Search keyboards or makers" value="${esc(state.supQ || "")}">
    </div>
    <div class="panel">
      <div class="panel-head">
        <div>
          <h2>Keyboard database</h2>
          <p class="sub" id="dbSub">Unpacking</p>
        </div>
      </div>
      <div id="dbList"></div>
    </div>
    <div class="panel">
      <h2>Any VIA, Vial or QMK keyboard</h2>
      <p class="sub" style="margin:0">
        Lighting, keymap and macros work on any board running VIA, Vial, or QMK with VIA turned
        on, from any brand. Vial boards send their own layout, so they work even when they aren’t
        in the database. Wired mode only.
      </p>
    </div>
    <div id="supList"></div>
    <p class="sub" style="margin-top:24px">
      Recognised means the driver knows the model and speaks its protocol. Tested means someone
      has checked it on real hardware. Keyboards that only work with their maker’s app, like most
      Corsair, HyperX and ASUS boards, still get identified, a layout and the key test, but their
      lighting can’t be changed here.
    </p>
    <div class="panel" style="margin-top:16px">
      <div class="panel-head">
        <div>
          <h2>Compatibility report</h2>
          <p class="sub">Send an anonymized model, USB id and driver result to improve the database</p>
        </div>
      </div>
      <label class="field"><span>Model name</span><input class="inp" id="crModel" placeholder="e.g. Rainy75"></label>
      <label class="field"><span>USB id (vendor:product)</span><input class="inp" id="crUsb" placeholder="320f:5055"></label>
      <label class="field"><span>Result</span>
        <select class="inp" id="crResult">
          <option value="worked">Worked</option>
          <option value="partial">Partially worked</option>
          <option value="failed">Did not work</option>
        </select>
      </label>
      <label class="field"><span>Notes</span><textarea class="inp" id="crNotes" rows="3" placeholder="What worked or didn't"></textarea></label>
      <div class="btns"><button class="btn sm" id="crSend">Create report</button></div>
      <p class="sub" id="crStatus"></p>
      <p class="sub" style="margin:0">
        The report is redacted and kept on this device. You send it yourself on GitHub, and
        nothing leaves this page until you press Submit there.
      </p>
    </div>`;
  let DB = null;
  const drawDb = () => {
    if (!DB) return;
    const q = (state.supQ || "").trim();
    const n = (x) => x.toLocaleString("en-GB");
    $("#dbSub").textContent =
      `${n(DB.count)} keyboards. ${n(DB.boardCount)} with their exact layout ` +
      `(${n(DB.viaCount)} of them VIA), ${n(DB.idCount)} recognised by USB id and ` +
      `${n(DB.modelCount)} by model name`;

    const list = $("#dbList");
    if (!q) {
      list.innerHTML = `<p class="sub" style="margin:0">Search above to look a keyboard up</p>`;
      return;
    }
    const hits = DB.search(q, MAX_DB_HITS);
    if (!hits.length) {
      list.innerHTML = `
        <p class="sub" style="margin:0">
          Nothing in the database matches “${esc(q)}”. It can still work if it runs Vial, or you
          can load its VIA file
        </p>`;
      return;
    }
    list.innerHTML = hits.map(dbRow).join("");
    if (hits.length === MAX_DB_HITS) {
      list.innerHTML += `
        <p class="sub" style="margin:12px 0 0">
          First ${MAX_DB_HITS} matches. Type more to narrow it down
        </p>`;
    }
  };
  keyboardDb()
    .then((db) => {
      DB = db;
      drawDb();
    })
    .catch(() => {
      $("#dbSub").textContent = "This browser can’t unpack the database";
    });
  const draw = () => {
    const q = (state.supQ || "").toLowerCase();
    $("#supList").innerHTML = cats
      .map(([name, items]) => {
        const list = items.filter(
          ([n]) => !q || n.toLowerCase().includes(q) || name.toLowerCase().includes(q),
        );
        if (!list.length) return "";
        const all = open.has(name) || q,
          shown = all ? list : list.slice(0, 6);
        const showAll = all
          ? ""
          : `<button class="linkish" data-more="${esc(name)}" style="margin-top:12px">
              Show all ${list.length}
            </button>`;
        return `
          <div class="panel">
            <div class="panel-head">
              <div>
                <h2>${esc(name)}</h2>
                <p class="sub">${list.length} ${list.length === 1 ? "model" : "models"}</p>
              </div>
            </div>
            ${shown.map(modelRow).join("")}
            ${list.length > 6 ? showAll : ""}
          </div>`;
      })
      .join("");
    $$("[data-more]").forEach(
      (b) =>
        (b.onclick = () => {
          open.add(b.dataset.more);
          draw();
        }),
    );
  };
  $("#supQ").oninput = (e) => {
    state.supQ = e.target.value;
    draw();
    drawDb();
  };
  draw();
  const send = $("#crSend");
  if (send)
    send.onclick = () => {
      const res = queueCompatReport({
        model: $("#crModel").value,
        usb: $("#crUsb").value,
        result: $("#crResult").value,
        notes: $("#crNotes").value,
      });
      if (!res.ok) {
        $("#crStatus").textContent = res.errors.join(" ");
        toast(res.errors[0] || "Report not saved", "bad");
        return;
      }
      const url = compatIssueUrl(res.report, SOURCE_URL);
      const status = $("#crStatus");
      status.innerHTML = url
        ? `Report saved on this device. <a href="${esc(url)}" target="_blank" rel="noreferrer">Send it on GitHub</a> · <button class="linkish" id="crCopy">Copy report</button>`
        : "Report saved on this device. Copy it into an issue on the project page.";
      const copy = $("#crCopy");
      if (copy)
        copy.onclick = async () => {
          try {
            await navigator.clipboard.writeText(compatReportMarkdown(res.report));
            toast("Report copied");
          } catch {
            toast("Couldn’t copy. Open the report with the GitHub link instead", "bad");
          }
        };
      toast("Report saved on this device");
    };
}
