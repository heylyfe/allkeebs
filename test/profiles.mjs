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
  const { readBoardProfiles, writeBoardProfiles, boardProfileKey } = await import(
    "../src/ui/board-profiles.js"
  );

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