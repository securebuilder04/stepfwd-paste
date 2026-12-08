/**
 * US-keyboard key mapping for chrome.debugger Input.dispatchKeyEvent.
 * Loaded by background.js (importScripts) and by the Node test.
 */
(function (root) {
  "use strict";

  // Unshifted punctuation: char -> [code, windowsVirtualKeyCode]
  const PUNCT = {
    "-": ["Minus", 189], "=": ["Equal", 187], "[": ["BracketLeft", 219],
    "]": ["BracketRight", 221], "\\": ["Backslash", 220], ";": ["Semicolon", 186],
    "'": ["Quote", 222], ",": ["Comma", 188], ".": ["Period", 190],
    "/": ["Slash", 191], "`": ["Backquote", 192]
  };
  // Shifted symbol -> its unshifted base key
  const SHIFTED = {
    "!": "1", "@": "2", "#": "3", "$": "4", "%": "5", "^": "6", "&": "7",
    "*": "8", "(": "9", ")": "0", "_": "-", "+": "=", "{": "[", "}": "]",
    "|": "\\", ":": ";", '"': "'", "<": ",", ">": ".", "?": "/", "~": "`"
  };

  /** The character the same physical key produces WITHOUT Shift (CDP "unmodifiedText"). */
  function unshifted(ch) {
    if (/^[A-Z]$/.test(ch)) return ch.toLowerCase();
    if (SHIFTED[ch]) return SHIFTED[ch];
    return ch;
  }

  /** Swap letter case (only used by the optional "invert case" escape hatch). */
  function invertCase(ch) {
    if (/^[a-z]$/.test(ch)) return ch.toUpperCase();
    if (/^[A-Z]$/.test(ch)) return ch.toLowerCase();
    return ch;
  }

  /** Returns {key, code, vk, text, shift} or null if the char is unsupported. */
  function keyFor(ch) {
    if (ch === "\n") return { key: "Enter", code: "Enter", vk: 13, text: "\r", shift: false };
    if (ch === "\t") return { key: "Tab", code: "Tab", vk: 9, text: "\t", shift: false };
    if (ch === " ") return { key: " ", code: "Space", vk: 32, text: " ", shift: false };
    if (/^[a-z]$/.test(ch)) {
      return { key: ch, code: "Key" + ch.toUpperCase(), vk: ch.toUpperCase().charCodeAt(0), text: ch, shift: false };
    }
    if (/^[A-Z]$/.test(ch)) {
      return { key: ch, code: "Key" + ch, vk: ch.charCodeAt(0), text: ch, shift: true };
    }
    if (/^[0-9]$/.test(ch)) {
      return { key: ch, code: "Digit" + ch, vk: ch.charCodeAt(0), text: ch, shift: false };
    }
    if (PUNCT[ch]) return { key: ch, code: PUNCT[ch][0], vk: PUNCT[ch][1], text: ch, shift: false };
    if (SHIFTED[ch]) {
      const base = SHIFTED[ch];
      if (/^[0-9]$/.test(base)) {
        return { key: ch, code: "Digit" + base, vk: base.charCodeAt(0), text: ch, shift: true };
      }
      return { key: ch, code: PUNCT[base][0], vk: PUNCT[base][1], text: ch, shift: true };
    }
    return null;
  }

  const SHIFT_DOWN = { key: "Shift", code: "ShiftLeft", windowsVirtualKeyCode: 16, nativeVirtualKeyCode: 16 };

  /**
   * Ordered CDP Input.dispatchKeyEvent params for one character, modelled on a real keyboard:
   *   [Shift down] rawKeyDown -> char(text) -> keyUp [Shift up]
   * - rawKeyDown produces the page's keydown (key, code, keyCode = virtual key, e.g. 65 for A).
   * - char produces keypress (charCode = the actual character, e.g. 97 for "a") with
   *   text = the typed character and unmodifiedText = what the key types without Shift.
   * - Lowercase / unshifted: modifiers 0, no Shift events.
   * - Uppercase / shifted symbols: a real Shift keyDown first, the key with modifiers=8,
   *   then a real Shift keyUp, so consoles that track the Shift key (Guacamole, noVNC, WMKS) agree.
   * Exactly one character-producing event (char) is sent per character, so nothing doubles.
   * opts.invertCase swaps letter case first (escape hatch for a guest with a stuck Caps Lock).
   */
  function eventsFor(ch, opts) {
    const k = keyFor(opts && opts.invertCase ? invertCase(ch) : ch);
    if (!k) return null;
    const modifiers = k.shift ? 8 : 0;
    const base = {
      modifiers, key: k.key, code: k.code,
      windowsVirtualKeyCode: k.vk, nativeVirtualKeyCode: k.vk
    };
    const evs = [
      Object.assign({ type: "rawKeyDown" }, base),
      Object.assign({ type: "char", text: k.text, unmodifiedText: unshifted(k.text) }, base),
      Object.assign({ type: "keyUp" }, base)
    ];
    if (k.shift) {
      evs.unshift(Object.assign({ type: "rawKeyDown", modifiers: 8 }, SHIFT_DOWN));
      evs.push(Object.assign({ type: "keyUp", modifiers: 0 }, SHIFT_DOWN));
    }
    return evs;
  }

  /** Normalize line endings so every newline is "\n". */
  function normalize(text) {
    return String(text == null ? "" : text).replace(/\r\n?/g, "\n");
  }

  const api = { keyFor, eventsFor, normalize, invertCase };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.StepfwdKeymap = api;
})(typeof self !== "undefined" ? self : this);
