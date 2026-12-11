// The real key-test page path: the report and the Previous runs rows name the connected
// keyboard, and a switch-matrix read records presses per key.
import "./keytest-page-setup.mjs";
import assert from "node:assert/strict";
import { state } from "../src/ui/state.js";
import {
  applyMatrixRead,
  keyTestHistoryHtml,
  keyTestReportFor,
  resetKeyTest,
  saveKeyTestRun,
} from "../src/ui/pages/keytest.js";

const layout = {
  name: "Test board",
  keys: [
    { i: 0, label: "A" },
    { i: 1, label: "B" },
    { i: 2, label: "C" },
  ],
};

// A connected keyboard on its Key test tab, as pageDevice leaves the state.
state.route = "device";
state.tab = "keytest";
state.cur = { name: "Rainy75" };
resetKeyTest();

// A switch-matrix read through the page's own per-read function.
applyMatrixRead([0, 2], layout);
assert.equal(state.keyTest.count, 2);
assert.deepEqual(state.keyTest.perKey[0], { presses: 1, chatter: 0 });
assert.deepEqual(state.keyTest.perKey[2], { presses: 1, chatter: 0 });
assert.equal(state.keyTest.last, "C");
// A key held across two reads counts as one press.
applyMatrixRead([0, 2], layout);
assert.equal(state.keyTest.count, 2);
assert.equal(state.keyTest.perKey[0].presses, 1);
// Release, then press again.
applyMatrixRead([], layout);
applyMatrixRead([0], layout);
assert.equal(state.keyTest.count, 3);
assert.equal(state.keyTest.perKey[0].presses, 2);

// The report the Copy report button writes names the keyboard, not "Not connected".
const report = keyTestReportFor(layout);
assert.match(report, /^Keyboard: Rainy75$/m);
assert.doesNotMatch(report, /Not connected/);
assert.match(report, /^Keys tested: 2 of 3$/m);
assert.match(report, /^A +2 +0$/m);
assert.match(report, /^C +1 +0$/m);

// "Start over" writes the run-history entry that the page renders.
saveKeyTestRun(layout);
const history = keyTestHistoryHtml();
assert.match(history, /Rainy75/);
assert.doesNotMatch(history, /Not connected/);
assert.match(history, /0 chatter of 3 presses/);

console.log("keytest report passed");
