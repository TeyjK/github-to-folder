const HOST = "com.github_to_folder.helper";

const SETUP_HINT =
  "The helper app isn't installed. Run host/install.sh from the project folder, then restart Chrome.";

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type !== "g2f-native") return false;
  chrome.runtime.sendNativeMessage(HOST, msg.payload, (resp) => {
    const err = chrome.runtime.lastError;
    if (err) {
      const text = /not found|forbidden/i.test(err.message) ? SETUP_HINT : err.message;
      sendResponse({ ok: false, error: text });
    } else {
      sendResponse(resp || { ok: false, error: "Empty response from helper." });
    }
  });
  return true; // keep the channel open for the async reply
});
