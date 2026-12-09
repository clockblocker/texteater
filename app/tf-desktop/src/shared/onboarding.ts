import type { DesktopSettingsSnapshot } from "./desktop-bridge.ts";

export function needsProviderSetup(
	snapshot: Pick<
		DesktopSettingsSnapshot,
		"hasTypesafeApiKey" | "hasOpenaiApiKey"
	>,
): boolean {
	return !snapshot.hasTypesafeApiKey || !snapshot.hasOpenaiApiKey;
}
