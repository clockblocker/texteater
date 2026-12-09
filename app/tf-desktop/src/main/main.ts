import { existsSync } from "node:fs";
import { join } from "node:path";
import * as Electron from "electron";
import {
	CONVEX_ENV_KEYS,
	SettingsUpdatePayloadSchema,
} from "../shared/config-schema.ts";
import {
	CONVEX_URL_ARG_PREFIX,
	DESKTOP_IPC,
	type SaveSettingsResult,
} from "../shared/desktop-bridge.ts";
import { needsProviderSetup } from "../shared/onboarding.ts";
import {
	killAllLocalConvexBackendsSync,
	type LocalConvexPaths,
	type RunningLocalConvex,
	startLocalConvexBackend,
	stopAllLocalConvexBackends,
} from "./convex-backend.ts";
import { installApplicationMenu } from "./menu.ts";
import {
	DESKTOP_ORIGIN,
	installDesktopProtocol,
	registerDesktopSchemePrivileges,
} from "./protocol.ts";
import { DesktopSecretStore } from "./secret-store.ts";
import { createSettingsWindow } from "./settings-window.ts";
import { readLoginShellEnv } from "./shell-env.ts";

// Must run synchronously before app.whenReady().
registerDesktopSchemePrivileges();

function convexBinaryName(): string {
	return process.platform === "win32"
		? "convex-local-backend.exe"
		: "convex-local-backend";
}

function resolveRuntimePaths(): {
	readonly distDir: string;
	readonly rendererDir: string;
	readonly bundledEnvPath?: string;
	readonly convexPaths: LocalConvexPaths;
} {
	const appRoot = Electron.app.getAppPath();
	// Never rely on `__dirname`: Bun.build statically inlines `__dirname` to the source path.
	const distDir = join(appRoot, "dist");
	const userDataDir = Electron.app.getPath("userData");
	const isPackaged = Electron.app.isPackaged;

	const rendererDir =
		process.env.TF_DESKTOP_RENDERER_DIR ?? join(appRoot, "renderer");
	const binaryPath =
		process.env.TF_DESKTOP_CONVEX_BINARY ??
		(isPackaged
			? join(process.resourcesPath, "bin", convexBinaryName())
			: join(appRoot, ".cache", "convex-bin", convexBinaryName()));
	const bundleDir =
		process.env.TF_DESKTOP_CONVEX_BUNDLE_DIR ??
		(isPackaged
			? join(process.resourcesPath, "convex")
			: join(appRoot, "dist", "convex"));

	const bundledNodeDir = isPackaged
		? join(process.resourcesPath, "node-bin")
		: undefined;
	const bundledEnvCandidate =
		process.env.TF_DESKTOP_BUNDLED_ENV ?? join(bundleDir, "bundled.env");
	const seedDirCandidate =
		process.env.TF_DESKTOP_SEED_CONVEX_DIR ?? join(bundleDir, "seed");

	return {
		distDir,
		rendererDir,
		bundledEnvPath: existsSync(bundledEnvCandidate)
			? bundledEnvCandidate
			: undefined,
		convexPaths: {
			binaryPath,
			bundlePath: join(bundleDir, "push-request.json.br"),
			manifestPath: join(bundleDir, "manifest.json"),
			userDataDir,
			electronExecutablePath: process.execPath,
			bundledNodeDir:
				bundledNodeDir && existsSync(bundledNodeDir)
					? bundledNodeDir
					: undefined,
			seedDir: existsSync(seedDirCandidate)
				? seedDirCandidate
				: undefined,
		},
	};
}

function buildSplashDataUrl(message: string): string {
	const escaped = message
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;");
	const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  :root { color-scheme: dark light; }
  body {
    margin: 0;
    height: 100vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 10px;
    font: 14px/1.4 -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
    background: #141416;
    color: #e5e7eb;
  }
  @media (prefers-color-scheme: light) {
    body { background: #f8f8f9; color: #1f2937; }
  }
  .title { font-size: 16px; font-weight: 600; }
  .msg { font-size: 13px; opacity: 0.72; }
</style>
</head>
<body>
  <div class="title">Textfresser</div>
  <div class="msg">${escaped}</div>
</body>
</html>`;
	return `data:text/html;charset=utf-8,${encodeURIComponent(html)}`;
}

type QuitPhase = "running" | "waiting" | "allowed";
const SHUTDOWN_STALL_TIMEOUT_MS = 8_000;

let mainWindow: Electron.BrowserWindow | null = null;
let settingsWindow: Electron.BrowserWindow | null = null;
let runningBackend: RunningLocalConvex | null = null;
let quitPhase: QuitPhase = "running";
let quitStartedAt = 0;
let isRestartingBackend = false;
let initialStartupComplete = false;
let restartPromise: Promise<void> | null = null;
let restartQueued = false;
const shutdownController = new AbortController();

function isShuttingDown(): boolean {
	return quitPhase !== "running" || shutdownController.signal.aborted;
}

function destroyAllWindows(): void {
	for (const win of Electron.BrowserWindow.getAllWindows()) {
		if (!win.isDestroyed()) {
			win.destroy();
		}
	}
	mainWindow = null;
	settingsWindow = null;
}

async function resolveMergedProcessEnv(): Promise<
	Record<string, string | undefined>
> {
	const loginShellEnv =
		process.env.TF_DESKTOP_SMOKE_TEST === "1"
			? {}
			: await readLoginShellEnv({ keys: CONVEX_ENV_KEYS });
	const mergedEnv: Record<string, string | undefined> = {
		...loginShellEnv,
	};
	for (const [key, value] of Object.entries(process.env)) {
		if (value !== undefined && value.trim() !== "") {
			mergedEnv[key] = value;
		}
	}
	return mergedEnv;
}

function attachSmokeTestProbe(
	loadedMain: Electron.BrowserWindow,
	openSettings: () => void,
): void {
	loadedMain.webContents.once("did-finish-load", () => {
		void (async () => {
			const bridgeUrl = (await loadedMain.webContents.executeJavaScript(
				"window.tfDesktop?.convexUrl ?? ''",
			)) as string;
			openSettings();
			const loadedSettings = settingsWindow;
			let settingsUrl = "";
			if (loadedSettings) {
				await new Promise<void>((resolveLoad) => {
					loadedSettings.webContents.once("did-finish-load", () =>
						resolveLoad(),
					);
				});
				// Wait for async getSettings() IPC to populate #backend-url.
				settingsUrl =
					(await loadedSettings.webContents.executeJavaScript(`
						new Promise((resolve) => {
							const check = () => {
								const el = document.getElementById("backend-url");
								if (el && el.textContent && el.textContent.startsWith("http://")) {
									resolve(el.textContent);
								} else {
									setTimeout(check, 25);
								}
							};
							check();
						})
					`)) as string;
			}
			process.stdout.write(
				`[tf-desktop] READY convexUrl=${runningBackend?.cloudUrl ?? ""} bridgeUrl=${bridgeUrl} settingsUrl=${settingsUrl}\n`,
			);
		})();
	});
}

function createSplashWindow(): Electron.BrowserWindow {
	const win = new Electron.BrowserWindow({
		width: 420,
		height: 240,
		resizable: false,
		frame: false,
		center: true,
		show: true,
		webPreferences: {
			contextIsolation: true,
			nodeIntegration: false,
			sandbox: true,
		},
	});
	void win.loadURL(buildSplashDataUrl("Starting local Convex backend..."));
	return win;
}

function createMainWindow(options: {
	readonly distDir: string;
	readonly convexUrl: string;
	readonly startUrl: string;
}): Electron.BrowserWindow {
	const win = new Electron.BrowserWindow({
		width: 1280,
		height: 840,
		minWidth: 900,
		minHeight: 600,
		title: "Textfresser",
		titleBarStyle:
			process.platform === "darwin" ? "hiddenInset" : "default",
		backgroundColor: "#141416",
		show: false,
		webPreferences: {
			preload: join(options.distDir, "preload.cjs"),
			contextIsolation: true,
			nodeIntegration: false,
			sandbox: true,
			additionalArguments: [
				`${CONVEX_URL_ARG_PREFIX}${options.convexUrl}`,
			],
		},
	});

	win.once("ready-to-show", () => {
		win.show();
	});

	win.webContents.setWindowOpenHandler(({ url }) => {
		if (url.startsWith("http://") || url.startsWith("https://")) {
			void Electron.shell.openExternal(url);
		}
		return { action: "deny" };
	});

	win.webContents.on("will-navigate", (event, url) => {
		if (
			!url.startsWith(DESKTOP_ORIGIN) &&
			!url.startsWith(options.startUrl)
		) {
			event.preventDefault();
			if (url.startsWith("http://") || url.startsWith("https://")) {
				void Electron.shell.openExternal(url);
			}
		}
	});

	win.on("closed", () => {
		if (mainWindow === win) {
			mainWindow = null;
			if (
				!isRestartingBackend &&
				quitPhase === "running" &&
				settingsWindow &&
				!settingsWindow.isDestroyed()
			) {
				settingsWindow.close();
			}
		}
	});

	win.webContents.on(
		"did-fail-load",
		(_event, errorCode, errorDescription, validatedURL) => {
			process.stderr.write(
				`[tf-desktop] Main window failed to load ${validatedURL}: (${errorCode}) ${errorDescription}\n`,
			);
		},
	);

	void win.loadURL(options.startUrl);
	return win;
}

const singleInstanceLock = Electron.app.requestSingleInstanceLock();
if (!singleInstanceLock) {
	Electron.app.quit();
} else {
	Electron.app.on("second-instance", () => {
		if (mainWindow) {
			if (mainWindow.isMinimized()) mainWindow.restore();
			mainWindow.focus();
		}
	});

	void Electron.app.whenReady().then(async () => {
		const runtimePaths = resolveRuntimePaths();
		const devRendererUrl = process.env.TF_DESKTOP_DEV_SERVER_URL?.trim();
		const startUrl =
			devRendererUrl && devRendererUrl !== ""
				? devRendererUrl
				: `${DESKTOP_ORIGIN}/`;

		if (!devRendererUrl) {
			installDesktopProtocol(runtimePaths.rendererDir);
		}

		const splash = createSplashWindow();

		const mergedEnv = await resolveMergedProcessEnv();
		if (isShuttingDown()) {
			if (!splash.isDestroyed()) splash.close();
			return;
		}

		const secretStore = new DesktopSecretStore({
			userDataDir: runtimePaths.convexPaths.userDataDir,
			safeStorage: Electron.safeStorage,
			processEnv: mergedEnv,
			bundledEnvPath: runtimePaths.bundledEnvPath,
		});

		const openSettings = () => {
			if (settingsWindow && !settingsWindow.isDestroyed()) {
				settingsWindow.focus();
				return;
			}
			settingsWindow = createSettingsWindow({
				parent: mainWindow,
				distDir: runtimePaths.distDir,
			});
			settingsWindow.on("closed", () => {
				settingsWindow = null;
			});
		};

		const openDataDir = () => {
			void Electron.shell.openPath(runtimePaths.convexPaths.userDataDir);
		};

		const runRestartOnce = async (): Promise<void> => {
			if (isShuttingDown()) {
				return;
			}
			const previous = runningBackend;
			runningBackend = null;
			if (previous) {
				await previous.stop();
			}
			if (isShuttingDown()) {
				return;
			}
			const nextBackend = await startLocalConvexBackend({
				paths: runtimePaths.convexPaths,
				secretStore,
				signal: shutdownController.signal,
			});
			if (isShuttingDown()) {
				await nextBackend.stop();
				return;
			}
			runningBackend = nextBackend;
			const previousWindow = mainWindow;
			const nextWindow = createMainWindow({
				distDir: runtimePaths.distDir,
				convexUrl: nextBackend.cloudUrl,
				startUrl,
			});
			mainWindow = nextWindow;
			if (previousWindow && !previousWindow.isDestroyed()) {
				previousWindow.close();
			}
		};

		const restartBackendAndReload = (options?: {
			readonly forceRerunIfInFlight?: boolean;
		}): Promise<void> => {
			if (isShuttingDown() || !initialStartupComplete) {
				return Promise.resolve();
			}
			if (restartPromise) {
				if (options?.forceRerunIfInFlight) {
					restartQueued = true;
				}
				return restartPromise;
			}
			isRestartingBackend = true;
			restartPromise = (async () => {
				try {
					do {
						restartQueued = false;
						await runRestartOnce();
					} while (restartQueued && !isShuttingDown());
				} finally {
					restartQueued = false;
					restartPromise = null;
					isRestartingBackend = false;
				}
			})();
			return restartPromise;
		};

		installApplicationMenu({
			openSettings,
			openDataDir,
			restartBackend: () => {
				void restartBackendAndReload().catch((error) => {
					process.stderr.write(
						`[tf-desktop] Failed to restart local Convex backend: ${error instanceof Error ? error.message : String(error)}\n`,
					);
				});
			},
			toggleDevTools: () => {
				mainWindow?.webContents.toggleDevTools();
			},
		});

		Electron.ipcMain.handle(DESKTOP_IPC.openSettings, () => {
			openSettings();
		});

		Electron.ipcMain.handle(DESKTOP_IPC.getSettings, () => {
			return secretStore.buildSnapshot(runningBackend?.cloudUrl ?? "");
		});

		Electron.ipcMain.handle(
			DESKTOP_IPC.saveSettings,
			async (
				_event,
				rawPayload: unknown,
			): Promise<SaveSettingsResult> => {
				const parsed =
					SettingsUpdatePayloadSchema.safeParse(rawPayload);
				if (!parsed.success) {
					return {
						ok: false,
						restarted: false,
						error: "Invalid settings payload.",
						snapshot: secretStore.buildSnapshot(
							runningBackend?.cloudUrl ?? "",
						),
					};
				}
				secretStore.applySettingsUpdate(parsed.data);
				try {
					// Restart local Convex so "use node" actions observe updated env vars.
					await restartBackendAndReload({
						forceRerunIfInFlight: true,
					});
					return {
						ok: true,
						restarted: true,
						snapshot: secretStore.buildSnapshot(
							runningBackend?.cloudUrl ?? "",
						),
					};
				} catch (error) {
					return {
						ok: false,
						restarted: false,
						error:
							error instanceof Error
								? error.message
								: String(error),
						snapshot: secretStore.buildSnapshot(
							runningBackend?.cloudUrl ?? "",
						),
					};
				}
			},
		);

		Electron.ipcMain.handle(DESKTOP_IPC.openDataDir, () => {
			openDataDir();
		});

		Electron.ipcMain.handle(DESKTOP_IPC.restartBackend, async () => {
			await restartBackendAndReload();
			return { ok: true };
		});

		try {
			const startedBackend = await startLocalConvexBackend({
				paths: runtimePaths.convexPaths,
				secretStore,
				signal: shutdownController.signal,
				onProgress: (message) => {
					if (!splash.isDestroyed()) {
						void splash.loadURL(buildSplashDataUrl(message));
					}
				},
			});
			if (isShuttingDown()) {
				await startedBackend.stop();
				return;
			}
			runningBackend = startedBackend;
			initialStartupComplete = true;

			mainWindow = createMainWindow({
				distDir: runtimePaths.distDir,
				convexUrl: runningBackend.cloudUrl,
				startUrl,
			});

			mainWindow.once("ready-to-show", () => {
				if (!splash.isDestroyed()) splash.close();
			});

			if (process.env.TF_DESKTOP_SMOKE_TEST === "1") {
				attachSmokeTestProbe(mainWindow, openSettings);
			} else {
				const snapshot = secretStore.buildSnapshot(
					runningBackend.cloudUrl,
				);
				if (needsProviderSetup(snapshot)) {
					mainWindow.once("ready-to-show", () => {
						openSettings();
					});
				}
			}
		} catch (error) {
			if (!splash.isDestroyed()) splash.close();
			if (isShuttingDown()) {
				return;
			}
			const message =
				error instanceof Error ? error.message : String(error);
			const logPath = join(
				runtimePaths.convexPaths.userDataDir,
				"logs",
				"convex-backend.log",
			);
			if (process.env.TF_DESKTOP_SMOKE_TEST === "1") {
				process.stderr.write(
					`[tf-desktop] Startup failed: ${message}\nLogs: ${logPath}\n`,
				);
			} else {
				Electron.dialog.showErrorBox(
					"Textfresser failed to start",
					`${message}\n\nLogs: ${logPath}`,
				);
			}
			Electron.app.exit(1);
		}
	});

	Electron.app.on("activate", () => {
		if (quitPhase !== "running") return;
		if (!mainWindow && runningBackend) {
			const runtimePaths = resolveRuntimePaths();
			const devRendererUrl =
				process.env.TF_DESKTOP_DEV_SERVER_URL?.trim();
			const startUrl =
				devRendererUrl && devRendererUrl !== ""
					? devRendererUrl
					: `${DESKTOP_ORIGIN}/`;
			mainWindow = createMainWindow({
				distDir: runtimePaths.distDir,
				convexUrl: runningBackend.cloudUrl,
				startUrl,
			});
		}
	});

	Electron.app.on("window-all-closed", () => {
		if (isRestartingBackend || quitPhase !== "running") return;
		Electron.app.quit();
	});

	Electron.app.on("before-quit", (event) => {
		if (quitPhase === "allowed") return;
		event.preventDefault();
		if (quitPhase === "waiting") {
			if (Date.now() - quitStartedAt >= SHUTDOWN_STALL_TIMEOUT_MS) {
				killAllLocalConvexBackendsSync();
				Electron.app.exit(0);
			}
			return;
		}
		quitPhase = "waiting";
		quitStartedAt = Date.now();
		shutdownController.abort();
		runningBackend = null;
		// Close all windows immediately so the app feels snappy on quit while
		// the local Convex process tree finishes shutting down.
		destroyAllWindows();
		void stopAllLocalConvexBackends().finally(() => {
			quitPhase = "allowed";
			Electron.app.quit();
		});
	});

	process.on("exit", () => {
		killAllLocalConvexBackendsSync();
	});

	if (process.platform !== "win32") {
		const handleTerminationSignal = () => {
			if (quitPhase === "waiting") {
				if (Date.now() - quitStartedAt >= SHUTDOWN_STALL_TIMEOUT_MS) {
					killAllLocalConvexBackendsSync();
					Electron.app.exit(0);
				}
				return;
			}
			if (quitPhase === "running") {
				Electron.app.quit();
			}
		};
		process.on("SIGINT", handleTerminationSignal);
		process.on("SIGTERM", handleTerminationSignal);
	}
}
