# Textfresser Clipper

Zero-dependency Manifest V3 browser extension in `app/tf-demo/clipper/` that
sends either the active tab's rendered article HTML or a YouTube video's timed
captions and chapters directly to Textfresser—so pages behind logins, cookie
walls, client-side rendering, or PO-token-gated YouTube videos open cleanly.

## Install (unpacked)

Works in Chrome, Arc, Brave, and Edge with no build step:

1. Open your browser's extensions page (`chrome://extensions`,
   `arc://extensions`, `brave://extensions`, or `edge://extensions`) and enable
   **Developer mode**.
2. Click **Load unpacked** and select the `app/tf-demo/clipper` directory.
3. Open any German or Dutch article or YouTube video, click **Textfresser
   Clipper** in the toolbar, confirm the detected language and **App URL**
   (defaults to `http://127.0.0.1:5173`), and click **Send**.

Public YouTube URLs can also be pasted directly into the Library's **Add a
text** dialog without installing the clipper.

## Verification

1. The browser opens or focuses the configured Textfresser tab.
2. Textfresser hands the clipped HTML or timed YouTube cues over via
   `window.postMessage` (no URL fragment/query payload), ingests the article or
   video book cleanly, and opens the new Scroll or Codex in the reader.

## Permissions

- `activeTab` and `scripting`: read the current tab's rendered DOM or YouTube
  caption track only when you click the clipper, then hand it off to your
  Textfresser tab.
- `storage`: remember your configured **App URL** in `chrome.storage.local`.
- Local dev origins (`http://127.0.0.1/*`, `http://localhost/*`) work without
  extra prompts; pointing **App URL** at another host prompts once for that
  origin only.
