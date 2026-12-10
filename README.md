# allkeebs

**Change your keyboard's lighting, keys and macros from your browser. Nothing to install.**

**[Open allkeebs → heylyfe.github.io/allkeebs](https://heylyfe.github.io/allkeebs/)**

allkeebs works with keyboards from almost any brand. Plug yours in, click **Connect keyboard**, and it recognises the model on its own. It checks a built-in list of more than 4,500 keyboards, so you don't need to find or import any files.

## What you can do

- **Lighting.** Choose from over 1,000 lighting profiles across 49 effects and preview each one live before sending it to the keyboard. Search by mood, like “calm sea” or “spooky”, not just by name. Tune colour, brightness and speed. Boards that support VIA also show their own extra lighting settings.
- **Keymap.** Change what any key does, on any layer. For example, move Caps Lock, add media keys or set up an Fn layer.
- **Macros.** Record a shortcut or a phrase by typing it, or build one step by step. Then put it on a key.
- **Key test.** Press every key to check it works. allkeebs spots keys that double-type ("chatter"). This works on any keyboard, even ones allkeebs can't configure.
- **Layouts.** allkeebs picks the right layout automatically, or you can choose 40% to 100% yourself.

You can try everything with the **demo board** before plugging anything in.

## What you need

- **Chrome or Edge on a computer** (Windows, macOS, Linux or ChromeOS). Firefox, Safari and phones can't talk to USB keyboards from a web page.
- Your keyboard **plugged in with a cable**. Most boards can't be configured over Bluetooth or a 2.4 GHz dongle.

## Which keyboards work

| Keyboard                                                                                                                            | Lighting | Keymap | Macros | Key test |
| ----------------------------------------------------------------------------------------------------------------------------------- | :------: | :----: | :----: | :------: |
| Any board running **VIA**, **Vial** or **QMK with VIA**, from any brand (Keychron, Akko, Glorious GMMK Pro, Epomaker and many more) |    ✓     |   ✓    |   ✓    |    ✓     |
| **Keychron** Hall-effect boards                                                                                                     |          |   ✓    |        |    ✓     |
| **Razer**, **Logitech**, **SteelSeries** and **Arbiter Studio** (supported models)                                                  |    ✓     |        |        |    ✓     |
| **Wooting**, **Wuque Studio** and **Kochi** (supported models)                                                                      |          |        |        |    ✓     |
| Anything else, such as Corsair, HyperX or ASUS                                                                                      |          |        |        |    ✓     |

Keyboards without a tick are still recognised and drawn with the right layout, but allkeebs can't change those settings yet. The **Supported keyboards** page inside allkeebs lets you search the full list.

**My keyboard isn't in the list.** Click **Show every HID device** under **Connect keyboard**. That lists every HID device the computer has, so you can pick a keyboard that the database doesn't know.

**My VIA keyboard shows "guessed" lighting or no keymap.** That board isn't in the built-in list yet. Load or paste the VIA/Vial definition JSON from its keyboard software on the keyboard's **Overview** tab. You can also add it from **Add custom keyboard JSON** on the Keyboards page. If the JSON has no USB ID, connect the keyboard and select it there. allkeebs remembers the definition, and the file never leaves your browser. This supports VIA/Vial definition JSON, not arbitrary backup files or proprietary keyboard protocols.

**It says it's the typing interface, or VIA didn't answer.** A keyboard shows up several times in the device list, and only its settings interface can change anything. Click **Connect its settings interface** on the keyboard's Overview tab and pick the one entry it offers. If VIA really doesn't answer, allkeebs now shows the error: use a cable (not the 2.4 GHz dongle or Bluetooth) and close VIA or the maker's app first.

## Desktop app (Windows, macOS and Linux)

There's also a desktop app with the same features, for when you'd rather not use Chrome or Edge.
It adds **hotkey macros**: put any macro on a shortcut like Ctrl+Alt+M and it types the macro on
your computer, even with the window closed (allkeebs stays in the tray). This works with any
keyboard, even one without on-board macros, and nothing is sent to the keyboard. Keyboards you
allowed reconnect on their own when you plug them back in. It can also start with Windows,
quietly in the tray, if you turn that on in **Preferences**.

**[Download → Releases](https://github.com/heylyfe/allkeebs/releases/latest)**: on Windows get the
file ending in `-setup.exe`, open it and follow the installer. On macOS get the `.dmg`, and on
Linux the `.deb` or `.AppImage`.
Until releases are code-signed (see below), Windows shows "Windows protected your PC": click
**More info**, then **Run anyway**. PCs with Smart App Control turned on block unsigned apps
completely. The macOS and Linux builds are not code-signed yet either: on macOS, right-click
allkeebs and choose **Open** the first time.

## Is it safe?

- **Your changes are reversible.** allkeebs never updates firmware or puts a keyboard into its bootloader. Everything goes through the keyboard's normal settings, and nothing is sent until you press **Apply**.
- **It's private.** There are no accounts, cookies, analytics or ads. Your profiles and settings stay in your browser (or on your computer, in the desktop app). Outside requests go to usevia.app, and only for a keyboard that isn't in the built-in list, and to check for a newer release.

## Code signing policy

Windows releases are built from this repository's source by GitHub Actions
(`.github/workflows/release.yml`) and will be signed through SignPath once the project is
approved: free code signing provided by [SignPath.io](https://about.signpath.io), certificate by
[SignPath Foundation](https://signpath.org). Until then, releases are unsigned and say so.

- Committers and reviewers: [heylyfe](https://github.com/heylyfe)
- Approvers (each signed release is approved by hand): [heylyfe](https://github.com/heylyfe)

**Privacy:** allkeebs sends nothing about you or your keyboards to any server. It makes two kinds
of network request. One goes to usevia.app, to fetch the layout of a keyboard that isn't in its
built-in list; that request contains only the keyboard's USB id. The other checks for a newer
release: the website reads a `version.json` file next to the page, and the desktop app reads the
latest GitHub release. A compatibility report leaves your device only when you send it yourself
on GitHub. There are no accounts or analytics.

## Found a problem?

[Open an issue](https://github.com/heylyfe/allkeebs/issues) with your keyboard's name and what happened. The **Preferences** page in allkeebs has an **Activity** log you can copy in. The **Supported keyboards** page can make a compatibility report for you: it redacts the details and opens a GitHub issue with them filled in.

## Credits and licence

allkeebs is made by [heylyfe](https://github.com/heylyfe). It's built on open work by others. The keyboard drivers come from [OpenMouse](https://github.com/OpenMouse-Project/keyboard-protocol). The keyboard data comes from [VIA](https://github.com/the-via/keyboards), [Vial](https://github.com/vial-kb/vial-qmk) and [QMK](https://github.com/qmk/qmk_firmware). The full list is on the **About** page in allkeebs and in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

allkeebs is free software under the [GNU Affero General Public License v3.0 or later](LICENSE). Keyboard and brand names belong to their owners. allkeebs isn't affiliated with or endorsed by any of them.

<details>
<summary>Building it yourself</summary>

You need [Node.js](https://nodejs.org) 20 or newer.

```sh
npm install
npm run build   # writes the whole site to docs/index.html
npm test        # checks the drivers against simulated keyboards
```

`npm run data` followed by `npm run build:db` rebuilds the keyboard list from the latest VIA, Vial and QMK data, makers' own QMK firmware, OpenRGB, OpenRazer, ckb-next, the Linux kernel and the USB id list. `tools/models.txt` holds the hand-made list of model names and sizes. `npm run data` needs `git`, `curl` and a signed-in GitHub CLI (`gh`); on Windows, run it from Git Bash. Changes are listed in [CHANGELOG.md](CHANGELOG.md).

All USB access goes through `src/hid/transport.js`. The site uses WebHID (`src/hid/webhid.js`); another backend can supply raw report I/O and get driver-compatible devices from `createHidHandle()` in `src/hid/adapter.js`.

The desktop app lives in `src-tauri/` (Tauri 2, Rust). It needs [Rust](https://rustup.rs) and, on Windows, the Visual Studio C++ Build Tools. `npm run desktop` runs it and `npm run desktop:build` makes the installer. Its page is the same app built from `src/desktop.js`, which swaps in the Tauri transport (`src/hid/tauri.js`, over hidapi in `src-tauri/src/hid.rs`).

</details>
