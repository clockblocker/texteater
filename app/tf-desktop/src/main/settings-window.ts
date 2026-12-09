import { join } from "node:path";
import * as Electron from "electron";

export function buildSettingsHtml(): string {
	return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Textfresser Local Settings</title>
<style>
  :root {
    color-scheme: dark light;
    --bg: #141416;
    --surface: #1d1e22;
    --border: rgba(255, 255, 255, 0.12);
    --fg: #f3f4f6;
    --muted: #9ca3af;
    --accent: #60a5fa;
    --ok: #34d399;
    --warn: #f59e0b;
    --err: #f87171;
  }
  @media (prefers-color-scheme: light) {
    :root {
      --bg: #f7f7f8;
      --surface: #ffffff;
      --border: rgba(0, 0, 0, 0.12);
      --fg: #111827;
      --muted: #6b7280;
      --accent: #2563eb;
      --ok: #059669;
      --warn: #b45309;
      --err: #dc2626;
    }
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 20px;
    font: 13px/1.45 -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
    background: var(--bg);
    color: var(--fg);
  }
  h1 { margin: 0 0 4px; font-size: 16px; font-weight: 600; }
  .subtitle { margin: 0 0 16px; color: var(--muted); font-size: 12px; }
  .card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 14px;
    margin-bottom: 14px;
  }
  .meta-row {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    font-size: 12px;
    margin-bottom: 6px;
  }
  .meta-row:last-child { margin-bottom: 0; }
  .meta-label { color: var(--muted); flex-shrink: 0; }
  .meta-value {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .field { margin-bottom: 12px; }
  .field:last-child { margin-bottom: 0; }
  .field-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 4px;
  }
  label { font-weight: 500; }
  .badge { font-size: 11px; color: var(--muted); }
  .badge[data-state="ok"] { color: var(--ok); }
  .badge[data-state="missing"] { color: var(--warn); }
  input[type="password"], input[type="text"] {
    width: 100%;
    padding: 7px 10px;
    border-radius: 6px;
    border: 1px solid var(--border);
    background: var(--bg);
    color: var(--fg);
    font: 12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  }
  .inline-check {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 6px;
    font-size: 12px;
    color: var(--muted);
    font-weight: 400;
  }
  .toggle-row {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;
    font-weight: 400;
  }
  .actions {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    margin-top: 12px;
  }
  .actions-left { display: flex; gap: 8px; }
  button {
    padding: 7px 13px;
    border-radius: 7px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--fg);
    font: 12px/1.2 inherit;
    font-weight: 500;
    cursor: pointer;
  }
  button.primary {
    background: var(--accent);
    border-color: transparent;
    color: #fff;
  }
  button:disabled { opacity: 0.55; cursor: default; }
  #status-banner {
    min-height: 18px;
    margin-top: 10px;
    font-size: 12px;
    color: var(--muted);
  }
  #status-banner[data-kind="ok"] { color: var(--ok); }
  #status-banner[data-kind="error"] { color: var(--err); }
</style>
</head>
<body>
  <h1>Textfresser Local Settings</h1>
  <p class="subtitle">Keys use OS encryption when available; otherwise settings are plaintext. Synced keys may also be stored in the local database. Backups contain secrets; protect the entire data folder. OS-encrypted keys may not transfer to another machine.</p>

  <div class="card">
    <div class="meta-row">
      <span class="meta-label">Local Convex</span>
      <span class="meta-value" id="backend-url">...</span>
    </div>
    <div class="meta-row">
      <span class="meta-label">Data folder</span>
      <span class="meta-value" id="data-dir">...</span>
    </div>
    <div class="meta-row">
      <span class="meta-label">Key storage</span>
      <span class="meta-value" id="storage-mode">...</span>
    </div>
  </div>

  <div class="card">
    <p>Jev / TypeSafe handles intake and analysis with TYPESAFE_API_KEY. Fresh generated Cards and explanations need a separate OPENAI_API_KEY with API access and billing. A ChatGPT subscription is not an API key.</p>
    <p>Knowledge production is off by default: explicitly opt in below to enable generation. A configured key is not proof of model access. Intake and generation can send your text to external providers and incur charges when used.</p>
    <p>The library stays in this local data folder. Before updating, quit the app and keep a complete backup with the matching app version. Automatic pre-upgrade snapshots cover the convex directory, not OS key portability or guaranteed schema compatibility.</p>
  </div>
  <form id="settings-form">
    <div class="card">
      <div class="field">
        <div class="field-header">
          <label for="typesafe-key">TYPESAFE_API_KEY</label>
          <span class="badge" id="typesafe-status">...</span>
        </div>
        <input id="typesafe-key" type="password" autocomplete="off" placeholder="Leave blank to keep existing key" />
        <label class="inline-check">
          <input id="clear-typesafe" type="checkbox" /> Clear saved TYPESAFE_API_KEY
        </label>
      </div>

      <div class="field">
        <div class="field-header">
          <label for="openai-key">OPENAI_API_KEY</label>
          <span class="badge" id="openai-status">...</span>
        </div>
        <input id="openai-key" type="password" autocomplete="off" placeholder="Leave blank to keep existing key" />
        <label class="inline-check">
          <input id="clear-openai" type="checkbox" /> Clear saved OPENAI_API_KEY
        </label>
      </div>
    </div>

    <div class="card">
      <label class="toggle-row">
        <input id="knowledge-production" type="checkbox" />
        Enable knowledge production (TF_KNOWLEDGE_PRODUCTION=1)
      </label>
      <label class="toggle-row">
        <input id="local-admin" type="checkbox" />
        Enable local data reset controls (TF_ADMIN=1)
      </label>
      <label class="toggle-row">
        <input id="inspection" type="checkbox" />
        Enable Resolution Inspector capture (TF_INSPECTION=1)
      </label>
      <div class="field">
        <div class="field-header">
          <label for="deadline-ms">Click deadline (ms, optional)</label>
        </div>
        <input id="deadline-ms" type="text" placeholder="15000" />
      </div>
    </div>

    <div class="actions">
      <div class="actions-left">
        <button type="button" id="open-dir-button">Open Data Folder</button>
        <button type="button" id="restart-button">Restart Backend</button>
      </div>
      <button type="submit" class="primary" id="save-button">Save &amp; Apply</button>
    </div>
    <div id="status-banner" role="status"></div>
  </form>

  <script src="./settings-renderer.js"></script>
</body>
</html>`;
}

export function createSettingsWindow(options: {
	readonly parent: Electron.BrowserWindow | null;
	readonly distDir: string;
}): Electron.BrowserWindow {
	const win = new Electron.BrowserWindow({
		width: 520,
		height: 760,
		resizable: true,
		minimizable: false,
		maximizable: false,
		title: "Textfresser Settings",
		backgroundColor: "#141416",
		parent: options.parent ?? undefined,
		show: false,
		webPreferences: {
			preload: join(options.distDir, "settings-preload.cjs"),
			contextIsolation: true,
			nodeIntegration: false,
			sandbox: true,
		},
	});

	win.webContents.on(
		"did-fail-load",
		(_event, errorCode, errorDescription, validatedURL) => {
			process.stderr.write(
				`[tf-desktop] Settings window failed to load ${validatedURL}: (${errorCode}) ${errorDescription}\n`,
			);
		},
	);

	win.once("ready-to-show", () => {
		win.show();
	});
	void win.loadFile(join(options.distDir, "settings.html"));
	return win;
}
