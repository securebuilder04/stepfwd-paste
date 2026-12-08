"use strict";
importScripts("keymap.js");

// ---- Tunable: milliseconds between characters. Raise it if characters drop.
const DELAY_MS = 20;
// Seconds to wait so you can click inside the VM terminal.
const COUNTDOWN_S = 3;

let busy = false;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function badge(text, color) {
  chrome.action.setBadgeBackgroundColor({ color: color || "#0f766e" });
  chrome.action.setBadgeText({ text });
}

function send(tabId, method, params) {
  return chrome.debugger.sendCommand({ tabId }, method, params);
}

async function run(text) {
  if (busy) return { ok: false, error: "Already typing." };
  const body = StepfwdKeymap.normalize(text);
  if (!body) return { ok: false, error: "Nothing to type." };

  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (!tab || tab.id == null) return { ok: false, error: "No active tab." };
  if (/^(chrome|edge|about|chrome-extension|devtools):/i.test(tab.url || "")) {
    return { ok: false, error: "Can't type into a browser-internal page. Switch to the VM tab." };
  }

  const { invertCase } = await chrome.storage.local.get({ invertCase: false });

  busy = true;
  const target = { tabId: tab.id };
  let attached = false;
  try {
    // Countdown first (no debugger bar yet) so the user can click the terminal.
    for (let s = COUNTDOWN_S; s > 0; s--) {
      badge(String(s), "#b45309");
      await sleep(1000);
    }
    badge("...", "#0f766e");
    await chrome.debugger.attach(target, "1.3");
    attached = true;

    let skipped = 0;
    for (const ch of body) {
      const evs = StepfwdKeymap.eventsFor(ch, { invertCase });
      if (!evs) { skipped++; continue; }
      for (const ev of evs) await send(tab.id, "Input.dispatchKeyEvent", ev);
      await sleep(DELAY_MS);
    }
    badge("OK", "#15803d");
    setTimeout(() => badge(""), 2500);
    return { ok: true, skipped };
  } catch (err) {
    const msg = String((err && err.message) || err);
    badge("ERR", "#b91c1c");
    setTimeout(() => badge(""), 4000);
    if (/already attached|another debugger/i.test(msg)) {
      return { ok: false, error: "Another debugger (e.g. DevTools) is attached to this tab. Close it and retry." };
    }
    if (/cannot access|cannot attach|not allowed/i.test(msg)) {
      return { ok: false, error: "Chrome won't let the extension debug this page." };
    }
    return { ok: false, error: msg };
  } finally {
    if (attached) {
      try { await chrome.debugger.detach(target); } catch (e) { /* already detached */ }
    }
    busy = false;
  }
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg && msg.type === "TYPE") {
    // Fire and forget: the popup may close as soon as the user clicks the page.
    run(msg.text).then((r) => {
      chrome.storage.local.set({ lastResult: r });
      try { sendResponse(r); } catch (e) { /* popup closed */ }
    });
    return true;
  }
});
