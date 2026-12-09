// Simple in-app update notice: fetches a version manifest and shows a banner if newer.
import { VERSION, $, esc } from "./dom.js";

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

export async function initUpdateNotice() {
  try {
    const res = await fetch("version.json", { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    if (!data?.version || !isNewer(data.version, VERSION)) return;
    if (localStorage.getItem("allkeebs.dismissedUpdate") === data.version) return;
    const banner = document.createElement("div");
    banner.className = "notice";
    banner.style.position = "fixed";
    banner.style.bottom = "12px";
    banner.style.right = "12px";
    banner.style.zIndex = "9999";
    banner.innerHTML = `<span>New version ${esc(data.version)} is available.</span> ${
      data.releaseNotes ? `<a href="${esc(data.releaseNotes)}">Release notes</a>` : ""
    } <button class="btn ghost sm">Dismiss</button>`;
    document.body.appendChild(banner);
    banner.querySelector("button").onclick = () => {
      localStorage.setItem("allkeebs.dismissedUpdate", data.version);
      banner.remove();
    };
  } catch {
    /* offline or no manifest */
  }
}