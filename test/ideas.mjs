// The ten-idea helpers: board profiles, definition preview, wireless, compat reports,
// update notice, keymap tools, per-key lighting and the pending-change bulk rules.
import assert from "node:assert/strict";
import "./keytest-page-setup.mjs";

async function main() {
  const { listBoardProfiles, saveBoardProfile, removeBoardProfile } =
    await import("../src/ui/board-profiles.js");
  const { definitionFeatures, applyPreviewLines } = await import("../src/ui/definition-preview.js");
  const { wirelessInfo, wirelessLabel } = await import("../src/ui/wireless.js");
  const { compatReportText, compatIssueUrl } = await import("../src/ui/compat-report.js");
  const { isNewerVersion, apiLatestUrl, checkForUpdate } =
    await import("../src/ui/update-notice.js");
  const { pendingChangeCount, isBulkPending, pendingPreviewLines } =
    await import("../src/ui/pending.js");
  const {
    editsByLayer,
    copyKeyEdit,
    copyLayerEdits,
    clearLayerEdits,
    STARTER_LAYERS,
    starterLayerEdits,
    defaultStarterSlots,
  } = await import("../src/ui/keymap-tools.js");
  const { supportsPerKey, loadPerKeyColors, withPerKeyColor, colorRuns, perKeyPreviewLines } =
    await import("../src/ui/per-key-lighting.js");

  // ---- Board profiles -------------------------------------------------------
  assert.deepEqual(listBoardProfiles("1234:5678"), []);
  const saved = saveBoardProfile("1234:5678", "Night", {
    lighting: { id: "night", h: 240 },
    keymapEdits: [
      { layer: 1, index: 2, code: 5 },
      { layer: "x", index: 2, code: 5 },
      { layer: 0, index: -1, code: 5 },
    ],
  });
  assert.equal(saved.name, "Night");
  assert.deepEqual(saved.keymapEdits, [{ layer: 1, index: 2, code: 5 }]);
  saveBoardProfile("1234:5678", "Day", { lighting: { h: 40 } });
  assert.equal(listBoardProfiles("1234:5678").length, 2);
  assert.throws(() => saveBoardProfile("1234:5678", " ", { lighting: {} }), /name/);
  assert.throws(() => saveBoardProfile("1234:5678", "X", {}), /lighting/);
  assert.equal(removeBoardProfile("1234:5678", "Night"), true);
  assert.equal(removeBoardProfile("1234:5678", "Night"), false);
  assert.deepEqual(listBoardProfiles("9999:0001"), []);

  // ---- Definition preview ---------------------------------------------------
  const features = definitionFeatures({
    keys: [{}, {}],
    matrix: { rows: 2, cols: 3 },
    labels: ["L"],
    menus: [{}],
    customKeycodes: [{}],
    vendorProductId: 123,
  });
  assert.deepEqual(
    features.map((f) => f.title),
    [
      "Exact layout",
      "Layout options",
      "Lighting settings",
      "Board keycodes",
      "Saved for this USB id",
    ],
  );
  assert.ok(features.every((f) => f.on));
  const empty = definitionFeatures({});
  assert.ok(empty.every((f) => !f.on));
  assert.deepEqual(applyPreviewLines([{ label: "A", before: "KC_A", after: "KC_B" }]), [
    "A: KC_A → KC_B",
    "1 change will be written to the keyboard.",
  ]);
  assert.match(applyPreviewLines([])[0], /Nothing/);

  // ---- Wireless -------------------------------------------------------------
  assert.equal(
    wirelessInfo({ connection: "Wireless", connectionDetail: "Bluetooth" }).kind,
    "wireless",
  );
  assert.equal(
    wirelessInfo({ connection: "Wireless", connectionDetail: "2.4 GHz" }).needsWired,
    true,
  );
  assert.equal(wirelessInfo({ connection: "Wired", connectionDetail: "USB" }).kind, "wired");
  assert.equal(wirelessInfo({ connection: "Connected" }).kind, "unknown");
  assert.equal(wirelessInfo(null).kind, "demo");
  assert.equal(wirelessInfo({ demo: true }).kind, "demo");
  assert.equal(
    wirelessLabel({ connection: "Wireless", connectionDetail: "Bluetooth" }),
    "Bluetooth",
  );
  assert.equal(wirelessLabel({ connection: "Connected" }), null);

  // ---- Compatibility reports ------------------------------------------------
  const kb = {
    name: "Rainy 75",
    vid: 0x320f,
    pid: 0x5055,
    brand: "VIA / QMK",
    connection: "Wired",
    connectionDetail: "USB",
    lighting: {},
    keymap: {},
    macros: null,
    matrix: null,
    status: { serial: "SECRET123" },
  };
  const text = compatReportText(kb, { Lighting: true, Keymap: false }, "Works great");
  assert.match(text, /Model: Rainy 75/);
  assert.match(text, /USB id: 0x320F:0x5055/);
  assert.match(text, /- Lighting: works/);
  assert.match(text, /- Keymap: does not work/);
  assert.match(text, /- Macros: not available/);
  assert.doesNotMatch(text, /SECRET123/);
  assert.match(text, /Note: Works great/);
  const url = compatIssueUrl("https://github.com/heylyfe/allkeebs", kb);
  assert.match(url, /^https:\/\/github\.com\/heylyfe\/allkeebs\/issues\/new\?/);
  assert.doesNotMatch(decodeURIComponent(url), /SECRET123/);
  assert.equal(compatIssueUrl("", kb), null);

  // ---- Update notice --------------------------------------------------------
  assert.equal(isNewerVersion("1.4.0", "1.5.0"), true);
  assert.equal(isNewerVersion("1.5.0", "1.5.0"), false);
  assert.equal(isNewerVersion("2.0.0", "v1.9.9"), false);
  assert.equal(isNewerVersion("dev", "1.5.0"), false);
  assert.equal(
    apiLatestUrl("https://github.com/heylyfe/allkeebs"),
    "https://api.github.com/repos/heylyfe/allkeebs/releases/latest",
  );
  assert.equal(apiLatestUrl(""), null);
  const found = await checkForUpdate(
    "1.4.0",
    async () => ({ tag_name: "v1.5.0", html_url: "https://x/y" }),
    "https://github.com/heylyfe/allkeebs",
  );
  assert.equal(found.latest, "1.5.0");
  assert.equal(found.url, "https://github.com/heylyfe/allkeebs/releases/latest");
  assert.equal(await checkForUpdate("1.5.0", async () => ({ tag_name: "v1.5.0" }), ""), null);

  // ---- Pending bulk rules ---------------------------------------------------
  assert.equal(pendingChangeCount({}), 1);
  assert.equal(pendingChangeCount({ count: 12 }), 12);
  assert.equal(isBulkPending([]), false);
  assert.equal(isBulkPending([{ count: 3 }]), false);
  assert.equal(isBulkPending([{ count: 9 }]), true);
  assert.equal(isBulkPending([{ count: 2, layers: [0, 1] }]), true);
  assert.equal(isBulkPending([{ count: 1 }, { count: 1 }, { count: 1 }]), true);
  assert.deepEqual(pendingPreviewLines([{ label: "A", preview: ["p1"] }]), ["p1"]);
  assert.deepEqual(pendingPreviewLines([{ label: "A", change: { before: "x", after: "y" } }]), [
    "A: x → y",
  ]);

  // ---- Keymap tools ---------------------------------------------------------
  const layers = [
    [10, 11, 12],
    [20, 21, 22],
  ];
  let edits = new Map([["0:1", 99]]);
  assert.deepEqual(editsByLayer(edits), [{ layer: 0, edits: [{ index: 1, code: 99 }] }]);
  edits = copyKeyEdit(edits, 0, 1, 1, layers);
  assert.equal(edits.get("1:1"), 99);
  edits = copyLayerEdits(edits, 0, 1, layers);
  assert.equal(edits.get("1:0"), 10);
  assert.equal(edits.get("1:2"), 12);
  edits = clearLayerEdits(edits, 0);
  assert.equal(edits.has("0:1"), false);
  assert.equal(STARTER_LAYERS.length, 3);
  const starter = starterLayerEdits(STARTER_LAYERS[0], 2, { volUp: 5 }, (name) =>
    name === "KC_VOLU" ? 175 : null,
  );
  assert.deepEqual([...starter.entries()], [["2:5", 175]]);
  const slots = defaultStarterSlots([{ code: "ArrowLeft" }, { code: "KeyH" }]);
  assert.equal(slots.left, 0);
  assert.equal(slots.vimLeft, 1);

  // ---- Per-key lighting -----------------------------------------------------
  assert.equal(supportsPerKey({ lighting: { perKey: { apply() {} } } }), true);
  assert.equal(supportsPerKey({ lighting: {} }), false);
  assert.equal(supportsPerKey(null), false);
  let colors = withPerKeyColor({}, 3, "#FF5500");
  assert.deepEqual(colors, { 3: "#ff5500" });
  colors = withPerKeyColor(colors, 3, null);
  assert.deepEqual(colors, {});
  colors = withPerKeyColor(colors, 4, "red");
  assert.deepEqual(colors, {});
  const runs = colorRuns({ 0: "#ff0000", 1: "#00ff00", 3: "#0000ff" }, [
    { i: 0, mrow: 0, mcol: 0 },
    { i: 1, mrow: 0, mcol: 1 },
    { i: 3, mrow: 0, mcol: 3 },
  ]);
  assert.equal(runs.length, 2);
  assert.deepEqual(runs[0].colors, [
    [255, 0, 0],
    [0, 255, 0],
  ]);
  assert.equal(perKeyPreviewLines({}, []).length, 1);
  assert.match(perKeyPreviewLines(colors, [])[0], /none/);
  assert.deepEqual(loadPerKeyColors("1:2"), {});

  console.log("ideas passed");
}
main()
  .then(() => {})
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
