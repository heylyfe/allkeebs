import assert from "node:assert/strict";

(async () => {
  const { keymapChangeLines } = await import("../src/ui/keymap-diff.js");

  const describe = (code) => ({ label: code === 0 ? "none" : "Key " + code });
  const kb = { keymap: { describe } };
  const keymapEdit = {
    adapter: kb,
    edits: new Map([
      ["0:2", 5],
      ["1:0", 0],
    ]),
    layers: [
      [1, 2, 3],
      [4, 5],
    ],
  };
  const lines = keymapChangeLines(keymapEdit);
  assert.deepEqual(lines, ["Layer 0, key 2: Key 3 → Key 5", "Layer 1, key 0: Key 4 → none"]);

  assert.deepEqual(keymapChangeLines({ edits: new Map() }), []);
  assert.deepEqual(keymapChangeLines(null), []);

  console.log("keymap diff passed");
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
