import * as Electron from "electron";

export interface ApplicationMenuActions {
	readonly openSettings: () => void;
	readonly openDataDir: () => void;
	readonly restartBackend: () => void;
	readonly toggleDevTools: () => void;
}

export function installApplicationMenu(actions: ApplicationMenuActions): void {
	const isMac = process.platform === "darwin";

	const template: Electron.MenuItemConstructorOptions[] = [
		...(isMac
			? [
					{
						label: Electron.app.name,
						submenu: [
							{ role: "about" as const },
							{ type: "separator" as const },
							{
								label: "Settings & API Keys…",
								accelerator: "CmdOrCtrl+,",
								click: actions.openSettings,
							},
							{
								label: "Open Local Data Folder",
								click: actions.openDataDir,
							},
							{
								label: "Restart Local Convex Backend",
								click: actions.restartBackend,
							},
							{ type: "separator" as const },
							{ role: "services" as const },
							{ type: "separator" as const },
							{ role: "hide" as const },
							{ role: "hideOthers" as const },
							{ role: "unhide" as const },
							{ type: "separator" as const },
							{ role: "quit" as const },
						],
					},
				]
			: []),
		{
			label: "File",
			submenu: [
				...(!isMac
					? [
							{
								label: "Settings & API Keys…",
								accelerator: "CmdOrCtrl+,",
								click: actions.openSettings,
							},
							{
								label: "Open Local Data Folder",
								click: actions.openDataDir,
							},
							{
								label: "Restart Local Convex Backend",
								click: actions.restartBackend,
							},
							{ type: "separator" as const },
						]
					: []),
				isMac ? { role: "close" as const } : { role: "quit" as const },
			],
		},
		{
			label: "Edit",
			submenu: [
				{ role: "undo" as const },
				{ role: "redo" as const },
				{ type: "separator" as const },
				{ role: "cut" as const },
				{ role: "copy" as const },
				{ role: "paste" as const },
				{ role: "selectAll" as const },
			],
		},
		{
			label: "View",
			submenu: [
				{ role: "reload" as const },
				{ role: "forceReload" as const },
				{
					label: "Toggle Developer Tools",
					accelerator: isMac ? "Alt+Command+I" : "Ctrl+Shift+I",
					click: actions.toggleDevTools,
				},
				{ type: "separator" as const },
				{ role: "resetZoom" as const },
				{ role: "zoomIn" as const },
				{ role: "zoomOut" as const },
				{ type: "separator" as const },
				{ role: "togglefullscreen" as const },
			],
		},
		{
			label: "Window",
			submenu: [
				{ role: "minimize" as const },
				{ role: "zoom" as const },
				...(isMac
					? [
							{ type: "separator" as const },
							{ role: "front" as const },
						]
					: [{ role: "close" as const }]),
			],
		},
	];

	Electron.Menu.setApplicationMenu(Electron.Menu.buildFromTemplate(template));
}
