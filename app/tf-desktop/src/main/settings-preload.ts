import * as Electron from "electron";
import type { SettingsUpdatePayload } from "../shared/config-schema.ts";
import {
	DESKTOP_IPC,
	type SettingsWindowBridge,
} from "../shared/desktop-bridge.ts";

const bridge: SettingsWindowBridge = {
	getSettings: () => Electron.ipcRenderer.invoke(DESKTOP_IPC.getSettings),
	saveSettings: (payload: SettingsUpdatePayload) =>
		Electron.ipcRenderer.invoke(DESKTOP_IPC.saveSettings, payload),
	openDataDir: () => Electron.ipcRenderer.invoke(DESKTOP_IPC.openDataDir),
	restartBackend: () =>
		Electron.ipcRenderer.invoke(DESKTOP_IPC.restartBackend),
};

Electron.contextBridge.exposeInMainWorld("tfDesktopSettings", bridge);
