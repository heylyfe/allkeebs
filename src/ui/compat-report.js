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

const RESULT_LABELS = { worked: "Worked", partial: "Partially worked", failed: "Did not work" };

/** The report as text a maintainer can read in an issue. */
export function compatReportMarkdown(report) {
  const lines = [
    "### Keyboard compatibility report",
    "",
    `- Model: ${report.model}`,
    `- USB id: ${report.usb}`,
    `- Result: ${RESULT_LABELS[report.result] || report.result}`,
  ];
  if (report.driver) lines.push(`- Driver: ${report.driver}`);
  if (report.notes) lines.push("", "Notes:", "", report.notes);
  return lines.join("\n");
}

/**
 * A GitHub new-issue link with the report filled in, or "" when the source URL is not a
 * GitHub repository. Nothing is sent until the user presses Submit on GitHub.
 */
export function compatIssueUrl(report, sourceUrl) {
  const base = String(sourceUrl || "")
    .replace(/\.git$/, "")
    .replace(/\/$/, "");
  if (!/^https?:\/\/github\.com\/[^/]+\/[^/]+$/.test(base)) return "";
  const params = new URLSearchParams({
    title: `Compatibility report: ${report.model} (${report.usb})`,
    body: compatReportMarkdown(report),
    labels: "compatibility-report",
  });
  return `${base}/issues/new?${params}`;
}