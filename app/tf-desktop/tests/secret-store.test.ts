import { describe, expect, test } from "bun:test";
import {
	mkdtempSync,
	readFileSync,
	rmSync,
	statSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
	DesktopSecretStore,
	type SafeStorageAdapter,
} from "../src/main/secret-store.ts";

function makeMockSafeStorage(available: boolean): SafeStorageAdapter {
	return {
		isEncryptionAvailable: () => available,
		encryptString: (plainText: string) =>
			Buffer.from(`enc:${plainText}`, "utf8"),
		decryptString: (encrypted: Buffer) => {
			const text = encrypted.toString("utf8");
			if (!text.startsWith("enc:")) throw new Error("corrupt ciphertext");
			return text.slice(4);
		},
	};
}

describe("DesktopSecretStore", () => {
	test("saved false wins over enabled environment after restart and plaintext fallback is explicit", () => {
		const userDataDir = mkdtempSync(join(tmpdir(), "tf-flags-"));
		try {
			const options = {
				userDataDir,
				processEnv: {
					TF_DEMO_ADMIN: "1",
					TF_KNOWLEDGE_PRODUCTION: "1",
				},
				safeStorage: makeMockSafeStorage(false),
			};
			const store = new DesktopSecretStore(options);
			expect(store.buildSnapshot("").localAdmin).toBe(true);
			writeFileSync(
				join(userDataDir, "settings.json"),
				'{"encrypted":false,"entries":{}}',
				{ mode: 0o644 },
			);
			store.applySettingsUpdate({
				typesafeApiKey: "dummy-test-key",
				knowledgeProduction: false,
				localAdmin: false,
				inspection: false,
			});
			const restored = new DesktopSecretStore(options).buildSnapshot("");
			expect(restored.localAdmin).toBe(false);
			expect(restored.knowledgeProduction).toBe(false);
			expect(restored.safeStorageAvailable).toBe(false);
			const record = JSON.parse(
				readFileSync(join(userDataDir, "settings.json"), "utf8"),
			);
			expect(record.encrypted).toBe(false);
			expect(record.entries.TYPESAFE_API_KEY).toBe("dummy-test-key");
			if (process.platform !== "win32")
				expect(
					statSync(join(userDataDir, "settings.json")).mode & 0o777,
				).toBe(0o600);
		} finally {
			rmSync(userDataDir, { recursive: true, force: true });
		}
	});

	test("unreadable OS-encrypted keys cannot be silently discarded by saving flags", () => {
		const userDataDir = mkdtempSync(join(tmpdir(), "tf-locked-key-"));
		try {
			const initial = new DesktopSecretStore({
				userDataDir,
				processEnv: {},
				safeStorage: makeMockSafeStorage(true),
			});
			initial.applySettingsUpdate({
				openaiApiKey: "dummy-test-key",
				knowledgeProduction: false,
				localAdmin: false,
				inspection: false,
			});
			const before = readFileSync(
				join(userDataDir, "settings.json"),
				"utf8",
			);
			for (const safeStorage of [
				makeMockSafeStorage(false),
				{
					...makeMockSafeStorage(true),
					decryptString: () => {
						throw new Error("locked keychain");
					},
				},
			]) {
				const locked = new DesktopSecretStore({
					userDataDir,
					processEnv: {},
					safeStorage,
				});
				expect(locked.buildSnapshot("").hasOpenaiApiKey).toBe(false);
				expect(() =>
					locked.applySettingsUpdate({
						knowledgeProduction: false,
						localAdmin: false,
						inspection: false,
					}),
				).toThrow("Cannot read saved OPENAI_API_KEY");
				expect(
					readFileSync(join(userDataDir, "settings.json"), "utf8"),
				).toBe(before);
			}
		} finally {
			rmSync(userDataDir, { recursive: true, force: true });
		}
	});
	test("encrypts API keys at rest and resolves effective Convex env changes", () => {
		const userDataDir = mkdtempSync(join(tmpdir(), "tf-desktop-secrets-"));
		try {
			const store = new DesktopSecretStore({
				userDataDir,
				safeStorage: makeMockSafeStorage(true),
				processEnv: {},
			});

			store.applySettingsUpdate({
				typesafeApiKey: "ts_live_123",
				openaiApiKey: "sk_live_456",
				knowledgeProduction: true,
				localAdmin: true,
				inspection: false,
				clickCallDeadlineMs: "20000",
			});

			const onDisk = readFileSync(
				join(userDataDir, "settings.json"),
				"utf8",
			);
			expect(onDisk).not.toContain("ts_live_123");
			expect(onDisk).not.toContain("sk_live_456");

			const changes = store.buildConvexEnvChanges();
			expect(changes).toEqual([
				{ name: "TYPESAFE_API_KEY", value: "ts_live_123" },
				{ name: "OPENAI_API_KEY", value: "sk_live_456" },
				{ name: "TF_KNOWLEDGE_PRODUCTION", value: "1" },
				{ name: "CLICK_CALL_DEADLINE_MS", value: "20000" },
				{ name: "TF_SEGMENT_PROPOSER_MODEL", value: null },
				{ name: "TF_SEGMENT_PROPOSER_EFFORT", value: null },
				{ name: "TF_LUNA_AHEAD", value: null },
				{ name: "TF_ADMIN", value: "1" },
				{ name: "TF_INSPECTION", value: null },
				{ name: "TF_ALLOW_ANONYMOUS", value: "1" },
			]);

			const snapshot = store.buildSnapshot("http://127.0.0.1:41234");
			expect(snapshot.hasTypesafeApiKey).toBe(true);
			expect(snapshot.typesafeKeySource).toBe("stored");
			expect(snapshot.hasOpenaiApiKey).toBe(true);
			expect(snapshot.openaiKeySource).toBe("stored");
		} finally {
			rmSync(userDataDir, { recursive: true, force: true });
		}
	});

	test("falls back to process env and userData .env.local, and allows explicit clear", () => {
		const userDataDir = mkdtempSync(
			join(tmpdir(), "tf-desktop-secrets-env-"),
		);
		try {
			writeFileSync(
				join(userDataDir, ".env.local"),
				'OPENAI_API_KEY="sk_from_dotenv"\n',
			);

			const store = new DesktopSecretStore({
				userDataDir,
				safeStorage: makeMockSafeStorage(false),
				processEnv: { TYPESAFE_API_KEY: "ts_from_env" },
			});

			const initial = store.buildSnapshot("http://127.0.0.1:41234");
			expect(initial.typesafeKeySource).toBe("env");
			expect(initial.openaiKeySource).toBe("env");
			expect(initial.localAdmin).toBe(false);

			store.applySettingsUpdate({
				clearTypesafeApiKey: true,
				knowledgeProduction: false,
				localAdmin: false,
				inspection: false,
			});

			const afterClear = store.buildSnapshot("http://127.0.0.1:41234");
			expect(afterClear.hasTypesafeApiKey).toBe(false);
			expect(afterClear.typesafeKeySource).toBe("missing");
			expect(afterClear.hasOpenaiApiKey).toBe(true);
			expect(afterClear.openaiKeySource).toBe("env");
		} finally {
			rmSync(userDataDir, { recursive: true, force: true });
		}
	});

	test("falls back to bundled env below processEnv and userData .env.local", () => {
		const userDataDir = mkdtempSync(
			join(tmpdir(), "tf-desktop-secrets-bundled-"),
		);
		const bundleDir = mkdtempSync(join(tmpdir(), "tf-desktop-bundle-env-"));
		try {
			const bundledEnvPath = join(bundleDir, "bundled.env");
			writeFileSync(
				bundledEnvPath,
				[
					"TYPESAFE_API_KEY=ts_from_bundled",
					"OPENAI_API_KEY=sk_from_bundled",
					"TF_KNOWLEDGE_PRODUCTION=1",
					"TF_SEGMENT_PROPOSER_MODEL=gpt-6-sol",
					"TF_SEGMENT_PROPOSER_EFFORT=low",
					"UNRELATED_KEY=ignored",
				].join("\n"),
			);
			writeFileSync(
				join(userDataDir, ".env.local"),
				"OPENAI_API_KEY=sk_from_userdata\n",
			);

			const store = new DesktopSecretStore({
				userDataDir,
				safeStorage: makeMockSafeStorage(false),
				processEnv: {},
				bundledEnvPath,
			});

			const snapshot = store.buildSnapshot("http://127.0.0.1:41234");
			expect(snapshot.hasTypesafeApiKey).toBe(true);
			expect(snapshot.typesafeKeySource).toBe("env");
			expect(snapshot.hasOpenaiApiKey).toBe(true);
			expect(snapshot.openaiKeySource).toBe("env");
			expect(snapshot.knowledgeProduction).toBe(true);

			const changes = store.buildConvexEnvChanges();
			expect(changes).toEqual([
				{ name: "TYPESAFE_API_KEY", value: "ts_from_bundled" },
				{ name: "OPENAI_API_KEY", value: "sk_from_userdata" },
				{ name: "TF_KNOWLEDGE_PRODUCTION", value: "1" },
				{ name: "CLICK_CALL_DEADLINE_MS", value: null },
				{ name: "TF_SEGMENT_PROPOSER_MODEL", value: "gpt-6-sol" },
				{ name: "TF_SEGMENT_PROPOSER_EFFORT", value: "low" },
				{ name: "TF_LUNA_AHEAD", value: null },
				{ name: "TF_ADMIN", value: "0" },
				{ name: "TF_INSPECTION", value: null },
				{ name: "TF_ALLOW_ANONYMOUS", value: "1" },
			]);

			store.applySettingsUpdate({
				clearTypesafeApiKey: true,
				knowledgeProduction: false,
				localAdmin: true,
				inspection: false,
			});
			const cleared = store.buildSnapshot("http://127.0.0.1:41234");
			expect(cleared.hasTypesafeApiKey).toBe(false);
			expect(cleared.typesafeKeySource).toBe("missing");
			expect(cleared.knowledgeProduction).toBe(false);
			expect(store.resolveEffectiveEnv().TF_SEGMENT_PROPOSER_MODEL).toBe(
				"gpt-6-sol",
			);
			expect(store.resolveEffectiveEnv().TF_SEGMENT_PROPOSER_EFFORT).toBe(
				"low",
			);
		} finally {
			rmSync(userDataDir, { recursive: true, force: true });
			rmSync(bundleDir, { recursive: true, force: true });
		}
	});

	test("buildSnapshot decrypts each stored secret only once", () => {
		const userDataDir = mkdtempSync(
			join(tmpdir(), "tf-desktop-secrets-decrypt-"),
		);
		let decryptCalls = 0;
		const baseStorage = makeMockSafeStorage(true);
		const spyStorage: SafeStorageAdapter = {
			...baseStorage,
			decryptString: (encrypted) => {
				decryptCalls += 1;
				return baseStorage.decryptString(encrypted);
			},
		};
		try {
			const store = new DesktopSecretStore({
				userDataDir,
				safeStorage: spyStorage,
				processEnv: {},
			});
			store.applySettingsUpdate({
				typesafeApiKey: "ts_1",
				openaiApiKey: "sk_2",
				knowledgeProduction: false,
				localAdmin: true,
				inspection: false,
			});
			decryptCalls = 0;
			const snapshot = store.buildSnapshot("http://127.0.0.1:41234");
			expect(snapshot.hasTypesafeApiKey).toBe(true);
			expect(snapshot.hasOpenaiApiKey).toBe(true);
			expect(decryptCalls).toBe(2);
		} finally {
			rmSync(userDataDir, { recursive: true, force: true });
		}
	});
});
