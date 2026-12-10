// Simple in-app update notice. The website reads version.json next to the page. The desktop
// app also asks GitHub Releases, so the notice has the real installer size and date.
import { SOURCE_URL, VERSION, onDesktop } from "./dom.js";

export function isNewer(a, b) {
  const pa = String(a).split(".").map((x) => parseInt(x, 10) || 0);
  const pb = String(b).split(".").map((x) => parseInt(x, 10) || 0);
  const n = Math.max(pa.length, pb.length);
  for (let i = 0; i < n; i++) {
    const x = pa[i] || 0,
      y = pb[i] || 0;
    if (x !== y) return x > y;
  }
  return false;
}

/** "owner/repo" from a GitHub URL, or "" for anything else. */
export function repoFromSource(sourceUrl) {
  const m = /^https?:\/\/github\.com\/([^/]+)\/([^/#?]+?)(?:\.git)?\/?$/.exec(
    String(sourceUrl || "").trim(),
  );
  return m ? `${m[1]}/${m[2]}` : "";
}

export function releaseApiUrl(sourceUrl) {
  const repo = repoFromSource(sourceUrl);
  return repo ? `https://api.github.com/repos/${repo}/releases/latest` : "";
}

export function formatBytes(n) {
  const v = Number(n);
  if (!Number.isFinite(v) || v <= 0) return "";
  if (v < 1024 * 1024) return `${Math.round(v / 1024)} KB`;
  return `${(v / (1024 * 1024)).toFixed(1)} MB`;
}

/** The installer a reader on this platform wants, when the release names one. */
export function pickAsset(assets, platform) {
  const list = Array.isArray(assets) ? assets : [];
  let tests;
  if (platform === "win32") tests = [/setup\.exe$/i, /\.msi$/i];
  else if (platform === "darwin") tests = [/\.dmg$/i];
  else if (platform === "linux") tests = [/\.appimage$/i, /\.deb$/i];
  else return null;
  for (const re of tests) {
    const hit = list.find((a) => re.test(a?.name || ""));
    if (hit) return hit;
  }
  return null;
}

/** "win32", "darwin" or "linux" from navigator.platform or userAgentData.platform. */
export function platformOf(text) {
  const p = String(text || "").toLowerCase();
  if (p.includes("win")) return "win32";
  if (p.includes("mac")) return "darwin";
  return "linux";
}

/** Read either a GitHub release or a version.json manifest into one shape. */
export function releaseInfo(json, platform) {
  if (!json || typeof json !== "object") return null;
  const tag = json.tag_name || json.version;
  const version = String(tag || "").replace(/^v/, "");
  if (!version) return null;
  const assets = Array.isArray(json.assets)
    ? json.assets.map((a) => ({ name: a?.name || "", size: a?.size || 0, url: a?.browser_download_url || "" }))
    : [];
  const asset = pickAsset(assets, platform);
  return {
    version,
    published: json.published_at || "",
    notesUrl: json.html_url || json.releaseNotes || "",
    notes: typeof json.body === "string" ? json.body.slice(0, 400) : "",
    asset,
    downloadUrl: asset?.url || json.html_url || "",
  };
}

function showNotice(info) {
  if (!info?.version || !isNewer(info.version, VERSION)) return;
  if (localStorage.getItem("allkeebs.dismissedUpdate") === info.version) return;
  const banner = document.createElement("div");
  banner.className = "notice";
  banner.style.position = "fixed";
  banner.style.bottom = "12px";
  banner.style.right = "12px";
  banner.style.zIndex = "9999";
  const size = info.asset?.size ? ` · ${formatBytes(info.asset.size)}` : "";
  document.body.appendChild(banner);
  const dismiss = () => {
    localStorage.setItem("allkeebs.dismissedUpdate", info.version);
    banner.remove();
  };
  if (onDesktop()) {
    // The desktop webview has no new-window handling, so a plain link would replace the app.
    // Show the address itself, ready to copy into a browser.
    const url = info.downloadUrl || info.notesUrl;
    banner.innerHTML =
      `<span>New version ${escapeHtml(info.version)} is available${size}.</span> ` +
      (url
        ? `<div class="sub mono" style="user-select:all;overflow-wrap:anywhere;max-width:52ch">${escapeHtml(url)}</div>`
        : "") +
      (url ? `<button class="btn ghost sm" id="upCopy">Copy link</button> ` : "") +
      `<button class="btn ghost sm" id="upDismiss">Dismiss</button>`;
    const copy = banner.querySelector("#upCopy");
    if (copy)
      copy.onclick = async () => {
        try {
          await navigator.clipboard.writeText(url);
          copy.textContent = "Copied";
        } catch {
          copy.textContent = "Select the link and copy it";
        }
      };
  } else {
    const link = info.downloadUrl
      ? ` <a href="${info.downloadUrl}" target="_blank" rel="noreferrer">Download${size}</a>`
      : "";
    const notes = info.notesUrl
      ? ` <a href="${info.notesUrl}" target="_blank" rel="noreferrer">Release notes</a>`
      : "";
    banner.innerHTML =
      `<span>New version ${escapeHtml(info.version)} is available.${link}${notes}</span> ` +
      `<button class="btn ghost sm" id="upDismiss">Dismiss</button>`;
  }
  banner.querySelector("#upDismiss").onclick = dismiss;
}

const escapeHtml = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

export async function initUpdateNotice({ sourceUrl = SOURCE_URL } = {}) {
  try {
    const api = onDesktop() ? releaseApiUrl(sourceUrl) : "";
    if (api) {
      const res = await fetch(api, {
        cache: "no-store",
        headers: { Accept: "application/vnd.github+json" },
      });
      if (res.ok) {
        const info = releaseInfo(
          await res.json(),
          platformOf(navigator.userAgentData?.platform || navigator.platform),
        );
        if (info) {
          showNotice(info);
          return;
        }
      }
    }
  } catch {
    /* offline */
  }
  try {
    const res = await fetch("version.json", { cache: "no-store" });
    if (!res.ok) return;
    showNotice(releaseInfo(await res.json(), platformOf(navigator.userAgentData?.platform || navigator.platform)));
  } catch {
    /* offline or no manifest */
  }
}
