import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { needsProviderSetup } from "../src/shared/onboarding.ts";

test("onboarding opens when either independent provider credential is missing", () => {
	expect(
		needsProviderSetup({
			hasTypesafeApiKey: false,
			hasOpenaiApiKey: false,
		}),
	).toBe(true);
	expect(
		needsProviderSetup({ hasTypesafeApiKey: true, hasOpenaiApiKey: false }),
	).toBe(true);
	expect(
		needsProviderSetup({ hasTypesafeApiKey: false, hasOpenaiApiKey: true }),
	).toBe(true);
	expect(
		needsProviderSetup({ hasTypesafeApiKey: true, hasOpenaiApiKey: true }),
	).toBe(false);
	expect(
		readFileSync(new URL("../src/main/main.ts", import.meta.url), "utf8"),
	).toContain("needsProviderSetup(snapshot)");
});

test("settings explain provider billing, opt-in and storage limitations", () => {
	const html = readFileSync(
		new URL("../src/main/settings-window.ts", import.meta.url),
		"utf8",
	);
	expect(html).toContain("Jev / TypeSafe");
	expect(html).toContain("ChatGPT subscription is not an API key");
	expect(html).toContain("off by default");
	expect(html).toContain("plaintext");
	expect(html).toContain("Backups contain secrets");
	expect(html).not.toContain("API keys are encrypted locally");
});
