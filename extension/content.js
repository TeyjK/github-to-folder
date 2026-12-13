// Injects a "Clone to folder" button on GitHub repository pages.

(() => {
  const BTN_ID = "g2f-button-wrap";

  function findCodeButton() {
    // GitHub's green "Code" button; try a few selectors as the markup changes over time.
    const candidates = [
      'button[data-variant="primary"][aria-haspopup="true"]',
      "get-repo summary",
      'button[id^="code-button"]',
    ];
    for (const sel of candidates) {
      for (const el of document.querySelectorAll(sel)) {
        if (/\bCode\b/.test(el.textContent || "")) return el;
      }
    }
    return null;
  }

  function removeButton() {
    document.getElementById(BTN_ID)?.remove();
  }

  function closePanel(wrap) {
    wrap.querySelector(".g2f-panel")?.remove();
  }

  async function togglePanel(wrap, info) {
    if (wrap.querySelector(".g2f-panel")) return closePanel(wrap);
    const base = await g2fGetBase();
    const panel = g2fBuildPanel(info, g2fBuildDest(base, info.repo), () => closePanel(wrap));
    wrap.appendChild(panel);
    const input = panel.querySelector(".g2f-input");
    input.focus();
    input.select();
  }

  function ensureButton() {
    const info = g2fParseRepo(location.href);
    const existing = document.getElementById(BTN_ID);
    if (!info) return removeButton();
    if (existing && existing.dataset.repo === `${info.owner}/${info.repo}`) {
      // Re-anchor if a floating fallback was used and the Code button has since appeared.
      if (!existing.classList.contains("g2f-floating") || !findCodeButton()) return;
    }
    removeButton();

    const wrap = document.createElement("div");
    wrap.id = BTN_ID;
    wrap.dataset.repo = `${info.owner}/${info.repo}`;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "g2f-trigger";
    btn.textContent = "⬇ Clone to folder";
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      togglePanel(wrap, info);
    });
    wrap.appendChild(btn);

    const code = findCodeButton();
    const anchor = code?.closest("get-repo, details, div") || null;
    if (code && anchor?.parentElement) {
      wrap.classList.add("g2f-inline");
      anchor.parentElement.insertBefore(wrap, anchor.nextSibling);
    } else {
      wrap.classList.add("g2f-floating");
      document.body.appendChild(wrap);
    }
  }

  // Close the panel when clicking elsewhere.
  document.addEventListener("click", (e) => {
    const wrap = document.getElementById(BTN_ID);
    if (wrap && !wrap.contains(e.target)) closePanel(wrap);
  });

  // GitHub navigates without full page loads, so watch for changes.
  let scheduled = false;
  const schedule = () => {
    if (scheduled) return;
    scheduled = true;
    setTimeout(() => { scheduled = false; ensureButton(); }, 300);
  };
  document.addEventListener("turbo:load", schedule);
  window.addEventListener("popstate", schedule);
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  ensureButton();
})();
