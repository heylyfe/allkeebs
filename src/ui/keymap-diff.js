// Build a readable before -> after list for pending keymap changes.
export function keymapChangeLines(keymapEdit) {
  if (!keymapEdit?.edits?.size) return [];
  const kb = keymapEdit.adapter;
  const out = [];
  for (const [key, code] of [...keymapEdit.edits]) {
    const [l, i] = key.split(":").map(Number);
    const before = keymapEdit.layers?.[l]?.[i];
    const beforeLabel = before == null ? "none" : kb.keymap.describe(before).label || "none";
    const afterLabel = kb.keymap.describe(code).label || "none";
    out.push(`Layer ${l}, key ${i}: ${beforeLabel} → ${afterLabel}`);
  }
  return out;
}