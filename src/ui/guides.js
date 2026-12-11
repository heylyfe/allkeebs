// Keyboard-specific setup checklists. Kept as data, so the Supported page and the tests read
// the same steps.

export const RAINY75_STEPS = [
  "Plug the Rainy75 in with a cable. Wireless mode can hide the settings interface.",
  "Open allkeebs in Chrome or Edge and click Connect keyboard, then pick the entry whose USB id is 320f:5055.",
  'If only a typing entry appears, click "Show every HID device" and pick the VIA interface (usage page 0xff60).',
  "Load its VIA definition: the built-in database has it; if not, paste the maker's .json on the Keyboards page.",
  "If it isn't detected, switch the board to wired mode, close VIA or the vendor app, and try again.",
  "For a Vial build, the layout is read from the board itself, so no file is needed.",
];

export function rainy75GuideHtml() {
  return `<ol class="sub" style="margin:0;padding-left:18px;line-height:1.7">${RAINY75_STEPS.map(
    (step) => `<li>${step}</li>`,
  ).join("")}</ol>`;
}
