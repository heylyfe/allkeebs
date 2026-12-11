import assert from "node:assert/strict";

const values = new Map();
globalThis.localStorage = {
  getItem: (k) => values.get(k) ?? null,
  setItem: (k, v) => values.set(k, String(v)),
  removeItem: (k) => values.delete(k),
  key: (i) => [...values.keys()][i] ?? null,
  get length() {
    return values.size;
  },
};

(async () => {
  const kb = { key: "test-board", id: "kb1", name: "Test board" };
  const { readBoardProfiles, writeBoardProfiles, boardProfileKey } =
    await import("../src/ui/board-profiles.js");

  values.clear();
  assert.deepEqual(readBoardProfiles(kb), []);
  writeBoardProfiles(kb, [{ name: "Night", profileId: "monsoon", values: { h: 10, s: 20 } }]);
  assert.equal(
    values.get("allkeebs." + boardProfileKey(kb)),
    JSON.stringify([{ name: "Night", profileId: "monsoon", values: { h: 10, s: 20 } }]),
  );
  assert.equal(readBoardProfiles(kb).length, 1);
  assert.equal(readBoardProfiles(kb)[0].name, "Night");

  values.set("allkeebs." + boardProfileKey(kb), "not-json");
  assert.deepEqual(readBoardProfiles(kb), []);
  values.set("allkeebs." + boardProfileKey(kb), JSON.stringify({ not: "an array" }));
  assert.deepEqual(readBoardProfiles(kb), []);

  const { keymapSnapshot, keymapChanges, keymapForBoard, profileBlockReason, profileContents } =
    await import("../src/ui/board-profiles.js");

  // The keymap snapshot merges queued edits into the keyboard's layers.
  assert.equal(keymapSnapshot(null), null);
  const edit = {
    layers: [
      [10, 11],
      [1, 1],
    ],
    edits: new Map([["0:1", 12]]),
  };
  assert.deepEqual(keymapSnapshot(edit), {
    layerCount: 2,
    layers: [
      [10, 12],
      [1, 1],
    ],
  });

  // A saved profile with a keymap reports only the keys it would change.
  const profile = { name: "Night", profileId: "monsoon", values: {}, keymap: keymapSnapshot(edit) };
  const changes = keymapChanges(profile, {
    layers: [
      [10, 11],
      [1, 2],
    ],
    edits: new Map(),
  });
  assert.deepEqual(changes, [
    { layer: 0, key: 1, code: 12, before: 11 },
    { layer: 1, key: 1, code: 1, before: 2 },
  ]);
  assert.deepEqual(keymapChanges({ name: "Light only" }, edit), []);
  assert.deepEqual(keymapChanges(profile, null), []);
  assert.equal(profileContents(profile), "Lighting + keymap (2 layers)");
  assert.equal(profileContents({ name: "Light only" }), "Lighting");

  // A keymap read for one board is never used for another board.
  const boardA = { id: "a" },
    boardB = { id: "b" },
    editA = { adapter: boardA, layers: [[1]] };
  assert.equal(keymapForBoard(editA, boardA), editA);
  assert.equal(keymapForBoard(editA, boardB), null);
  assert.equal(keymapForBoard(null, boardA), null);

  // A lighting-only profile works on a board without keymap control; a keymap profile does not.
  assert.equal(profileBlockReason({ lighting: {} }, { name: "Light only" }), "");
  assert.equal(profileBlockReason({ lighting: {}, keymap: {} }, profile), "");
  assert.match(profileBlockReason(null, profile), /can't take/);
  assert.match(profileBlockReason({ lighting: {} }, profile), /no keymap control/);

  const { needsApplyConfirmation } = await import("../src/ui/confirmations.js");
  assert.equal(needsApplyConfirmation([{ id: "light", label: "Lighting: Calm" }]), false);
  assert.equal(
    needsApplyConfirmation([
      { id: "light", label: "Lighting: Calm" },
      { id: "km", label: "5 keys" },
    ]),
    true,
  );
  assert.equal(needsApplyConfirmation([{ id: "km", label: "10 keys" }]), true);
  assert.equal(needsApplyConfirmation([{ id: "km", label: "3 keys" }]), false);

  console.log("profiles and pending confirmations passed");
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
