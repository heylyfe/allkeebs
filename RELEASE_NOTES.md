# allkeebs release notes

## 1.5.0

- Before/after preview names every lighting value, per-key zone and saved-profile key change.
- Media and numpad starter layers fill real keycodes; Undo last write restores applied keys.
- Saved profiles apply their keymap even if the Keymap tab was not opened, per board.
- Compatibility reports include the driver name as well as the model, USB id and result.
- Per-key lighting writes to Logitech boards that report per-key zones, and to the demo board.
- Keyboard profiles save the keymap as well as the lighting, when the Keymap tab has read it.
- Compatibility reports become a redacted GitHub issue, ready to send or copy.
- The desktop app reads the latest GitHub release for its update notice, with installer size.
- macOS (.dmg) and Linux (.deb, .AppImage) installers are published with the Windows ones.
- Saved definitions have a Share button that fills in their USB id for an issue.
- The wireless hint trusts the connection over the model name, and can be dismissed per board.

## 1.4.0

- Compatibility reports: submit an anonymized model, USB id and driver result to improve the supported-keyboard database.
- Desktop release polish: version bump, release notes, and a simple in-app update notice.
- Per-key lighting visual editor with apply through pending changes.
- Wireless status detection and guidance.
- Keymap tools: keycode search, copy/paste keys and layers, starter layers.
- Before/after comparison preview for pending changes.
- Keyboard profiles per board.
- Custom JSON import validation, layout preview and unlocked features.
- Rainy75 setup guide.