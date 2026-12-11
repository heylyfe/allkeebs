// Key-test report and run history: they name the connected keyboard, and switch-matrix
// presses are counted per key.
import assert from "node:assert/strict";
import {
  keyTestBoardName,
  keyTestReportText,
  keyTestRunSummary,
  recordMatrixPresses,
} from "../src/ui/keytest-report.js";

const layout = {
  name: "Test board",
  keys: [
    { i: 0, label: "A" },
    { i: 1, label: "B" },
    { i: 2, label: "C" },
  ],
};

function newTest() {
  return {
    down: new Set(),
    mdown: new Set(),
    tested: new Set(),
    events: [],
    count: 0,
    chatter: 0,
    lastUp: {},
    outside: new Set(),
    perKey: {},
    last: null,
  };
}

// 1. A connected keyboard is named in the report and in the run history.
const connected = { name: "Rainy75" };
assert.equal(keyTestBoardName(connected), "Rainy75");
assert.equal(keyTestBoardName(null), "Not connected");

const test = newTest();
test.count = 3;
test.chatter = 1;
test.tested.add(0);
test.perKey[0] = { presses: 2, chatter: 1 };
test.perKey[1] = { presses: 1, chatter: 0 };
const report = keyTestReportText({ board: keyTestBoardName(connected), layout, test });
assert.match(report, /^Keyboard: Rainy75$/m);
assert.doesNotMatch(report, /Not connected/);
assert.match(report, /^A +2 +1$/m);
const run = keyTestRunSummary({ board: keyTestBoardName(connected), layout, test, at: 1234 });
assert.equal(run.board, "Rainy75");
assert.equal(run.presses, 3);
assert.equal(run.chatter, 1);
assert.equal(keyTestRunSummary({ board: "Rainy75", layout, test: newTest(), at: 1 }), null);

// 2. Switch-matrix presses are recorded per key.
const matrixTest = newTest();
const label = (i) => layout.keys[i].label;
recordMatrixPresses(matrixTest, [0, 2], label);
assert.equal(matrixTest.count, 2);
assert.deepEqual(matrixTest.perKey[0], { presses: 1, chatter: 0 });
assert.deepEqual(matrixTest.perKey[2], { presses: 1, chatter: 0 });
assert.equal(matrixTest.last, "C");
// A key held across two reads counts as one press.
recordMatrixPresses(matrixTest, [0, 2], label);
assert.equal(matrixTest.count, 2);
assert.equal(matrixTest.perKey[0].presses, 1);
// Release, then press again.
recordMatrixPresses(matrixTest, [], label);
recordMatrixPresses(matrixTest, [0], label);
assert.equal(matrixTest.count, 3);
assert.equal(matrixTest.perKey[0].presses, 2);

const matrixReport = keyTestReportText({
  board: keyTestBoardName(connected),
  layout,
  test: matrixTest,
});
assert.match(matrixReport, /^Keys tested: 2 of 3$/m);
assert.match(matrixReport, /^A +2 +0$/m);
assert.match(matrixReport, /^C +1 +0$/m);

console.log("keytest report passed");
