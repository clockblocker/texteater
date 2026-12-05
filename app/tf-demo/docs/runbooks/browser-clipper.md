# Textfresser Clipper

Zero-dependency Manifest V3 browser extension in `app/tf-demo/clipper/` that
sends the active tab's rendered article HTML—or a YouTube video's timed German
or Dutch caption transcript—directly to Textfresser without server-side
fetching.

## Install (unpacked)

Works in Chrome, Arc, Brave, and Edge with no build step:

1. Open your browser's extensions page (`chrome://extensions`,
   `arc://extensions`, `brave://extensions`, or `edge://extensions`) and enable
   **Developer mode**.
2. Click **Load unpacked** and select the `app/tf-demo/clipper` directory (or
   click **Reload** on the extension card after pulling updates).
3. Open any German or Dutch article—or any YouTube watch page with German or
   Dutch captions—click **Textfresser Clipper** in the toolbar, confirm the
   detected language and **App URL** (defaults to `http://127.0.0.1:5173`), and
   click **Send article to Textfresser** / **Send video & transcript to
   Textfresser**.

## Verification

1. The browser opens or focuses the configured Textfresser tab.
2. For articles, Textfresser hands the clipped HTML over via `window.postMessage`
   (no URL fragment/query payload), ingests the article cleanly, and opens the
   new text in the reader.
3. For YouTube videos, Textfresser imports the timed transcript with an embedded
   synced YouTube player above the reading column—clicking any timestamp seeks
   the video, playing highlights the active sentence, and tapping a word pauses
   playback automatically.

## Permissions

- `activeTab` and `scripting`: read the current tab's rendered DOM only when
  you click the clipper, then hand it off to your Textfresser tab.
- `storage`: remember your configured **App URL** in `chrome.storage.local`.
- Local dev origins (`http://127.0.0.1/*`, `http://localhost/*`) work without
  extra prompts; pointing **App URL** at another host prompts once for that
  origin only.
