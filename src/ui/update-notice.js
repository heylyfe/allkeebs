// In-app update notice. It compares the running version with the latest GitHub release.
// It only offers a link; it never downloads or installs anything itself. The desktop
// installers stay on the release page, where the release workflow publishes them.

/** True when `latest` is a newer semver string than `current`. Unparsable input is not newer. */
export function isNewerVersion(current, latest) {
  const parse = (v) => {
    const m = String(v || "")
      .trim()
      .replace(/^v/i, "")
      .match(/^(\d+)\.(\d+)\.(\d+)/);
    return m ? m.slice(1).map(Number) : null;
  };
  const a = parse(current),
    b = parse(latest);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i++) {
    if (b[i] !== a[i]) return b[i] > a[i];
  }
  return false;
}

/**
 * Check the latest release. `fetchLatest` is injected so tests can pass a fake.
 * Returns { latest, url, htmlUrl } or null when no newer version is known.
 */
export async function checkForUpdate(current, fetchLatest, sourceUrl) {
  const latest = await fetchLatest();
  if (!latest?.tag_name && !latest?.html_url) return null;
  const version = String(latest.tag_name || "").replace(/^v/i, "");
  if (!isNewerVersion(current, version)) return null;
  const repo = String(sourceUrl || "").replace(/\/$/, "");
  return {
    latest: version,
    url: repo ? `${repo}/releases/latest` : latest.html_url || "",
    htmlUrl: latest.html_url || "",
    notes: typeof latest.body === "string" ? latest.body.slice(0, 4000) : "",
  };
}

/** The release the app should ask GitHub for. Tests and the page pass this to fetch. */
export function latestReleaseUrl(sourceUrl) {
  const repo = String(sourceUrl || "").replace(/\/$/, "");
  return repo ? `${repo}/releases/latest` : null;
}

/** GitHub API URL for the latest release, for a repo URL like https://github.com/owner/repo. */
export function apiLatestUrl(sourceUrl) {
  const m = String(sourceUrl || "").match(
    /^https?:\/\/github\.com\/([^/]+)\/([^/]+?)(?:\.git)?\/?$/,
  );
  if (!m) return null;
  return `https://api.github.com/repos/${m[1]}/${m[2].replace(/\/$/, "")}/releases/latest`;
}
