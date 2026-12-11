// Pure helpers behind the key-test report and run history. The page passes the connected
// keyboard and the test state, so both the report and the matrix path are easy to test.

/** The keyboard named in the report: the connected one, or "Not connected". */
export function keyTestBoardName(cur) {
  return cur?.name || "Not connected";
}

/** Count one press of a key found on the layout, and its chatter. */
export function recordKeyTestPress(test, index, warn = false) {
  test.tested.add(index);
  test.perKey = test.perKey || {};
  const stat = test.perKey[index] || (test.perKey[index] = { presses: 0, chatter: 0 });
  stat.presses++;
  if (warn) stat.chatter++;
}

/**
 * Apply one switch-matrix read. Keys that were not held on the previous read count as a
 * press, so a held key is not counted again. Matrix reads cannot see chatter.
 */
export function recordMatrixPresses(test, pressed, labelFor) {
  test.perKey = test.perKey || {};
  const held = test.mdown || new Set();
  for (const i of pressed) {
    if (held.has(i)) continue;
    test.tested.add(i);
    test.count++;
    test.last = labelFor(i);
    const stat = test.perKey[i] || (test.perKey[i] = { presses: 0, chatter: 0 });
    stat.presses++;
  }
  test.mdown = new Set(pressed);
}

/** Plain-text report of the run, for pasting into a support or warranty ticket. */
export function keyTestReportText({ board, layout, test }) {
  const lines = [
    "allkeebs key test report",
    `Keyboard: ${board}`,
    `Layout: ${layout?.name || "unknown"}`,
    `Keys tested: ${test.tested.size} of ${layout?.keys.length ?? 0}`,
    `Presses: ${test.count}`,
    `Chatter: ${test.chatter}`,
    "",
    "Key            Presses  Chatter",
  ];
  for (const k of layout?.keys ?? []) {
    const s = test.perKey?.[k.i];
    if (!s) continue;
    lines.push(
      `${String(k.label || k.code || k.i).padEnd(14)} ${String(s.presses).padEnd(8)} ${s.chatter}`,
    );
  }
  if (test.outside.size) lines.push("", `Not on this layout: ${[...test.outside].join(", ")}`);
  return lines.join("\n");
}

/** One entry for the run history, or null when the run had no presses. */
export function keyTestRunSummary({ board, layout, test, at }) {
  if (!test.count) return null;
  return {
    at,
    board,
    layout: layout?.name || "unknown",
    presses: test.count,
    chatter: test.chatter,
  };
}
