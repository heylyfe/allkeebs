import assert from "node:assert/strict";
import { lightingLines, perKeyPreviewLines, profileKeymapLines } from "../src/ui/preview-lines.js";

const fields = ["h", "s", "br", "speed", "fw"];
const before = { id: "calm", name: "Calm", h: 1, s: 2, br: 3, speed: 4, fw: null };
const after = { ...before, h: 10 };

// A tweak to the current profile shows each changed field, old value → new value.
assert.deepEqual(lightingLines(before, after, fields), ["Hue: 1 → 10"]);

// Switching profiles names both, then lists the values that will be written.
const other = { id: "wave", name: "Wave", h: 20, s: 30, br: 40, speed: 50, fw: "Wave" };
assert.deepEqual(lightingLines(before, other, fields), [
  "Profile: Calm → Wave",
  "Hue: 20",
  "Saturation: 30",
  "Brightness: 40",
  "Speed: 50",
  "Effect: Wave",
]);
assert.deepEqual(lightingLines(null, after, fields), []);

// Per-key zones are named, with a short list and a count.
assert.deepEqual(
  perKeyPreviewLines({ 0: "#ff0000", 1: "#00ff00" }, (i) => ["Esc", "A"][i]),
  ["Per-key: 2 zones — Esc #ff0000, A #00ff00"],
);
assert.deepEqual(
  perKeyPreviewLines({ 0: "#ff0000", 1: "#00ff00" }, (i) => ["Esc", "A"][i], { 0: "#000000" }),
  ["Per-key: 2 zones — Esc #000000 → #ff0000, A no colour → #00ff00"],
);
const many = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i, "#ffffff"]));
assert.match(perKeyPreviewLines(many)[0], /Per-key: 10 zones/);
assert.match(perKeyPreviewLines(many)[0], /\+2 more/);
assert.match(perKeyPreviewLines({ 0: "#ff0000" }, null, { 0: "#ff0000" })[0], /1 zone —/);
assert.match(perKeyPreviewLines({ 0: "#ff0000" }, null, { 0: "#ff0000" })[0], /unchanged/);
assert.deepEqual(perKeyPreviewLines({}), []);

// Saved-profile key changes use the keyboard's own keycode names.
const lines = profileKeymapLines([{ layer: 0, key: 1, before: 3, code: 5 }], (code) => ({
  label: ["none", "A", "B", "C", "D", "E"][code],
}));
assert.deepEqual(lines, ["Layer 0, key 1: C → E"]);
assert.deepEqual(
  profileKeymapLines(null, () => ({ label: "" })),
  [],
);

console.log("preview lines passed");
