// Readable lines for the pending-changes Preview. They say exactly what Apply will write,
// including saved-profile key changes and per-key colours.

const FIELD_NAMES = { h: "Hue", s: "Saturation", br: "Brightness", speed: "Speed", fw: "Effect" };

const valueOf = (field, value) => {
  if (field === "fw") return value == null ? "closest match" : String(value);
  return value == null ? "–" : String(value);
};

/** What changes between the profile before the click and the profile about to be written. */
export function lightingLines(before, after, fields) {
  if (!before || !after) return [];
  const out = [];
  if (before.id !== after.id)
    out.push(`Profile: ${before.name || before.id} → ${after.name || after.id}`);
  for (const field of fields || []) {
    const oldValue = before[field],
      newValue = after[field];
    if (before.id === after.id && oldValue === newValue) continue;
    out.push(
      before.id === after.id
        ? `${FIELD_NAMES[field] || field}: ${valueOf(field, oldValue)} → ${valueOf(field, newValue)}`
        : `${FIELD_NAMES[field] || field}: ${valueOf(field, newValue)}`,
    );
  }
  return out;
}

/**
 * One line naming the zones and colours a per-key apply will send. With `before`, each zone
 * shows its old colour first, so the line is a real before → after comparison.
 */
export function perKeyPreviewLines(colors, labelFor, before) {
  const entries = Object.entries(colors || {})
    .filter(([i]) => Number.isInteger(+i))
    .sort(([a], [b]) => +a - +b);
  if (!entries.length) return [];
  const shown = entries
    .slice(0, 8)
    .map(([i, hex]) => {
      const name = labelFor ? labelFor(+i) : "Zone " + (+i + 1);
      if (!before) return `${name} ${hex}`;
      const old = before[i];
      if (old === hex) return `${name} ${hex} (unchanged)`;
      return `${name} ${old || "no colour"} → ${hex}`;
    })
    .join(", ");
  const more = entries.length > 8 ? `, +${entries.length - 8} more` : "";
  const noun = entries.length === 1 ? "zone" : "zones";
  return [`Per-key: ${entries.length} ${noun} — ${shown}${more}`];
}

/** The keys a saved profile would change, in the same shape as the pending keymap diff. */
export function profileKeymapLines(changes, describe) {
  return (changes || []).map((c) => {
    const before = c.before == null ? "none" : describe(c.before)?.label || "none";
    const after = c.code == null ? "none" : describe(c.code)?.label || "none";
    return `Layer ${c.layer}, key ${c.key}: ${before} → ${after}`;
  });
}
