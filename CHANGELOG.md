# Changelog

## 1.5.0 — 2026-12-10

- **Before/after covers every pending item.** The preview names the profile values, each per-key
  zone and each key a saved profile will change, not only the unsaved key clicks.
- **Real starter layers and applied-write undo.** The media and numpad starters fill usable
  keycodes, Undo last write restores the previous keycodes, and Reset reads the keyboard again
  instead of showing its cached keymap.
- **Board profiles write their keymap even if the Keymap tab was never opened.** Apply reads the
  layers first, and it never compares them with another keyboard's layers.
- **Compatibility reports name the driver.** The report form carries the connected board's driver,
  and the issue text includes it.
- **Per-key lighting writes to real keyboards.** Logitech boards that report per-key lighting
  zones take a colour per zone in one frame. The demo board has a zone for every key, so the
  editor can be tried without hardware. Other boards say why they can't, instead of only failing
  when Apply is pressed.
- **Keyboard profiles save the keymap too.** When the Keymap tab has read the layers, Save current
  stores them with the lighting. Applying the profile queues both, and the pending bar shows how
  many keys it will write.
- **Compatibility reports leave the device only when you send them.** Create report makes the
  redacted report and offers a GitHub issue link with it filled in, plus a copy button. Before
  this, reports stayed in the browser with no way to send them.
- **Desktop update notice reads GitHub Releases.** The app shows the new version, installer size
  and date from the latest release. The website keeps reading `version.json`.
- **macOS and Linux installers.** The release workflow builds a universal macOS `.dmg` and Linux
  `.deb` and `.AppImage` beside the Windows installers. They are not code-signed yet. The normal
  CI workflow builds all three platforms too, so a broken build shows up before a version tag.
- **Share a saved definition.** Each saved definition has a Share button. It downloads a copy
  with the USB id filled in, so it can be attached to an issue and added to the database.
- **Better wireless hint.** The connection text is a strong signal and a model name a weak one, so
  a wired board called "Wireless 75" is not warned. **It’s wired** hides the hint for that board.

## 1.4.0 — 2026-12-09

- **More keyboards appear in the device list.** The list now offers every USB id in the
  built-in keyboard database, not just keyboards that expose a normal keyboard or VIA
  collection. Boards whose settings live on a vendor-only interface used to be missing from
  the list, so they could not be connected at all.
- **Show every HID device.** The Keyboards page has this link under **Connect keyboard** for a
  keyboard the database doesn't know. It opens the list with every HID device, no filters.
- **Custom JSON preview.** Pasting a definition now shows its key count, matrix size, USB id and
  which features it unlocks before it is saved.
- **Rainy75 setup guide.** A checklist on the Supported keyboards page covers wired mode, the right
  interface, loading its VIA JSON and troubleshooting detection.
- **Keyboard profiles.** Save the current lighting setup under a name on the Lighting tab and apply
  it again later, per keyboard.
- **Safer keymap editing.** Reset to what's on the keyboard, undo, copy/paste layers, starter
  transparent layers, and a confirmation for larger writes.
- **Wireless status hint.** Boards connected over Bluetooth or 2.4 GHz show a notice to use wired
  mode for configuration.
- **Compatibility reports.** Submit an anonymized model, USB id and driver result from the
  Supported keyboards page.
- **Per-key lighting editor.** A visual grid for editing per-key colours where the driver supports it.
- **Desktop release notes.** The About page lists the release notes and checks for a newer version.
- **Before/after preview.** The pending-changes bar can show exactly what will be written.

## 1.3.0 — 2026-11-15

Saved profiles, settings and definition files load as before; nothing to migrate.

- **"Didn't answer VIA" on keyboards that never got asked.** A keyboard shows up several times
  in the device list, one entry per USB interface, and only one of them is the VIA settings
  interface. Picking the typing entry gave the "didn't answer VIA" note although VIA was never
  tried. allkeebs now says that this is the typing interface and offers **Connect its settings
  interface**, which opens a device list with just that entry (in Chrome and in the desktop app).
  When the settings interface opens, the typing entry is dropped.
- **Real VIA failures say why.** If the settings interface doesn't answer, allkeebs waits a moment
  and tries once more with a fresh connection before giving up, and the note now includes the
  driver's error.
- **Several entries of one keyboard picked at once** connect as one keyboard: the entry a driver
  can use is kept and the typing-only copies are dropped.
- **The desktop app's device list shows one row per keyboard**, connecting its best interface
  (VIA settings first). "Show every interface" brings back the full list.
- **VIA definition input.** Paste a definition's JSON, not just load a file, on a keyboard's
  Overview tab. On the Keyboards page, **Add a keyboard definition (.json)** saves a definition
  for a keyboard allkeebs doesn't know before it's even plugged in, and lists saved definitions
  with a Remove button. Keyboards without a driver use a saved definition for their exact layout.
  Definitions stay in the browser (or on the computer, in the desktop app), as before.
- **Custom VIA/Vial JSON from keyboard software.** The Keyboards page accepts definitions without a
  USB id when you select a connected compatible keyboard. Importing updates all matching connected
  keyboards immediately; removing a saved definition restores their database or firmware layout.

## 1.2.1 — 2026-11-14

- **Keyboards that share a USB id get the right name everywhere.** Several boards use the same
  id as the Rainy 75 (`320F:5055`), and the first of them is the ZUOYA GMK87. A VIA keyboard was
  already matched by the name it reports, but a keyboard connected through an interface without
  VIA settings (its typing interface, say) was looked up by id alone and could show up as the
  GMK87. It's now matched by its reported name, or the board you picked, there too.
- The desktop app's device chooser says what each entry is for ("Settings (VIA)", "Typing
  only", "Media keys" and so on), so it's clear which one to tick.

## 1.2.0 — 2026-11-13

Desktop app extras. The website is unchanged; nothing to migrate.

- **Releases with a normal download link.** Pushing a version tag (`v1.2.0`) runs
  `.github/workflows/release.yml`, which builds the Windows installers and publishes them on
  GitHub Releases, with this changelog section as the notes. The README links to the latest
  release.
- **Code signing, ready for SignPath.** Once SignPath Foundation approves the project and its
  secrets are added, releases are signed automatically. `allkeebs.exe` is signed first, then the
  installers are built around it and signed too, so Smart App Control and SmartScreen can trust
  both. Until then, releases are unsigned and say so. Setup steps are in `.signpath/README.md`,
  and the README has the code signing policy SignPath asks for.
- **Start with Windows** (Preferences, desktop app only; off by default). allkeebs then starts
  in the tray without opening its window, so hotkey macros work right after you log in.

## 1.1.1 — 2026-11-13

- The blue ASCII texture in the top-right corner now only fills the empty space beside a page's
  heading and intro, and hides when there's no room, instead of running behind the text in
  narrower windows (such as the desktop app's default size).
- The desktop app no longer talks about "this browser tab", Chrome's device list or WebHID on the
  Keyboards, About and Preferences pages. The website's wording is unchanged.

## 1.1.0 — 2026-11-12

A desktop app for Windows. The website is unchanged; nothing to migrate.

- **Desktop app** (`src-tauri/`, Tauri 2): the same interface and drivers as the website. Desktop
  webviews have no WebHID, so USB goes through hidapi in Rust (`src-tauri/src/hid.rs`), reached
  over Tauri IPC by a new transport (`src/hid/tauri.js`). Device report layouts come from each
  device's HID descriptor (`src/hid/descriptor.js`), so drivers see what Chrome would show them.
- **Connecting** works like the browser: you pick keyboards once in a chooser, and allkeebs
  remembers them. Allowed keyboards reconnect on their own when plugged back in.
- **Hotkey macros**, desktop only: in the Macros tab, put a macro on a shortcut and it types the
  macro on this computer, even with the window closed. allkeebs then stays in the tray, where
  hotkeys can be paused. Off until you set a hotkey; nothing is sent to the keyboard.
- **CI** (`.github/workflows/ci.yml`): builds and tests the website and checks that
  `docs/index.html` matches the source; builds the Windows installers (NSIS and MSI) with
  `cargo fmt` and `clippy` checks.
- The installer includes `LICENSE`, `THIRD_PARTY_NOTICES.md` and the licence text of every Rust
  crate in the app (`tools/crate-notices.mjs`).
- The website's macro editor gained an extension point (`src/ui/extensions.js`) that it leaves
  empty, so it behaves exactly as before.

Fixes to 1.0.1 and 1.0.2:

- **Rainy 75 lighting is back.** The 1.0.1 database refresh picked a personal VIA file without
  lighting menus for the Rainy 75 (320F:5055), so its lighting settings disappeared. When several
  GitHub files describe the same board, the database build now keeps one with lighting menus, and
  a regression test checks the Rainy 75.
- **The site is built from LF line endings everywhere.** `.gitattributes` now checks text files out
  with LF on every OS. Pages built on Windows had carriage returns inside the bundle; they worked
  but didn't match the source, which CI now checks.

## 1.0.2 — 2026-11-12

Groundwork for a desktop app. The website works exactly as before; nothing to migrate.

- All USB access now goes through one HID transport (`src/hid/transport.js`): checking support,
  the device picker, already-allowed devices, and plug/unplug events. The website's transport is
  WebHID (`src/hid/webhid.js`) and hands the browser's own devices to the drivers, untouched.
- `createHidHandle()` (`src/hid/adapter.js`) turns a plain byte backend (connect, send,
  sendFeature, receiveFeature, disconnect) into a device the drivers accept. The desktop app will
  use it for its Rust HID bridge, since desktop webviews have no WebHID.
- The simulated VIA keyboard test now runs twice, directly and through the adapter, and checks
  that both runs give the same results and send exactly the same reports.

## 1.0.1 — 2026-11-12

Housekeeping: dependency updates and a fresh keyboard database. Nothing changes in how allkeebs
works, and saved profiles and settings load as before. No migration is needed.

### Dependencies

- esbuild 0.24 → 0.28 and Prettier 3.6 → 3.10. No code changes needed.
- Lucide 0.468 → 1.72. Lucide 1.x exports each icon as its list of child elements instead of a
  full `svg` node, which would have left every icon blank. The icon helper now reads both shapes
  and throws if an icon is missing, and a new regression test checks that every UI icon draws
  something.
- Lucide 1.0 removed brand logos, so the "Source on GitHub" link on the About page now uses a
  generic code icon.
- @openmouse/keyboard-protocol stays at 1.6.1, its latest release. Its changelog from 1.0.0 to
  1.6.1 has no breaking changes.
- `THIRD_PARTY_NOTICES.md` carries Lucide 1.x's new licence text, including the MIT notice for
  its Feather-derived icons.

### Keyboard database

- Rebuilt `src/kbdb.json.gz` from current VIA, Vial, QMK, makers' QMK forks, OpenRGB, OpenRazer,
  ckb-next, the Linux kernel and the USB id list: 3,654 boards with layouts (was 3,652), 1,024
  boards known by USB id only and 348 model names. Every USB id from the previous database is
  still present.
- `tools/github-via-sources.txt` is now written by `npm run build:db` and lists only the GitHub
  VIA files that actually end up in the database (184), instead of every file the harvest
  downloaded.

### Tools

- `npm run build:db` works on Windows. `tools/build-db.mjs` matched file paths against `/`, so on
  Windows it silently skipped every QMK tree and built a database missing about 950 boards.
- `tools/harvest-github.sh` accepts `BRANDS="…"` to rerun only some searches, for example after
  GitHub rate-limits or times out a query.
