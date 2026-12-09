import type {
	DesktopSettingsSnapshot,
	SettingsWindowBridge,
} from "../shared/desktop-bridge.ts";

function getBridge(): SettingsWindowBridge {
	const bridge = (
		window as unknown as { tfDesktopSettings?: SettingsWindowBridge }
	).tfDesktopSettings;
	if (!bridge) {
		throw new Error("Desktop settings preload bridge is unavailable.");
	}
	return bridge;
}

function byId<T extends HTMLElement>(id: string): T {
	const el = document.getElementById(id);
	if (!el) throw new Error(`Missing settings element #${id}`);
	return el as T;
}

function formatKeyBadge(
	hasKey: boolean,
	source: "stored" | "env" | "missing",
): string {
	if (!hasKey) return "Not configured";
	return source === "stored"
		? "Configured (saved)"
		: "Configured (from environment)";
}

function applySnapshot(snapshot: DesktopSettingsSnapshot): void {
	byId<HTMLElement>("backend-url").textContent = snapshot.convexUrl;
	byId<HTMLElement>("data-dir").textContent = snapshot.dataDir;
	byId<HTMLElement>("storage-mode").textContent =
		snapshot.safeStorageAvailable
			? "OS Keychain (safeStorage)"
			: "Plaintext local file (protect data folder)";

	const typesafeBadge = byId<HTMLElement>("typesafe-status");
	typesafeBadge.textContent = formatKeyBadge(
		snapshot.hasTypesafeApiKey,
		snapshot.typesafeKeySource,
	);
	typesafeBadge.dataset.state = snapshot.hasTypesafeApiKey ? "ok" : "missing";

	const openaiBadge = byId<HTMLElement>("openai-status");
	openaiBadge.textContent = formatKeyBadge(
		snapshot.hasOpenaiApiKey,
		snapshot.openaiKeySource,
	);
	openaiBadge.dataset.state = snapshot.hasOpenaiApiKey ? "ok" : "missing";

	byId<HTMLInputElement>("typesafe-key").value = "";
	byId<HTMLInputElement>("openai-key").value = "";
	byId<HTMLInputElement>("clear-typesafe").checked = false;
	byId<HTMLInputElement>("clear-openai").checked = false;
	byId<HTMLInputElement>("knowledge-production").checked =
		snapshot.knowledgeProduction;
	byId<HTMLInputElement>("local-admin").checked = snapshot.localAdmin;
	byId<HTMLInputElement>("inspection").checked = snapshot.inspection;
	byId<HTMLInputElement>("deadline-ms").value = snapshot.clickCallDeadlineMs;
}

async function init(): Promise<void> {
	const bridge = getBridge();
	const statusBanner = byId<HTMLElement>("status-banner");
	const saveButton = byId<HTMLButtonElement>("save-button");
	const restartButton = byId<HTMLButtonElement>("restart-button");
	const openDirButton = byId<HTMLButtonElement>("open-dir-button");
	const form = byId<HTMLFormElement>("settings-form");

	const showStatus = (message: string, kind: "info" | "ok" | "error") => {
		statusBanner.textContent = message;
		statusBanner.dataset.kind = kind;
	};

	applySnapshot(await bridge.getSettings());

	form.addEventListener("submit", (event) => {
		event.preventDefault();
		void (async () => {
			saveButton.disabled = true;
			showStatus(
				"Saving settings and restarting local Convex backend...",
				"info",
			);
			try {
				const result = await bridge.saveSettings({
					typesafeApiKey:
						byId<HTMLInputElement>("typesafe-key").value,
					clearTypesafeApiKey:
						byId<HTMLInputElement>("clear-typesafe").checked,
					openaiApiKey: byId<HTMLInputElement>("openai-key").value,
					clearOpenaiApiKey:
						byId<HTMLInputElement>("clear-openai").checked,
					knowledgeProduction: byId<HTMLInputElement>(
						"knowledge-production",
					).checked,
					localAdmin: byId<HTMLInputElement>("local-admin").checked,
					inspection: byId<HTMLInputElement>("inspection").checked,
					clickCallDeadlineMs:
						byId<HTMLInputElement>("deadline-ms").value,
				});
				applySnapshot(result.snapshot);
				if (result.ok) {
					showStatus(
						result.restarted
							? "Saved. Local Convex backend restarted with updated settings."
							: "Saved.",
						"ok",
					);
				} else {
					showStatus(
						result.error ?? "Failed to save settings.",
						"error",
					);
				}
			} catch (error) {
				showStatus(
					error instanceof Error ? error.message : String(error),
					"error",
				);
			} finally {
				saveButton.disabled = false;
			}
		})();
	});

	openDirButton.addEventListener("click", () => {
		void bridge.openDataDir();
	});

	restartButton.addEventListener("click", () => {
		void (async () => {
			restartButton.disabled = true;
			showStatus("Restarting local Convex backend...", "info");
			try {
				await bridge.restartBackend();
				applySnapshot(await bridge.getSettings());
				showStatus("Local Convex backend restarted.", "ok");
			} catch (error) {
				showStatus(
					error instanceof Error ? error.message : String(error),
					"error",
				);
			} finally {
				restartButton.disabled = false;
			}
		})();
	});
}

void init();
