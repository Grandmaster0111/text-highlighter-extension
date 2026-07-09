// Highlights are restored across reloads by recording, for each selection,
// the child-index path from document.body to its start/end DOM nodes. This
// only survives if the page's DOM is the same shape on the next load (static
// content) - SPA-rendered or A/B-varying pages may fail to restore some marks.

function pageKey() {
  return "th:" + location.origin + location.pathname + location.search;
}

function getPath(node, root = document.body) {
  const path = [];
  let cur = node;
  while (cur && cur !== root) {
    const parent = cur.parentNode;
    if (!parent) return null;
    const idx = Array.prototype.indexOf.call(parent.childNodes, cur);
    if (idx < 0) return null;
    path.unshift(idx);
    cur = parent;
  }
  return cur === root ? path : null;
}

function getNodeByPath(path, root = document.body) {
  let cur = root;
  for (const idx of path) {
    if (!cur || !cur.childNodes || !cur.childNodes[idx]) return null;
    cur = cur.childNodes[idx];
  }
  return cur;
}

async function loadHighlights() {
  const data = await chrome.storage.local.get(pageKey());
  return data[pageKey()] || [];
}

async function saveHighlights(list) {
  await chrome.storage.local.set({ [pageKey()]: list });
}

function wrapRange(range, color, id) {
  const mark = document.createElement("mark");
  mark.className = "th-highlight";
  mark.dataset.thId = id;
  mark.style.backgroundColor = color;
  const frag = range.extractContents();
  mark.appendChild(frag);
  range.insertNode(mark);
  mark.addEventListener("click", onHighlightClick);
  return mark;
}

function onHighlightClick(e) {
  const mark = e.currentTarget;
  const id = mark.dataset.thId;
  const parent = mark.parentNode;
  while (mark.firstChild) parent.insertBefore(mark.firstChild, mark);
  parent.removeChild(mark);
  parent.normalize();
  removeHighlightFromStorage(id);
  e.stopPropagation();
  e.preventDefault();
}

async function removeHighlightFromStorage(id) {
  const list = await loadHighlights();
  await saveHighlights(list.filter((h) => h.id !== id));
}

async function addHighlight(range, color) {
  const startPath = getPath(range.startContainer);
  const endPath = getPath(range.endContainer);
  if (!startPath || !endPath) return;

  const id = "h-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
  const record = {
    id,
    startPath,
    startOffset: range.startOffset,
    endPath,
    endOffset: range.endOffset,
    color,
    text: range.toString(),
  };

  wrapRange(range, color, id);

  const list = await loadHighlights();
  list.push(record);
  await saveHighlights(list);
}

async function restoreHighlights() {
  const list = await loadHighlights();
  for (const rec of list) {
    try {
      const startNode = getNodeByPath(rec.startPath);
      const endNode = getNodeByPath(rec.endPath);
      if (!startNode || !endNode) continue;

      const startLen = startNode.length ?? startNode.childNodes.length;
      const endLen = endNode.length ?? endNode.childNodes.length;
      const range = document.createRange();
      range.setStart(startNode, Math.min(rec.startOffset, startLen));
      range.setEnd(endNode, Math.min(rec.endOffset, endLen));
      if (range.collapsed) continue;

      wrapRange(range, rec.color, rec.id);
    } catch (err) {
      // Page DOM changed since the highlight was created - skip it.
    }
  }
}

async function clearAll() {
  document.querySelectorAll(".th-highlight").forEach((mark) => {
    const parent = mark.parentNode;
    while (mark.firstChild) parent.insertBefore(mark.firstChild, mark);
    parent.removeChild(mark);
    parent.normalize();
  });
  await saveHighlights([]);
}

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === "HIGHLIGHT_SELECTION") {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
      const range = sel.getRangeAt(0).cloneRange();
      addHighlight(range, msg.color || "#ffeb3b");
      sel.removeAllRanges();
    }
  } else if (msg.type === "CLEAR_ALL") {
    clearAll();
  }
});

restoreHighlights();
