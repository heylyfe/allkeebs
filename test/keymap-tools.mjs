import assert from "node:assert/strict";
import {
  KC_NO,
  KC_TRNS,
  keymapBatch,
  mergedLayer,
  pasteLayerEdits,
  searchKeycodes,
  starterLayer,
  undoBatch,
} from "../src/ui/keymap-tools.js";

const keys = (...labels) => labels.map((label) => ({ label }));

// Copying a layer includes the pending edits.
assert.deepEqual(mergedLayer([[1, 2, 3]], new Map([["0:1", 9]]), 0), [1, 9, 3]);
assert.deepEqual(mergedLayer(null, new Map(), 0), []);

// Pasting only queues keys that differ from the target layer.
const pasted = pasteLayerEdits(2, [5, 6], [5, 0]);
assert.deepEqual([...pasted], [["2:1", 6]]);
assert.deepEqual([...pasteLayerEdits(0, null, [])], []);

// Media starter: F1–F7 become real media keycodes, the rest stays transparent.
const fn = keys("Esc", "F1", "F2", "F3", "F4", "F5", "F6", "F7", "A");
const media = starterLayer("media", fn);
assert.deepEqual(
  [1, 2, 3, 4, 5, 6, 7].map((i) => media.get(i)),
  [168, 170, 169, 172, 174, 171, 173],
);
assert.equal(media.get(0), KC_TRNS);
assert.equal(media.get(8), KC_TRNS);

// A board without F keys gets media keys on the top-row digits instead.
const digits = keys("1", "2", "3", "4", "5", "6", "7");
const mediaDigits = starterLayer("media", digits);
assert.equal(mediaDigits.get(0), 168);
assert.equal(mediaDigits.get(6), 173);

// Numpad starter: the right hand becomes keypad keys; operators work too.
const letters = keys("U", "I", "O", "J", "K", "L", "M", ",", ".", "Space", "/");
const numpad = starterLayer("numpad", letters);
assert.deepEqual(
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => numpad.get(i)),
  [89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 84],
);

// A keyboard without those letters falls back to the digits 1–0.
const numpadDigits = starterLayer("numpad", keys("7", "8", "9", "4", "5", "6", "1", "2", "3", "0"));
assert.deepEqual(
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => numpadDigits.get(i)),
  [89, 90, 91, 92, 93, 94, 95, 96, 97, 98],
);

// The other starters keep their promised shape.
assert.deepEqual(
  [...starterLayer("blank", keys("A", "B"))],
  [
    [0, KC_NO],
    [1, KC_NO],
  ],
);
assert.deepEqual(
  [...starterLayer("transparent", keys("A", "B"))],
  [
    [0, KC_TRNS],
    [1, KC_TRNS],
  ],
);
const gaming = starterLayer("gaming", keys("Win", "A"));
assert.equal(gaming.get(0), KC_NO);
assert.equal(gaming.get(1), KC_TRNS);

// Keycode search looks at the label and the title.
const groups = [{ keycodes: [1, 2] }, { keycodes: [3, 4] }];
const describe = (code) => ({ label: ["none", "Vol+", "Mute", "Play"][code] || "", title: "" });
assert.deepEqual(searchKeycodes(groups, "vol", describe), [1]);
assert.deepEqual(searchKeycodes(groups, "play", describe), [3]);
assert.deepEqual(searchKeycodes(groups, "", describe), []);

// Undo batches keep the old code for each written key.
const batch = keymapBatch(
  new Map([
    ["0:1", 9],
    ["1:0", 0],
  ]),
  [[7, 8], [2]],
);
assert.deepEqual(batch, [
  { layer: 0, key: 1, before: 8, code: 9 },
  { layer: 1, key: 0, before: 2, code: 0 },
]);
assert.deepEqual(
  [...undoBatch(batch)],
  [
    ["0:1", 8],
    ["1:0", 2],
  ],
);
assert.deepEqual([...undoBatch([{ layer: 0, key: 1, before: undefined }])], []);

console.log("keymap tools passed");
