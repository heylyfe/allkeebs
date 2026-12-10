// Detect keyboards connected over Bluetooth or 2.4 GHz, which need wired mode for config.
// The connection text from the driver is a strong signal. A model name is a weak one, so a
// wired board called "Wireless 75" is not nagged, and the user can say it is wired.
import { store } from "../devices.js";

const WIRELESS_RE =
  /bluetooth|\bble\b|2\.4\s?ghz|2\.4g(?:hz)?\b|dongle|\brf\b|\bwireless\b|\bwi-fi\b|\bwifi\b/i;
const WIRED_RE = /\busb\b|\bcable\b|\bwired\b|webhid/i;

/** Where the wireless hint came from: the connection (strong) or only the name (weak). */
export function wirelessSignals(kb) {
  const connection = `${kb?.connection || ""} ${kb?.connectionDetail || ""}`.trim();
  const name = String(kb?.name || "");
  if (WIRELESS_RE.test(connection)) return { wireless: true, confidence: "high" };
  if (WIRED_RE.test(connection)) return { wireless: false, confidence: "none" };
  if (WIRELESS_RE.test(name)) return { wireless: true, confidence: "low" };
  return { wireless: false, confidence: "none" };
}

const wiredKey = (kb) => "wired." + (kb?.key || kb?.id || "board");

/** True when the user said this keyboard is wired, for this keyboard. */
export function wirelessDismissed(kb) {
  return store.get(wiredKey(kb), false) === true;
}

/** Remember that the user says this keyboard is wired, so the hint stays away. */
export function dismissWireless(kb) {
  store.set(wiredKey(kb), true);
}

/** Forget that, so the hint can come back on the next connect. */
export function restoreWirelessHint(kb) {
  store.remove(wiredKey(kb));
}

/** Kept for callers that only need a yes or no. */
export function isWireless(kb) {
  return wirelessSignals(kb).wireless;
}

export function wirelessStatus(kb, { dismissed = wirelessDismissed(kb) } = {}) {
  const s = wirelessSignals(kb);
  if (!s.wireless) return { wireless: false, confidence: "none", dismissed: false, message: "" };
  if (dismissed) return { wireless: true, confidence: s.confidence, dismissed: true, message: "" };
  const message =
    s.confidence === "high"
      ? "This keyboard reports a Bluetooth or 2.4 GHz link. Switch it to wired (cable) mode before changing keymaps, lighting or macros."
      : "The name suggests a wireless model. If it is connected with a cable, say so below. If it uses Bluetooth or a 2.4 GHz dongle, switch to wired mode before changing keymaps, lighting or macros.";
  return { wireless: true, confidence: s.confidence, dismissed: false, message };
}
