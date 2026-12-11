// What a custom VIA definition unlocks, and a Before/after list for a pending change.
// Both are plain data here so the pages and the tests read the same words.

/** One row per feature a definition either unlocks or does not. */
export function definitionFeatures(def, { menusExpandable = true } = {}) {
  const keyCount = Array.isArray(def?.keys) ? def.keys.length : 0;
  const matrix = def?.matrix || {};
  const rows = [];
  if (keyCount > 0) {
    rows.push({
      title: "Exact layout",
      on: true,
      detail: `${keyCount} keys, from a ${matrix.rows} × ${matrix.cols} matrix`,
    });
  } else {
    rows.push({
      title: "Exact layout",
      on: false,
      detail: "No keys in this definition, so the layout stays a guess",
    });
  }
  const labels = Array.isArray(def?.labels) ? def.labels.filter(Boolean) : [];
  rows.push(
    labels.length
      ? {
          title: "Layout options",
          on: true,
          detail: `${labels.length} ${labels.length === 1 ? "switch" : "switches"} you can flip on the Overview tab`,
        }
      : {
          title: "Layout options",
          on: false,
          detail: "This definition has no switchable layout options",
        },
  );
  const menus = Array.isArray(def?.menus) ? def.menus : [];
  rows.push(
    menusExpandable && menus.length
      ? {
          title: "Lighting settings",
          on: true,
          detail: `${menus.length} lighting ${menus.length === 1 ? "menu" : "menus"} from this definition, on the Lighting tab`,
        }
      : {
          title: "Lighting settings",
          on: false,
          detail:
            "No lighting menus in this definition. A VIA board still gets the standard VIA effects",
        },
  );
  const custom = Array.isArray(def?.customKeycodes) ? def.customKeycodes.length : 0;
  rows.push(
    custom
      ? {
          title: "Board keycodes",
          on: true,
          detail: `${custom} maker keycodes appear in the Keymap tab`,
        }
      : { title: "Board keycodes", on: false, detail: "No maker keycodes in this definition" },
  );
  const vpid = def?.vendorProductId;
  rows.push(
    Number.isInteger(vpid) && vpid > 0
      ? {
          title: "Saved for this USB id",
          on: true,
          detail: "It loads by itself when this keyboard connects",
        }
      : {
          title: "Saved for this USB id",
          on: false,
          detail:
            "This definition has no USB id. Connect the matching board and pick it above so it can be saved",
        },
  );
  return rows;
}

/**
 * The exact lines a bulk Apply will write, one line per change.
 * `changes` is a list of { label, before, after } strings.
 */
export function applyPreviewLines(changes) {
  if (!changes?.length) return ["Nothing to write. No changes are waiting."];
  return [
    ...changes.map((c) => `${c.label}: ${c.before} → ${c.after}`),
    `${changes.length} ${changes.length === 1 ? "change" : "changes"} will be written to the keyboard.`,
  ];
}
