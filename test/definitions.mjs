// Saved keyboard definitions: validation, the def.file.* store, and an identified keyboard
// picking its definition up when it connects.
globalThis.localStorage = (() => {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    clear: () => m.clear(),
    get length() {
      return m.size;
    },
    key: (i) => [...m.keys()][i],
  };
})();
globalThis.fetch = async () => {
  throw new Error("offline");
};
import assert from "node:assert/strict";
import {
  MAX_DEFINITION_BYTES,
  definitionFileName,
  definitionIssueUrl,
  definitionPreviewLayout,
  describeDefinition,
  listDefinitions,
  parseDefinition,
  removeDefinition,
  saveDefinition,
  savedDefinitionText,
  shareDefinitionText,
} from "../src/definitions.js";
import { openKeyboard } from "../src/devices.js";

const VID = 0xf00d,
  PID = 0x0001,
  VPid = VID * 65536 + PID;
// A small raw VIA JSON (KLE keymap), the kind makers publish for VIA.
const definition = {
  name: "Definition fixture",
  vendorId: "0xf00d",
  productId: "0x0001",
  matrix: { rows: 2, cols: 3 },
  layouts: {
    keymap: [
      ["0,0", "0,1", "0,2"],
      ["1,0", "1,1", "1,2"],
    ],
  },
};
const text = JSON.stringify(definition);

// --- validation -------------------------------------------------------------
assert.throws(() => parseDefinition("this is not json"), /JSON/);
assert.throws(() => parseDefinition(JSON.stringify({ name: "no matrix or layouts" })), /matrix/);
assert.throws(
  () =>
    parseDefinition(
      JSON.stringify({ matrix: { rows: 1, cols: 1 }, name: "matrix but no layouts" }),
    ),
  /layout/i,
);
assert.throws(() => parseDefinition("a".repeat(MAX_DEFINITION_BYTES + 1)), /2 MB/);
assert.throws(
  () =>
    parseDefinition(JSON.stringify({ matrix: { rows: 1, cols: 1 }, layouts: { keymap: [[]] } })),
  /key/i,
);
const def = parseDefinition(text);
assert.equal(def.name, "Definition fixture");
assert.equal(def.vendorId, VID);
assert.equal(def.productId, PID);
assert.equal(def.keys.length, 6);

// Preview summary: name, keys, matrix and unlocked features.
const info = describeDefinition(def);
assert.equal(info.name, "Definition fixture");
assert.equal(info.keys, 6);
assert.equal(info.rows, 2);
assert.equal(info.cols, 3);
assert.ok(info.features.includes("Exact layout and key test"));
assert.ok(info.features.includes("Keymap editing"));

// The preview draws the same exact layout the saved definition will provide.
const preview = definitionPreviewLayout(def);
assert.equal(preview.name, "Definition fixture");
assert.equal(preview.keys.length, 6);

// Built-in menu names are expanded, so lighting controls are reported.
const def2 = parseDefinition(
  JSON.stringify({
    name: "Lit fixture",
    vendorId: "0x1234",
    productId: "0x5678",
    matrix: { rows: 1, cols: 1 },
    layouts: { keymap: [["0,0"]] },
    menus: ["qmk_rgb_matrix"],
  }),
);
const info2 = describeDefinition(def2);
assert.ok(info2.features.some((f) => f.startsWith("Lighting controls")));

// Sharing fills in the USB id a file leaves out, so the copy is ready to attach to an issue.
const shared = shareDefinitionText(
  JSON.stringify({
    name: "Shared fixture",
    matrix: { rows: 1, cols: 1 },
    layouts: { keymap: [["0,0"]] },
  }),
  { vid: 0x320f, pid: 0x5055 },
);
assert.equal(JSON.parse(shared).vendorId, 0x320f);
assert.equal(JSON.parse(shared).productId, 0x5055);
assert.throws(
  () =>
    shareDefinitionText(
      JSON.stringify({
        name: "No id",
        matrix: { rows: 1, cols: 1 },
        layouts: { keymap: [["0,0"]] },
      }),
    ),
  /USB id/,
);
// A file that already names its keyboard keeps that id.
assert.equal(JSON.parse(shareDefinitionText(text)).vendorId, "0xf00d");
assert.equal(definitionFileName("Rainy 75!", 0x320f, 0x5055), "rainy-75-320f-5055.json");
const issue = definitionIssueUrl(
  { name: "Rainy75", vid: 0x320f, pid: 0x5055 },
  "https://github.com/heylyfe/allkeebs",
);
assert.match(issue, /^https:\/\/github\.com\/heylyfe\/allkeebs\/issues\/new\?/);
assert.match(issue, /Rainy75/);
assert.equal(definitionIssueUrl({ name: "X" }, "https://example.com"), "");

// A definition that says nothing about its USB id is accepted for a connected keyboard,
// but can't be saved for one from the Keyboards page.
const idless = JSON.stringify({
  name: "Idless fixture",
  matrix: { rows: 1, cols: 1 },
  layouts: { keymap: [["0,0"]] },
});
assert.equal(parseDefinition(idless).vendorId, 0);
assert.throws(() => saveDefinition(idless), /which keyboard/);
const assigned = saveDefinition(idless, { vid: 0x320f, pid: 0x5055 });
assert.equal(assigned.vpid, 0x320f * 65536 + 0x5055);
assert.equal(listDefinitions().find((d) => d.vpid === assigned.vpid).name, "Idless fixture");
removeDefinition(assigned.vpid);

// --- save, list, remove ------------------------------------------------------
const saved = saveDefinition(text);
assert.equal(saved.vpid, VPid);
assert.equal(saved.name, "Definition fixture");
// store.set JSON-encodes, so the raw localStorage value is the text JSON-encoded once.
assert.equal(JSON.parse(localStorage.getItem("allkeebs.def.file." + VPid)), text);
let listed = listDefinitions();
assert.equal(listed.length, 1);
assert.equal(listed[0].name, "Definition fixture");
assert.equal(listed[0].vid, VID);
assert.equal(listed[0].pid, PID);
assert.equal(listed[0].vpid, VPid);

// Saving again for the same id doesn't duplicate the list entry.
saveDefinition(text);
assert.equal(listDefinitions().length, 1);

// A def.file.* entry saved before the list existed is listed too.
const LEGACY_VPid = 0x1234 * 65536 + 0x5678;
localStorage.setItem(
  "allkeebs.def.file." + LEGACY_VPid,
  JSON.stringify(
    JSON.stringify({
      name: "Legacy fixture",
      vendorId: "0x1234",
      productId: "0x5678",
      matrix: { rows: 1, cols: 1 },
      layouts: { keymap: [["0,0"]] },
    }),
  ),
);
listed = listDefinitions();
assert.equal(listed.length, 2);
assert.equal(listed.find((d) => d.vpid === LEGACY_VPid).name, "Legacy fixture");

removeDefinition(LEGACY_VPid);
assert.equal(localStorage.getItem("allkeebs.def.file." + LEGACY_VPid), null);
assert.equal(listDefinitions().length, 1);

// --- an identified keyboard picks its saved definition up --------------------
function fake(vid, pid, name, usagePage) {
  const listeners = new Set();
  return {
    vendorId: vid,
    productId: pid,
    productName: name,
    opened: false,
    collections: [{ usagePage, usage: 0x06 }],
    async open() {
      this.opened = true;
    },
    async close() {
      this.opened = false;
    },
    addEventListener: (t, f) => listeners.add(f),
    removeEventListener: (t, f) => listeners.delete(f),
    async sendReport() {},
    async sendFeatureReport() {},
    async receiveFeatureReport() {
      return new DataView(new ArrayBuffer(64));
    },
  };
}

(async () => {
  const kb = await openKeyboard(fake(VID, PID, "Unknown board", 0x01));
  assert.equal(kb.family, "identified");
  assert.equal(kb.definitionSource, "file");
  assert.equal(kb.name, "Definition fixture");
  assert.equal(kb.exactLayout.name, "Definition fixture");
  assert.equal(kb.exactLayout.exact, true);
  assert.equal(kb.exactLayout.keys.length, 6);
  assert.equal(kb.facts[0][0], "Keys");
  assert.equal(kb.facts[0][1], 6);
  await kb.attachDefinition({ def: parseDefinition(idless), source: "file" });
  assert.equal(kb.exactLayout.keys.length, 1);
  assert.equal(kb.facts[0][1], 1);
  assert.equal(kb.facts[1][1], "Your file");
  await kb.attachDefinition({ def: null, source: null });
  assert.equal(kb.exactLayout, null);
  assert.equal(kb.name, "Unknown board");
  assert.equal(kb.facts[0][1], "–");
  assert.equal(kb.facts[1][1], "Its name");
  // No driver: layout and name only, never keymap or lighting writes.
  assert.equal(kb.keymap, null);
  assert.equal(kb.lighting, null);
  assert.equal(kb.macros, null);
  await kb.close();

  removeDefinition(VPid);
  assert.equal(localStorage.getItem("allkeebs.def.file." + VPid), null);
  assert.equal(listDefinitions().length, 0);

  const bare = await openKeyboard(fake(VID, PID, "Unknown board", 0x01));
  assert.equal(bare.family, "identified");
  assert.equal(bare.name, "Unknown board");
  assert.equal(bare.exactLayout, null);
  await bare.close();

  console.log(
    "saved definitions: validation, save/list/remove and identified-keyboard load passed",
  );
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
