// Shared rule for when a pending write needs an explicit confirmation before it touches
// the keyboard: more than one change, or a single change that rewrites more than 5 keys.
export function needsApplyConfirmation(items) {
  return (
    items.length > 1 ||
    items.some((p) => /\d+ keys/.test(p.label) && +p.label.match(/(\d+) keys/)[1] > 5)
  );
}