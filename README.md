# STEPfwd Paste

**Chrome / Edge (Manifest V3) extension** that types plain text into a STEPfwd (or TopoMojo) VM terminal when the browser console blocks clipboard paste.

It sends **trusted keystrokes** through the Chrome DevTools Protocol (`chrome.debugger` → `Input.dispatchKeyEvent`), so the remote-display console (VMware WMKS, Guacamole, noVNC, etc.) receives real keyboard input and forwards it into the guest OS.

| | |
|---|---|
| **Version** | 2.1.0 |
| **Manifest** | V3 |
| **Browsers** | Chromium-based (Chrome, Edge, Brave, …) |
| **Layout** | US QWERTY |

---

## Why this exists

STEPfwd lab consoles are remote-display canvases inside the browser. Ordinary clipboard paste is blocked, and script-created `KeyboardEvent`s are **untrusted** (`isTrusted === false`), so content-script “fake typing” usually fails—especially inside a cross-origin iframe.

STEPfwd Paste attaches the debugger to the active tab and injects key events through the browser’s real input pipeline. Those events are trusted and reach whichever element has focus, including cross-origin frames.

---

## Features

- One-click **Type into VM** with a 3-2-1 countdown so you can focus the terminal
- Correct **Shift** handling for uppercase letters and symbols (`!@#$%^&*()_+{}|:"<>?~`)
- Newline → Enter, Tab → Tab
- Optional **flip case** checkbox for VMs with Caps Lock stuck on (common with VMware WMKS)
- Remembers the last text you typed
- No server, account, or backend—everything runs locally in the browser

---

## Install (unpacked)

1. Clone this repository (or download the ZIP and unpack it):
   ```bash
   git clone https://github.com/securebuilder04/stepfwd-paste.git
   ```
2. Open `chrome://extensions` (or `edge://extensions`) and enable **Developer mode**.
3. Click **Load unpacked** and select the `stepfwd-paste` folder (the one that contains `manifest.json`).
4. Pin **STEPfwd Paste** to the toolbar.

---

## Usage

1. Open your STEPfwd / TopoMojo VM console tab and click inside the black terminal area once so it can receive focus.
2. Click the extension icon and paste (or type) the text you want into the box.
3. Click **Type into VM**. The toolbar badge counts **3 → 2 → 1**.
4. Click back into the VM terminal before the countdown ends. The badge shows `...` while typing, then `OK`.

While typing, Chrome shows a bar: *“STEPfwd Paste started debugging this browser.”* That is expected for the `debugger` permission and disappears when the job finishes. Do not close the bar or open DevTools on that tab mid-typing.

### Wrong-case checkbox

If every letter arrives in the wrong case (usually ALL CAPS), Caps Lock is stuck inside the guest and the console may not pass Caps Lock from the host. Tick **“Letters come out wrong-case in the VM? Tick this to flip them.”** and retry. Untick once Caps Lock is corrected.

---

## Permissions

| Permission | Why |
|---|---|
| `debugger` | Send trusted `Input.dispatchKeyEvent` keystrokes into the focused tab |
| `activeTab` | Attach only to the tab you are using when you click the action |
| `storage` | Remember the last text (and flip-case preference) across popups |

No remote code, no analytics, no network access beyond what the browser already has for that tab.

---

## How it works

1. The popup sends the text to the background service worker.
2. After a short countdown, the worker attaches `chrome.debugger` to the active tab.
3. For each character it dispatches a real key sequence (`rawKeyDown` → `char` → `keyUp`), wrapping shifted characters in Shift press/release with the Shift modifier set.
4. A fixed delay (default **20 ms**) between characters keeps remote consoles from dropping keys.
5. The debugger detaches when the job completes.

Key mapping lives in `keymap.js` (US layout). Tunable delay: `DELAY_MS` in `background.js`.

---

## Project layout

```
stepfwd-paste/
├── manifest.json      # MV3 manifest
├── background.js      # Countdown + debugger typing job
├── keymap.js          # US keyboard → CDP key events
├── popup.html         # Popup UI
├── popup.js           # Popup logic + storage
├── icons/             # 16 / 32 / 48 / 128 px
├── README.md
└── LICENSE
```

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| Characters dropped or garbled | Raise `DELAY_MS` in `background.js` (try 40–60), then **Reload** the extension |
| Letters UPPERCASE / swapped | Tick the flip-case checkbox (Caps Lock stuck in the guest) |
| Nothing typed | Click the terminal during the countdown; keep that tab active |
| “Another debugger is attached” | Close DevTools on the tab and retry |
| “Can't type into a browser-internal page” | Switch to the STEPfwd VM tab first |
| Accents / emoji skipped | Only printable US-ASCII is mapped |

---

## Limitations

- US keyboard layout only; non-ASCII characters are skipped
- The VM console must have focus when typing starts
- Requires the `debugger` permission (Chrome shows the debugging banner while typing)
- Not packaged for the Chrome Web Store—load as an unpacked extension

---

## Academic context

Built for Carnegie Mellon University course **95-483 / 95-883 Ethical Penetration Testing (EPT)** extra credit: a shareable way for students and instructors to get plain text into a STEPfwd VM when paste is blocked.

---

## License

MIT — see [LICENSE](LICENSE).
