// Shared helpers, loaded by the content script, popup and options page.

const G2F_DEFAULT_BASE = "~/projects";

// First path segments on github.com that are not user/org names.
const G2F_RESERVED = new Set([
  "about", "account", "apps", "blog", "codespaces", "collections", "contact",
  "customer-stories", "dashboard", "enterprise", "events", "explore", "features",
  "gist", "github-copilot", "issues", "login", "logout", "marketplace", "new",
  "notifications", "orgs", "organizations", "pricing", "pulls", "readme",
  "search", "security", "sessions", "settings", "signup", "site", "sponsors",
  "stars", "team", "topics", "trending", "users", "watching", "copilot", "models",
]);

/** Returns {owner, repo, cloneUrl} for a github.com repo URL, else null. */
function g2fParseRepo(href) {
  let url;
  try { url = new URL(href); } catch { return null; }
  if (url.hostname !== "github.com") return null;
  const parts = url.pathname.split("/").filter(Boolean);
  if (parts.length < 2) return null;
  const [owner, rawRepo] = parts;
  if (G2F_RESERVED.has(owner.toLowerCase())) return null;
  const repo = rawRepo.replace(/\.git$/, "");
  const ok = /^[A-Za-z0-9_.-]+$/;
  if (!ok.test(owner) || !ok.test(repo)) return null;
  return { owner, repo, cloneUrl: `https://github.com/${owner}/${repo}.git` };
}

function g2fBuildDest(base, repo) {
  const b = (base || G2F_DEFAULT_BASE).trim().replace(/\/+$/, "");
  return `${b}/${repo}`;
}

async function g2fGetBase() {
  const { baseFolder } = await chrome.storage.sync.get("baseFolder");
  return baseFolder || G2F_DEFAULT_BASE;
}

/** Sends a request to the native helper via the background worker. */
function g2fSend(msg) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ type: "g2f-native", payload: msg }, (resp) => {
      if (chrome.runtime.lastError) {
        resolve({ ok: false, error: chrome.runtime.lastError.message });
      } else {
        resolve(resp || { ok: false, error: "No response from extension." });
      }
    });
  });
}

/**
 * Builds the clone panel UI (shared by the in-page dropdown and the popup).
 * Returns the root element; onClose is called when Cancel is pressed.
 */
function g2fBuildPanel(repoInfo, initialDest, onClose) {
  const root = document.createElement("div");
  root.className = "g2f-panel";
  root.innerHTML = `
    <div class="g2f-title">Clone <b></b></div>
    <label class="g2f-label">Destination folder</label>
    <input class="g2f-input" type="text" spellcheck="false" />
    <div class="g2f-actions">
      <button class="g2f-btn g2f-cancel" type="button">Cancel</button>
      <button class="g2f-btn g2f-primary g2f-go" type="button">Clone</button>
    </div>
    <div class="g2f-status" hidden></div>
  `;
  root.querySelector(".g2f-title b").textContent = `${repoInfo.owner}/${repoInfo.repo}`;
  const input = root.querySelector(".g2f-input");
  const go = root.querySelector(".g2f-go");
  const cancel = root.querySelector(".g2f-cancel");
  const status = root.querySelector(".g2f-status");
  input.value = initialDest;

  const setStatus = (kind, text, extra) => {
    status.hidden = false;
    status.className = `g2f-status g2f-${kind}`;
    status.textContent = text;
    if (extra) status.appendChild(extra);
  };

  const run = async () => {
    const dest = input.value.trim();
    if (!dest) return;
    go.disabled = true;
    input.disabled = true;
    setStatus("busy", "Cloning…");
    const resp = await g2fSend({ action: "clone", url: repoInfo.cloneUrl, dest });
    go.disabled = false;
    input.disabled = false;
    if (resp.ok) {
      setStatus("ok", `✓ Cloned to ${resp.path}`);
    } else if (resp.exists) {
      const open = document.createElement("button");
      open.type = "button";
      open.className = "g2f-btn g2f-link";
      open.textContent = "Open existing";
      open.onclick = () => g2fSend({ action: "reveal", dest: resp.path });
      setStatus("err", `${resp.error} `, open);
    } else {
      setStatus("err", resp.error || "Clone failed.");
    }
  };

  go.addEventListener("click", run);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") run();
    if (e.key === "Escape") onClose && onClose();
  });
  cancel.addEventListener("click", () => onClose && onClose());
  return root;
}
