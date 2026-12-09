import assert from "node:assert/strict";

(async () => {
  const { isWireless, wirelessStatus } = await import("../src/ui/wireless.js");

  assert.equal(isWireless({ connection: "WebHID (wired)" }), false);
  assert.equal(isWireless({ connection: "Bluetooth" }), true);
  assert.equal(isWireless({ connection: "2.4 GHz wireless" }), true);
  assert.equal(isWireless({ name: "Foo Wireless" }), true);
  assert.equal(isWireless({ connectionDetail: "RF link" }), true);

  const s = wirelessStatus({ connection: "Bluetooth" });
  assert.equal(s.wireless, true);
  assert.match(s.message, /wired/i);
  assert.equal(wirelessStatus({ connection: "USB" }).wireless, false);

  console.log("wireless status passed");
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});