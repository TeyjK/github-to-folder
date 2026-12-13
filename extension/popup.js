(async () => {
  const root = document.getElementById("root");
  document.getElementById("settings").addEventListener("click", (e) => {
    e.preventDefault();
    chrome.runtime.openOptionsPage();
  });

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const info = tab?.url ? g2fParseRepo(tab.url) : null;
  if (!info) {
    root.innerHTML = '<div class="note">Open a GitHub repository page to clone it.</div>';
    return;
  }
  const base = await g2fGetBase();
  const panel = g2fBuildPanel(info, g2fBuildDest(base, info.repo), () => window.close());
  root.appendChild(panel);
  const input = panel.querySelector(".g2f-input");
  input.focus();
  input.select();
})();
