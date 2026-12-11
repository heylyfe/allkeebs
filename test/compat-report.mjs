import assert from "node:assert/strict";

const values = new Map();
globalThis.localStorage = {
  getItem: (k) => values.get(k) ?? null,
  setItem: (k, v) => values.set(k, String(v)),
  removeItem: (k) => values.delete(k),
};

(async () => {
  const {
    parseUsbId,
    buildCompatReport,
    validateCompatReport,
    queueCompatReport,
    redactText,
    compatReportMarkdown,
    compatIssueUrl,
  } = await import("../src/ui/compat-report.js");

  assert.deepEqual(parseUsbId("320f:5055"), { vid: 0x320f, pid: 0x5055 });
  assert.equal(parseUsbId("nope"), null);

  const report = buildCompatReport({
    model: "Rainy75",
    usb: "320f:5055",
    result: "worked",
    driver: "Logitech",
    notes: "email me at a@b.com serial ABCDEFGHIJKLMN",
  });
  assert.equal(report.model, "Rainy75");
  assert.equal(report.usb, "320f:5055");
  assert.equal(report.result, "worked");
  assert.equal(report.driver, "Logitech");
  assert.match(report.notes, /\[redacted-email\]/);
  assert.match(report.notes, /\[redacted-id\]/);

  assert.deepEqual(validateCompatReport({ model: "", usb: "", result: "x" }).length, 3);

  values.clear();
  const q = queueCompatReport({ model: "X", usb: "320f:5055", result: "worked", notes: "" });
  assert.equal(q.ok, true);

  // redactText standalone
  assert.equal(redactText("hi a@b.com"), "hi [redacted-email]");

  // The report as issue text, and a GitHub link that carries it.
  const md = compatReportMarkdown(report);
  assert.match(md, /Rainy75/);
  assert.match(md, /320f:5055/);
  assert.match(md, /Worked/);
  assert.match(md, /- Driver: Logitech/);
  const url = compatIssueUrl(report, "https://github.com/heylyfe/allkeebs");
  assert.match(url, /^https:\/\/github\.com\/heylyfe\/allkeebs\/issues\/new\?/);
  assert.match(url, /title=Compatibility\+report/);
  assert.match(url, /320f%3A5055/);
  assert.equal(compatIssueUrl(report, "https://example.com/board"), "");
  assert.equal(compatIssueUrl(report, ""), "");

  console.log("compat report passed");
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
