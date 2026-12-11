import assert from "node:assert/strict";
import { RAINY75_STEPS, rainy75GuideHtml } from "../src/ui/guides.js";

// The Rainy75 checklist must cover the four things the guide promises: wired mode, the
// right interface, the VIA JSON, and what to do when detection fails.
assert.ok(Array.isArray(RAINY75_STEPS) && RAINY75_STEPS.length >= 5);
const text = RAINY75_STEPS.join(" ");
assert.match(text, /cable/i);
assert.match(text, /320f:5055/);
assert.match(text, /0xff60/);
assert.match(text, /\.json/i);
assert.match(text, /wired/i);
assert.match(text, /Vial/i);

const html = rainy75GuideHtml();
assert.match(html, /^<ol/);
assert.equal((html.match(/<li>/g) || []).length, RAINY75_STEPS.length);

console.log("Rainy75 setup guide passed");
