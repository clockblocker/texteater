import {
	chmodSync,
	existsSync,
	mkdirSync,
	readFileSync,
	writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import {
	CONVEX_ENV_KEYS,
	type ConvexEnvKey,
	SECRET_ENV_KEYS,
	type SettingsUpdatePayload,
	StoredEnvRecordSchema,
} from "../shared/config-schema.ts";
import type { DesktopSettingsSnapshot } from "../shared/desktop-bridge.ts";

export interface SafeStorageAdapter {
	readonly isEncryptionAvailable: () => boolean;
	readonly encryptString: (plainText: string) => Buffer;
	readonly decryptString: (encrypted: Buffer) => string;
}

export interface SecretStoreOptions {
	readonly userDataDir: string;
	readonly safeStorage: SafeStorageAdapter;
	readonly processEnv?: Readonly<Record<string, string | undefined>>;
	readonly bundledEnvPath?: string;
}

export interface ConvexEnvChange {
	readonly name: ConvexEnvKey;
	readonly value: string | null;
}

const SETTINGS_FILENAME = "settings.json";

const DEFAULT_LOCAL_FLAGS: Partial<Record<ConvexEnvKey, string>> = {
	TF_ADMIN: "0",
	TF_ALLOW_ANONYMOUS: "1",
};

export function readDotEnvFile(filePath: string): Record<string, string> {
	if (!existsSync(filePath)) return {};
	const text = readFileSync(filePath, "utf8");
	const result: Record<string, string> = {};
	for (const rawLine of text.split(/\r?\n/u)) {
		const line = rawLine.trim();
		if (line === "" || line.startsWith("#")) continue;
		const eqIndex = line.indexOf("=");
		if (eqIndex <= 0) continue;
		const key = line.slice(0, eqIndex).trim();
		let value = line.slice(eqIndex + 1).trim();
		if (
			(value.startsWith('"') && value.endsWith('"')) ||
			(value.startsWith("'") && value.endsWith("'"))
		) {
			value = value.slice(1, -1);
		}
		if (value !== "") {
			result[key] = value;
		}
	}
	return result;
}

export class DesktopSecretStore {
	readonly #settingsPath: string;
	readonly #userDataDir: string;
	readonly #safeStorage: SafeStorageAdapter;
	readonly #processEnv: Readonly<Record<string, string | undefined>>;
	readonly #bundledEnvPath?: string;

	constructor(options: SecretStoreOptions) {
		this.#userDataDir = options.userDataDir;
		this.#settingsPath = join(options.userDataDir, SETTINGS_FILENAME);
		this.#safeStorage = options.safeStorage;
		this.#processEnv = options.processEnv ?? process.env;
		this.#bundledEnvPath = options.bundledEnvPath;
	}

	readStoredEntries(): Partial<Record<ConvexEnvKey, string>> {
		if (!existsSync(this.#settingsPath)) {
			return {};
		}
		try {
			const raw = JSON.parse(readFileSync(this.#settingsPath, "utf8"));
			const parsed = StoredEnvRecordSchema.safeParse(raw);
			if (!parsed.success) {
				return {};
			}
			const { encrypted, entries } = parsed.data;
			const canDecrypt =
				encrypted && this.#safeStorage.isEncryptionAvailable();
			const decoded: Partial<Record<ConvexEnvKey, string>> = {};
			for (const key of CONVEX_ENV_KEYS) {
				const rawValue =
					entries[key] ??
					(key === "TF_ADMIN" ? entries.TF_DEMO_ADMIN : undefined);
				if (rawValue === undefined) continue;
				if (encrypted && SECRET_ENV_KEYS.has(key)) {
					if (!canDecrypt) continue;
					try {
						decoded[key] = this.#safeStorage.decryptString(
							Buffer.from(rawValue, "base64"),
						);
					} catch {
						// Ignore unreadable secret entry if keychain identity changed.
					}
				} else {
					decoded[key] = rawValue;
				}
			}
			return decoded;
		} catch {
			return {};
		}
	}

	writeStoredEntries(entries: Partial<Record<ConvexEnvKey, string>>): void {
		const canEncrypt = this.#safeStorage.isEncryptionAvailable();
		const encoded: Record<string, string> = {};
		for (const key of CONVEX_ENV_KEYS) {
			const value = entries[key];
			if (value === undefined) continue;
			if (canEncrypt && SECRET_ENV_KEYS.has(key)) {
				encoded[key] = this.#safeStorage
					.encryptString(value)
					.toString("base64");
			} else {
				encoded[key] = value;
			}
		}

		mkdirSync(dirname(this.#settingsPath), { recursive: true });
		const record = {
			encrypted: canEncrypt,
			entries: encoded,
		};
		writeFileSync(
			this.#settingsPath,
			`${JSON.stringify(record, null, 2)}\n`,
			{
				mode: 0o600,
			},
		);
		chmodSync(this.#settingsPath, 0o600);
	}

	private readFallbackEnv(): Partial<Record<ConvexEnvKey, string>> {
		const userDotEnv = readDotEnvFile(
			join(this.#userDataDir, ".env.local"),
		);
		const bundledEnv = this.#bundledEnvPath
			? readDotEnvFile(this.#bundledEnvPath)
			: {};
		const resolved: Partial<Record<ConvexEnvKey, string>> = {};
		for (const key of CONVEX_ENV_KEYS) {
			const candidate =
				this.#processEnv[key] ??
				userDotEnv[key] ??
				bundledEnv[key] ??
				(key === "TF_ADMIN"
					? (this.#processEnv.TF_DEMO_ADMIN ??
						userDotEnv.TF_DEMO_ADMIN ??
						bundledEnv.TF_DEMO_ADMIN)
					: undefined);
			if (candidate !== undefined && candidate.trim() !== "") {
				resolved[key] = candidate.trim();
			}
		}
		return resolved;
	}

	private computeEffectiveEnv(
		stored: Partial<Record<ConvexEnvKey, string>>,
		fallback: Partial<Record<ConvexEnvKey, string>>,
	): Partial<Record<ConvexEnvKey, string>> {
		const effective: Partial<Record<ConvexEnvKey, string>> = {};

		for (const key of CONVEX_ENV_KEYS) {
			const storedVal = stored[key];
			if (storedVal !== undefined) {
				if (storedVal !== "") effective[key] = storedVal;
				continue;
			}
			const fallbackVal = fallback[key];
			if (fallbackVal !== undefined) {
				effective[key] = fallbackVal;
				continue;
			}
			const defaultVal = DEFAULT_LOCAL_FLAGS[key];
			if (defaultVal !== undefined) {
				effective[key] = defaultVal;
			}
		}
		return effective;
	}

	resolveEffectiveEnv(): Partial<Record<ConvexEnvKey, string>> {
		return this.computeEffectiveEnv(
			this.readStoredEntries(),
			this.readFallbackEnv(),
		);
	}

	buildConvexEnvChanges(): ConvexEnvChange[] {
		const effective = this.resolveEffectiveEnv();
		return CONVEX_ENV_KEYS.map((name) => ({
			name,
			value: effective[name] ?? null,
		}));
	}

	applySettingsUpdate(payload: SettingsUpdatePayload): void {
		const current = this.readStoredEntries();
		if (existsSync(this.#settingsPath)) {
			const record = StoredEnvRecordSchema.parse(
				JSON.parse(readFileSync(this.#settingsPath, "utf8")),
			);
			if (record.encrypted) {
				for (const [key, replacing] of [
					[
						"TYPESAFE_API_KEY",
						payload.clearTypesafeApiKey ||
							Boolean(payload.typesafeApiKey?.trim()),
					],
					[
						"OPENAI_API_KEY",
						payload.clearOpenaiApiKey ||
							Boolean(payload.openaiApiKey?.trim()),
					],
				] as const) {
					if (
						record.entries[key] !== undefined &&
						current[key] === undefined &&
						!replacing
					)
						throw new Error(
							`Cannot read saved ${key}. Unlock the OS key store, or explicitly replace or clear this key; existing settings were not changed.`,
						);
				}
			}
		}
		const next: Partial<Record<ConvexEnvKey, string>> = { ...current };

		if (payload.clearTypesafeApiKey) {
			next.TYPESAFE_API_KEY = "";
		} else if (
			payload.typesafeApiKey !== undefined &&
			payload.typesafeApiKey.trim() !== ""
		) {
			next.TYPESAFE_API_KEY = payload.typesafeApiKey.trim();
		}

		if (payload.clearOpenaiApiKey) {
			next.OPENAI_API_KEY = "";
		} else if (
			payload.openaiApiKey !== undefined &&
			payload.openaiApiKey.trim() !== ""
		) {
			next.OPENAI_API_KEY = payload.openaiApiKey.trim();
		}

		next.TF_KNOWLEDGE_PRODUCTION = payload.knowledgeProduction ? "1" : "";
		next.TF_ADMIN = payload.localAdmin ? "1" : "";
		next.TF_INSPECTION = payload.inspection ? "1" : "";

		const deadline = payload.clickCallDeadlineMs?.trim() ?? "";
		next.CLICK_CALL_DEADLINE_MS = deadline;

		this.writeStoredEntries(next);
	}

	buildSnapshot(convexUrl: string): DesktopSettingsSnapshot {
		const stored = this.readStoredEntries();
		const fallback = this.readFallbackEnv();
		const effective = this.computeEffectiveEnv(stored, fallback);

		const keySource = (key: ConvexEnvKey): "stored" | "env" | "missing" => {
			if (stored[key] !== undefined && stored[key] !== "")
				return "stored";
			if (stored[key] === "") return "missing";
			if (fallback[key] !== undefined && fallback[key] !== "")
				return "env";
			return "missing";
		};

		const typesafeKeySource = keySource("TYPESAFE_API_KEY");
		const openaiKeySource = keySource("OPENAI_API_KEY");

		return {
			convexUrl,
			dataDir: this.#userDataDir,
			safeStorageAvailable: this.#safeStorage.isEncryptionAvailable(),
			hasTypesafeApiKey: typesafeKeySource !== "missing",
			typesafeKeySource,
			hasOpenaiApiKey: openaiKeySource !== "missing",
			openaiKeySource,
			knowledgeProduction: effective.TF_KNOWLEDGE_PRODUCTION === "1",
			localAdmin: effective.TF_ADMIN === "1",
			inspection: effective.TF_INSPECTION === "1",
			clickCallDeadlineMs: effective.CLICK_CALL_DEADLINE_MS ?? "",
		};
	}
}
