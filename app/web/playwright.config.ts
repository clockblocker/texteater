import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.TF_WEB_E2E_PORT ?? 4175);
const appUrl = `http://127.0.0.1:${port}`;

/* Local Playwright specs running against a seeded local Convex deployment. */
export default defineConfig({
	testDir: "./e2e",
	testMatch: "**/*.pw.ts",
	fullyParallel: false,
	workers: 1,
	timeout: 15_000,
	expect: { timeout: 3_000 },
	reporter: "line",
	use: {
		baseURL: appUrl,
		trace: "retain-on-failure",
	},
	projects: [
		{
			name: "convex-backed",
			use: { ...devices["Desktop Chrome"] },
		},
	],
	webServer: {
		command: `bun run vite --host 127.0.0.1 --port ${port} --strictPort`,
		env: { TF_WEB_E2E: "1" },
		url: appUrl,
		reuseExistingServer: !process.env.CI,
		timeout: 60_000,
		stdout: "pipe",
		stderr: "pipe",
	},
});
