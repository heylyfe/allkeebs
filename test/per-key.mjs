import assert from "node:assert/strict";

const values = new Map();
globalThis.localStorage = {
  getItem: (k) => values.get(k) ?? null,
  setItem: (k, v) => values.set(k, String(v)),
  removeItem: (k) => values.delete(k),
  get length() {
    return values.size;
  },
  key: (i) => [...values.keys()][i] ?? null,
};

(async () => {
  const { demoAdapter } = await import("../src/devices.js");
  const layoutFor = () => ({
    id: "demo",
    keys: [{ label: "Esc", code: "Escape" }, { label: "A", code: "KeyA" }],
  });
  const kb = demoAdapter(layoutFor);
  const api = kb.lighting.perKey;

  // The editor asks the board how many keys it can colour, and what to call them.
  assert.equal(typeof api.count, "function");
  assert.equal(api.count(), 2);
  assert.equal(api.label(0), "Esc");
  assert.equal(api.label(1), "A");
  assert.equal(typeof kb.lighting.setPerKey, "function");

  // Writing colours keeps them for the demo board, and sends nothing anywhere.
  values.clear();
  await kb.lighting.setPerKey({ 0: "#ff0000", 1: "#00ff00" });
  assert.deepEqual(values.get("allkeebs.demo.perKey"), JSON.stringify({ 0: "#ff0000", 1: "#00ff00" }));

  console.log("per-key lighting passed");
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
