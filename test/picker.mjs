// The device picker: it must offer every keyboard in the database by USB id, so a board whose
// collections don't look like a keyboard still appears, and "any device" must clear the filters.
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
import { pickKeyboards } from "../src/devices.js";
import { setTransport } from "../src/hid/transport.js";

const check = (label, ok) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${label}`);
  if (!ok) process.exitCode = 1;
};

let asked = null;
setTransport({
  name: "fake",
  support: () => "ok",
  request: async (filters) => {
    asked = filters;
    return [];
  },
  granted: async () => [],
  on: () => () => {},
});

const has = (vendorId, productId, usagePage, usage) =>
  asked.some(
    (f) =>
      f.vendorId === vendorId &&
      f.productId === productId &&
      f.usagePage === usagePage &&
      f.usage === usage,
  );

(async () => {
  // A normal pick: the driver collections, the generic keyboard collections and the database.
  await pickKeyboards(false);
  check("filters were sent", Array.isArray(asked) && asked.length > 1000);
  check(
    "a database keyboard is offered by USB id (Rainy 75, 0x320f:0x5055)",
    asked.some((f) => f.vendorId === 0x320f && f.productId === 0x5055),
  );
  check(
    "the VIA settings collection is offered",
    has(undefined, undefined, 0xff60, 0x61) || asked.some((f) => f.usagePage === 0xff60),
  );
  check(
    "a plain keyboard collection is offered",
    asked.some((f) => f.usagePage === 0x01 && f.usage === 0x06),
  );
  check(
    "no duplicate filters",
    new Set(asked.map((f) => [f.vendorId, f.productId, f.usagePage, f.usage].join(":"))).size ===
      asked.length,
  );
  check(
    "every filter is valid (usage needs a usage page, product needs a vendor)",
    asked.every(
      (f) =>
        (f.usage == null || f.usagePage != null) && (f.productId == null || f.vendorId != null),
    ),
  );

  // The escape hatch for a keyboard the database doesn't know: every HID device.
  asked = null;
  await pickKeyboards(true);
  check("any device sends no filters", Array.isArray(asked) && asked.length === 0);
})();
