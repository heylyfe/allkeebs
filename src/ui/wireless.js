// What the connection text means for configuration. Some boards report the real link
// (Wired, Wireless, USB, 2.4 GHz, LIGHTSPEED / Bluetooth). A plain "Connected" is
// unknown, so we never claim wired mode from it. VIA/Vial/QMK boards configure over
// USB HID, so Bluetooth or a 2.4 GHz dongle link usually needs wired mode instead.

function textOf(kb) {
  return `${kb?.connection || ""} ${kb?.connectionDetail || ""}`.toLowerCase();
}

/**
 * Classify a keyboard's connection.
 * Returns { kind, needsWired, title, detail } where kind is
 * "wired" | "wireless" | "unknown" | "demo".
 */
export function wirelessInfo(kb) {
  if (!kb || kb.demo) {
    return {
      kind: "demo",
      needsWired: false,
      title: "Demo board",
      detail: "Simulated. Nothing is sent to a real keyboard.",
    };
  }
  const t = textOf(kb);
  const wireless = /bluetooth|wireless|2\.4\s*ghz|lightspeed|dongle/.test(t);
  const wired = /\bwired\b|\busb\b|cable/.test(t);
  if (wireless && !wired) {
    const how = t.includes("bluetooth")
      ? "Bluetooth"
      : /2\.4|lightspeed/.test(t)
        ? "2.4 GHz"
        : "Wireless";
    return {
      kind: "wireless",
      needsWired: true,
      title: `${how} connection`,
      detail:
        "Keyboards are configured over a cable. Switch to wired USB mode, plug in the cable, " +
        "and connect again. Bluetooth and 2.4 GHz links are for typing, not for settings.",
    };
  }
  if (wired) {
    return {
      kind: "wired",
      needsWired: false,
      title: "Wired connection",
      detail: "This board is connected over a cable, so settings can be written to it.",
    };
  }
  return {
    kind: "unknown",
    needsWired: false,
    title: kb.connection || "Connected",
    detail:
      "The driver did not say whether this link is wired or wireless. If settings do not " +
      "apply, plug the board in with a cable and switch it to wired mode.",
  };
}

/** Short label for the header line: the wireless kind, when we know it. */
export function wirelessLabel(kb) {
  const info = wirelessInfo(kb);
  if (info.kind === "wireless")
    return /bluetooth/i.test(textOf(kb))
      ? "Bluetooth"
      : /2\.4|lightspeed/.test(textOf(kb))
        ? "2.4 GHz"
        : "Wireless";
  if (info.kind === "wired") return "Wired";
  return null;
}
