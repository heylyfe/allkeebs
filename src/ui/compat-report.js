// Anonymized compatibility reports: model + USB id + driver result, with redaction and
// validation. Reports are queued locally so submission works offline.
import { store } from "../devices.js";

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const LONG_TOKEN_RE = /\b[A-Z0-9]{13,}\b/gi;

export function parseUsbId(text) {
  const m = /^\s*([0-9a-fA-F]{1,4})\s*[:]\s*([0-9a-fA-F]{1,4})\s*$/.exec(String(text || ""));
  if (!m) return null;
  return { vid: parseInt(m[1], 16), pid: parseInt(m[2], 16) };
}

export function redactText(text) {
  return String(text || "")
    .replace(EMAIL_RE, "[redacted-email]")
    .replace(LONG_TOKEN_RE, "[redacted-id]");
}

export function buildCompatReport(input) {
  const usb = parseUsbId(input?.usb);
  return {
    model: String(input?.model || "").trim().slice(0, 80),
    usb: usb ? `${usb.vid.toString(16).padStart(4, "0")}:${usb.pid.toString(16).padStart(4, "0")}` : "",
    vid: usb?.vid ?? null,
    pid: usb?.pid ?? null,
    result: ["worked", "partial", "failed"].includes(input?.result) ? input.result : "worked",
    driver: String(input?.driver || "").trim().slice(0, 40),
    notes: redactText(String(input?.notes || "").trim()).slice(0, 500),
    at: new Date().toISOString(),
  };
}

export function validateCompatReport(report) {
  const errors = [];
  if (!report.model) errors.push("Model name is required.");
  if (!report.usb) errors.push("A valid USB id (vendor:product) is required.");
  if (!["worked", "partial", "failed"].includes(report.result)) errors.push("Result must be worked, partial, or failed.");
  return errors;
}

export function queueCompatReport(input) {
  const report = buildCompatReport(input);
  const errors = validateCompatReport(report);
  if (errors.length) return { ok: false, errors, report };
  const list = store.get("compat.reports", []);
  list.push(report);
  store.set("compat.reports", list);
  return { ok: true, errors: [], report };
}

export function listCompatReports() {
  const v = store.get("compat.reports", []);
  return Array.isArray(v) ? v : [];
}