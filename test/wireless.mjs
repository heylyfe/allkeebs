import assert from "node:assert/strict";

const values = new Map();
globalThis.localStorage = {
  getItem: (k) => values.get(k) ?? null,
  setItem: (k, v) => values.set(k, String(v)),
  removeItem: (k) => values.delete(k),
};

(async () => {
  const {
    isWireless,
    wirelessStatus,
    wirelessSignals,
    dismissWireless,
    wirelessDismissed,
    restoreWirelessHint,
  } = await import("../src/ui/wireless.js");

  assert.equal(isWireless({ connection: "WebHID (wired)" }), false);
  assert.equal(isWireless({ connection: "Bluetooth" }), true);
  assert.equal(isWireless({ connection: "2.4 GHz wireless" }), true);
  assert.equal(isWireless({ name: "Foo Wireless" }), true);
  assert.equal(isWireless({ connectionDetail: "RF link" }), true);

  // The connection text is a strong signal; a model name is a weak one.
  assert.deepEqual(wirelessSignals({ connection: "Bluetooth" }), {
    wireless: true,
    confidence: "high",
  });
  assert.equal(wirelessStatus({ connection: "Bluetooth" }).confidence, "high");
  assert.match(wirelessStatus({ connection: "Bluetooth" }).message, /wired/i);

  assert.deepEqual(wirelessSignals({ name: "Wireless 75" }), {
    wireless: true,
    confidence: "low",
  });
  assert.match(wirelessStatus({ name: "Wireless 75" }).message, /cable/i);

  // A wired connection wins over a name that sounds wireless.
  assert.equal(wirelessStatus({ connection: "USB", name: "Wireless 75" }).wireless, false);
  assert.equal(wirelessStatus({ connection: "USB" }).wireless, false);

  // The user can say a keyboard is wired, for that keyboard only.
  values.clear();
  const kb = { key: "320f:5055", name: "Rainy 75" };
  assert.equal(wirelessDismissed(kb), false);
  assert.equal(wirelessStatus({ ...kb, name: "Rainy75 Wireless" }).message.length > 0, true);
  dismissWireless(kb);
  assert.equal(wirelessDismissed(kb), true);
  assert.equal(wirelessStatus({ ...kb, connection: "Bluetooth" }).dismissed, true);
  assert.equal(wirelessStatus({ ...kb, connection: "Bluetooth" }).message, "");
  assert.equal(wirelessStatus({ ...kb, name: "Other board", connection: "Bluetooth" }).message, "");
  restoreWirelessHint(kb);
  assert.equal(wirelessDismissed(kb), false);

  console.log("wireless status passed");
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
