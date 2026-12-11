// Compatibility reports: an anonymized report a user can copy or open as a GitHub issue.
// Only the model name, USB id, brand/driver and which features worked are included.
// No serial number, no profile data, no typed keys.

import { hex4 } from "../devices.js";

const trim = (s, n) => {
  const t = String(s ?? "").trim();
  return t.length > n ? t.slice(0, n) : t;
};

/** Lines for a report about one keyboard. `kb` is the adapter shape from devices.js. */
export function compatReportLines(kb, worked, note = "") {
  const features = [
    ["Lighting", kb?.lighting],
    ["Keymap", kb?.keymap],
    ["Macros", kb?.macros],
    ["Switch matrix test", kb?.matrix],
  ];
  const status = (label, adapter) => {
    if (!kb) return "not connected";
    const w = worked?.[label];
    return adapter && w === true
      ? "works"
      : adapter && w === false
        ? "does not work"
        : adapter
          ? "present"
          : "not available";
  };
  const lines = [
    "Keyboard compatibility report",
    "",
    `Model: ${trim(kb?.name || deviceName(kb), 80) || "Unknown"}`,
    `USB id: ${kb && Number.isInteger(kb.vid) ? `${hex4(kb.vid)}:${hex4(kb.pid)}` : "unknown"}`,
    `Brand / driver: ${trim(kb?.brand || "unknown", 60)}`,
    `Connection: ${trim(kb?.connection || "unknown", 60)}${kb?.connectionDetail ? ` (${trim(kb.connectionDetail, 60)})` : ""}`,
    "",
    "Results:",
    ...features.map(([label, adapter]) => `- ${label}: ${status(label, adapter)}`),
  ];
  const cleanNote = trim(note, 500).replace(/\s+/g, " ");
  if (cleanNote) lines.push("", `Note: ${cleanNote}`);
  lines.push("", "Sent by the user from allkeebs. No serial number or personal data is included.");
  return lines;
}

function deviceName(kb) {
  return kb?.device?.productName || "";
}

export function compatReportText(kb, worked, note = "") {
  return compatReportLines(kb, worked, note).join("\n");
}

/** GitHub new-issue URL with the report filled in. `sourceUrl` is the repo root, or "" without one. */
export function compatIssueUrl(sourceUrl, kb, worked, note = "") {
  const repo = String(sourceUrl || "").replace(/\/$/, "");
  if (!repo) return null;
  const title = encodeURIComponent(
    `Compatibility: ${trim(kb?.name || "unknown keyboard", 80)}${kb && Number.isInteger(kb.vid) ? ` (${hex4(kb.vid)}:${hex4(kb.pid)})` : ""}`,
  );
  const body = encodeURIComponent(compatReportText(kb, worked, note));
  return `${repo}/issues/new?title=${title}&body=${body}`;
}
