import assert from "node:assert/strict";

(async () => {
  const {
    isNewer,
    repoFromSource,
    releaseApiUrl,
    formatBytes,
    pickAsset,
    platformOf,
    releaseInfo,
  } = await import("../src/ui/update-notice.js");

  assert.equal(isNewer("1.4.1", "1.4.0"), true);
  assert.equal(isNewer("1.4.0", "1.4.0"), false);
  assert.equal(isNewer("1.3.9", "1.4.0"), false);

  // The repository comes from package.json, which the build puts in as SOURCE_URL.
  assert.equal(repoFromSource("https://github.com/heylyfe/allkeebs"), "heylyfe/allkeebs");
  assert.equal(repoFromSource("https://github.com/heylyfe/allkeebs.git"), "heylyfe/allkeebs");
  assert.equal(repoFromSource("https://example.com/allkeebs"), "");
  assert.match(releaseApiUrl("https://github.com/heylyfe/allkeebs"), /api\.github\.com/);
  assert.equal(formatBytes(12 * 1024 * 1024), "12.0 MB");
  assert.equal(formatBytes(2048), "2 KB");
  assert.equal(formatBytes(0), "");

  const assets = [
    {
      name: "allkeebs_1.5.0_x64-setup.exe",
      size: 40 * 1024 * 1024,
      browser_download_url: "https://dl/win",
    },
    {
      name: "allkeebs_1.5.0_universal.dmg",
      size: 50 * 1024 * 1024,
      browser_download_url: "https://dl/mac",
    },
    {
      name: "allkeebs_1.5.0_amd64.AppImage",
      size: 60 * 1024 * 1024,
      browser_download_url: "https://dl/linux",
    },
  ];
  assert.equal(pickAsset(assets, "win32").name, "allkeebs_1.5.0_x64-setup.exe");
  assert.equal(pickAsset(assets, "darwin").name, "allkeebs_1.5.0_universal.dmg");
  assert.equal(pickAsset(assets, "linux").name, "allkeebs_1.5.0_amd64.AppImage");
  assert.equal(pickAsset(assets, "aix"), null);
  assert.equal(platformOf("Win32"), "win32");
  assert.equal(platformOf("MacIntel"), "darwin");
  assert.equal(platformOf("Linux x86_64"), "linux");
  assert.equal(platformOf("macOS"), "darwin");

  const info = releaseInfo(
    {
      tag_name: "v1.5.0",
      published_at: "2026-12-10T10:00:00Z",
      html_url: "https://github.com/heylyfe/allkeebs/releases/tag/v1.5.0",
      body: "Release notes here",
      assets,
    },
    "win32",
  );
  assert.equal(info.version, "1.5.0");
  assert.equal(info.downloadUrl, "https://dl/win");
  assert.equal(info.asset.size, 40 * 1024 * 1024);
  assert.match(info.notesUrl, /releases\/tag/);

  // The website's version.json manifest still works.
  const manifest = releaseInfo({ version: "1.5.0", releaseNotes: "RELEASE_NOTES.md" }, "win32");
  assert.equal(manifest.version, "1.5.0");
  assert.equal(manifest.notesUrl, "RELEASE_NOTES.md");
  assert.equal(releaseInfo({}, "win32"), null);

  console.log("update notice passed");
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
