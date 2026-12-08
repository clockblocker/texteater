import type { SettingsUpdatePayload } from "./config-schema.ts";

export const CONVEX_URL_ARG_PREFIX = "--tf-convex-url=";

export const DESKTOP_IPC = {
	openSettings: "tf-desktop:open-settings",
	getSettings: "tf-desktop:get-settings",
	saveSettings: "tf-desktop:save-settings",
	openDataDir: "tf-desktop:open-data-dir",
	restartBackend: "tf-desktop:restart-backend",
} as const;

export interface DesktopSettingsSnapshot {
	readonly convexUrl: string;
	readonly dataDir: string;
	readonly safeStorageAvailable: boolean;
	readonly hasTypesafeApiKey: boolean;
	readonly typesafeKeySource: "stored" | "env" | "missing";
	readonly hasOpenaiApiKey: boolean;
	readonly openaiKeySource: "stored" | "env" | "missing";
	readonly knowledgeProduction: boolean;
	readonly localAdmin: boolean;
	readonly inspection: boolean;
	readonly clickCallDeadlineMs: string;
}

export interface SaveSettingsResult {
	readonly ok: boolean;
	readonly restarted: boolean;
	readonly error?: string;
	readonly snapshot: DesktopSettingsSnapshot;
}

export interface MainWindowBridge {
	readonly convexUrl: string;
	readonly openSettings: () => Promise<void>;
}

export interface SettingsWindowBridge {
	readonly getSettings: () => Promise<DesktopSettingsSnapshot>;
	readonly saveSettings: (
		payload: SettingsUpdatePayload,
	) => Promise<SaveSettingsResult>;
	readonly openDataDir: () => Promise<void>;
	readonly restartBackend: () => Promise<{ readonly ok: boolean }>;
}
