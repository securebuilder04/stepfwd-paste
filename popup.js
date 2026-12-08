"use strict";
const text = document.getElementById("text");
const go = document.getElementById("go");
const status = document.getElementById("status");

function setStatus(msg, isErr) {
  status.textContent = msg;
  status.className = isErr ? "err" : "";
}

const invert = document.getElementById("invert");
chrome.storage.local.get({ lastText: "", invertCase: false }).then((d) => { text.value = d.lastText; invert.checked = d.invertCase; });
invert.addEventListener("change", () => chrome.storage.local.set({ invertCase: invert.checked }));
text.addEventListener("input", () => chrome.storage.local.set({ lastText: text.value }));

go.addEventListener("click", async () => {
  if (!text.value) { setStatus("Paste some text first.", true); return; }
  await chrome.storage.local.set({ lastText: text.value });
  go.disabled = true;
  setStatus("Click inside the VM terminal now (3 seconds)…");
  try {
    const r = await chrome.runtime.sendMessage({ type: "TYPE", text: text.value });
    if (r && r.ok) setStatus(r.skipped ? "Done (" + r.skipped + " unsupported chars skipped)." : "Done.");
    else setStatus((r && r.error) || "Failed.", true);
  } catch (e) {
    // Popup was closed/reloaded; typing continues in the background.
    setStatus("Typing in background…");
  }
  go.disabled = false;
});
