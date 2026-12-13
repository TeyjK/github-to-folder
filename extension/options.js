(async () => {
  const input = document.getElementById("base");
  const saved = document.getElementById("saved");
  input.value = await g2fGetBase();

  const save = async () => {
    const value = input.value.trim() || G2F_DEFAULT_BASE;
    input.value = value;
    await chrome.storage.sync.set({ baseFolder: value });
    saved.hidden = false;
    setTimeout(() => (saved.hidden = true), 1500);
  };
  document.getElementById("save").addEventListener("click", save);
  input.addEventListener("keydown", (e) => e.key === "Enter" && save());

  const status = document.getElementById("helperStatus");
  document.getElementById("check").addEventListener("click", async () => {
    const resp = await g2fSend({ action: "ping" });
    status.hidden = false;
    if (resp.ok && resp.git) {
      status.className = "g2f-status g2f-ok";
      status.textContent = `✓ Helper is installed. Using git at ${resp.git}`;
    } else if (resp.ok) {
      status.className = "g2f-status g2f-err";
      status.textContent = "Helper is installed, but git was not found.";
    } else {
      status.className = "g2f-status g2f-err";
      status.textContent = resp.error;
    }
  });
})();
