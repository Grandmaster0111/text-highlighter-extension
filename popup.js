const COLORS = ["#ffeb3b", "#a7f3d0", "#fbb6ce", "#93c5fd", "#fdba74"];

async function init() {
  const { selectedColor } = await chrome.storage.local.get("selectedColor");
  const current = selectedColor || COLORS[0];

  const container = document.getElementById("swatches");
  COLORS.forEach((color) => {
    const btn = document.createElement("button");
    btn.className = "swatch" + (color === current ? " selected" : "");
    btn.style.backgroundColor = color;
    btn.title = color;
    btn.addEventListener("click", async () => {
      await chrome.storage.local.set({ selectedColor: color });
      container.querySelectorAll(".swatch").forEach((s) => s.classList.remove("selected"));
      btn.classList.add("selected");
    });
    container.appendChild(btn);
  });

  document.getElementById("clear-all").addEventListener("click", async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id) {
      chrome.tabs.sendMessage(tab.id, { type: "CLEAR_ALL" }).catch(() => {});
    }
  });
}

init();
