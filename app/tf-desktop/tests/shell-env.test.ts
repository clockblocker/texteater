import { describe, expect, test } from "bun:test";
import {
	parseMarkedShellEnvOutput,
	readLoginShellEnv,
} from "../src/main/shell-env.ts";

describe("shell-env login shell extraction", () => {
	test("parses marked KEY=VALUE lines while ignoring noisy rc banners", () => {
		const noisyStdout = [
			"Welcome to zsh! Last login: Wed Dec  2",
			"__tf_desktop_env__ TYPESAFE_API_KEY=ts_abc=123==",
			"some random plugin output",
			"__tf_desktop_env__ OPENAI_API_KEY=sk-proj-xyz",
			"__tf_desktop_env__ UNRELATED_KEY=ignored",
		].join("\n");

		const parsed = parseMarkedShellEnvOutput(noisyStdout, [
			"TYPESAFE_API_KEY",
			"OPENAI_API_KEY",
		]);
		expect(parsed).toEqual({
			TYPESAFE_API_KEY: "ts_abc=123==",
			OPENAI_API_KEY: "sk-proj-xyz",
		});
	});

	test("only queries keys missing from process.env on POSIX platforms", async () => {
		let capturedScript = "";
		const found = await readLoginShellEnv({
			keys: ["TYPESAFE_API_KEY", "OPENAI_API_KEY"],
			platform: "darwin",
			processEnv: {
				SHELL: "/bin/zsh",
				TYPESAFE_API_KEY: "already-present",
			},
			execRunner: async (_file, args) => {
				capturedScript = args[1] ?? "";
				return "__tf_desktop_env__ OPENAI_API_KEY=sk-from-zshrc\n";
			},
		});

		expect(capturedScript).toContain("OPENAI_API_KEY");
		expect(capturedScript).not.toContain("TYPESAFE_API_KEY");
		expect(found).toEqual({ OPENAI_API_KEY: "sk-from-zshrc" });
	});

	test("skips login shell probe when all keys are already set or on Windows", async () => {
		let calls = 0;
		const runner = async () => {
			calls++;
			return "";
		};

		expect(
			await readLoginShellEnv({
				keys: ["TYPESAFE_API_KEY"],
				platform: "darwin",
				processEnv: { TYPESAFE_API_KEY: "present" },
				execRunner: runner,
			}),
		).toEqual({});

		expect(
			await readLoginShellEnv({
				keys: ["TYPESAFE_API_KEY"],
				platform: "win32",
				processEnv: {},
				execRunner: runner,
			}),
		).toEqual({});

		expect(calls).toBe(0);
	});
});
