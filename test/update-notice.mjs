import assert from "node:assert/strict";

(async () => {
  const { isNewer } = await import("../src/ui/update-notice.js");
  assert.equal(isNewer("1.4.1", "1.4.0"), true);
  assert.equal(isNewer("1.4.0", "1.4.0"), false);
  assert.equal(isNewer("1.3.9", "1.4.0"), false);
  console.log("update notice passed");
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});