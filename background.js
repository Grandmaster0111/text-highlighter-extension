chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "highlight-selection",
    title: "Highlight selection",
    contexts: ["selection"],
  });
});

async function getColor() {
  const { selectedColor } = await chrome.storage.local.get("selectedColor");
  return selectedColor || "#ffeb3b";
}

async function sendHighlight(tabId) {
  const color = await getColor();
  chrome.tabs.sendMessage(tabId, { type: "HIGHLIGHT_SELECTION", color }).catch(() => {});
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== "highlight-selection" || !tab?.id) return;
  sendHighlight(tab.id);
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== "highlight-selection") return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;
  sendHighlight(tab.id);
});
