import * as Electron from "electron";
import {
	CONVEX_URL_ARG_PREFIX,
	DESKTOP_IPC,
	type MainWindowBridge,
} from "../shared/desktop-bridge.ts";

function readConvexUrlFromArgv(): string {
	const arg = process.argv.find((entry) =>
		entry.startsWith(CONVEX_URL_ARG_PREFIX),
	);
	return arg ? arg.slice(CONVEX_URL_ARG_PREFIX.length) : "";
}

const bridge: MainWindowBridge = {
	convexUrl: readConvexUrlFromArgv(),
	openSettings: () => Electron.ipcRenderer.invoke(DESKTOP_IPC.openSettings),
};

Electron.contextBridge.exposeInMainWorld("tfDesktop", bridge);
