# Text Highlighter

A Chrome extension (Manifest V3) that highlights selected text on any web
page. Highlights persist across reloads and can be removed with a click.

## Features

- Right-click a selection → **Highlight selection**
- Or select text and press `Ctrl+Shift+H` (`Cmd+Shift+H` on Mac)
- Click a highlight to remove it
- Pick a highlight color from the toolbar popup
- "Clear highlights on this page" button in the popup

## Load it

1. Open `chrome://extensions`
2. Enable **Developer mode** (top right)
3. Click **Load unpacked** and select this folder
4. Select text on any page, then right-click → **Highlight selection**, or
   use the keyboard shortcut

You can change the shortcut at `chrome://extensions/shortcuts`.

## How persistence works

Each highlight is saved to `chrome.storage.local`, keyed by page URL
(origin + path + query string). The saved record stores a DOM "path"
(child-index path from `<body>` down to the selection's start/end nodes)
plus the character offsets, so it can be re-applied next time the page
loads.

**Limitation:** this only works if the page's DOM has the same shape on
reload. Pages that render content dynamically, lazy-load, A/B test, or
otherwise change their DOM structure between visits may fail to restore
some highlights — those are silently skipped rather than breaking the page.

## Files

- `manifest.json` — MV3 manifest, permissions, context menu/command config
- `background.js` — service worker: creates the context menu item, relays
  the highlight command/shortcut to the active tab's content script
- `content.js` — injected on every page: performs highlighting, persistence,
  restoration, and click-to-remove
- `content.css` — minimal styling for highlight `<mark>` elements
- `popup.html` / `popup.js` — toolbar popup for color choice and clearing
  highlights on the current page
