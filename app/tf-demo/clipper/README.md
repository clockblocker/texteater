# Textfresser Clipper

Zero-dependency Manifest V3 browser extension that sends the active tab's
rendered article HTML directly to Textfresser—so pages behind logins, cookie
walls, or client-side rendering open cleanly without server-side fetching.

## Install (unpacked)

Works in Chrome, Arc, Brave, and Edge with no build step:

1. Open your browser's extensions page (`chrome://extensions`,
   `arc://extensions`, `brave://extensions`, or `edge://extensions`) and enable
   **Developer mode**.
2. Click **Load unpacked** and select this `app/tf-demo/clipper` directory.
3. Open any German or Dutch article, click **Textfresser Clipper** in the
   toolbar, confirm the detected language and **App URL** (defaults to
   `http://127.0.0.1:5173`), and click **Send article to Textfresser**.

## Permissions

- `activeTab` and `scripting`: read the current tab's rendered DOM only when
  you click the clipper, then hand it off to your Textfresser tab.
- `storage`: remember your configured **App URL** in `chrome.storage.local`.
- Local dev origins (`http://127.0.0.1/*`, `http://localhost/*`) work without
  extra prompts; pointing **App URL** at another host prompts once for that
  origin only.
