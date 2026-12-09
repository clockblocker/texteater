import { expect, test } from "bun:test";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { brotliCompressSync } from "node:zlib";
import {
	buildBackendArgs,
	ensureDeploymentState,
	startLocalConvexBackend,
} from "../src/main/convex-backend.ts";
import { DesktopSecretStore } from "../src/main/secret-store.ts";

const state = {
	instanceName: "local",
	instanceSecret: "secret",
	adminKey: "admin",
};

test("actual backend arguments bind both listeners to IPv4 loopback", () => {
	const args = buildBackendArgs({
		cloudPort: 1234,
		sitePort: 1235,
		state,
		storageDir: "storage",
		sqlitePath: "db",
	});
	expect(
		args.slice(
			args.indexOf("--interface"),
			args.indexOf("--interface") + 2,
		),
	).toEqual(["--interface", "127.0.0.1"]);
	expect(args).toContain("--site-proxy-port");
});

test("missing or corrupt identity beside an existing database is never regenerated", async () => {
	const root = mkdtempSync(join(tmpdir(), "tf-identity-"));
	try {
		const dir = join(root, "convex");
		mkdirSync(dir);
		writeFileSync(
			join(dir, "convex_local_backend.sqlite3"),
			"keep database",
		);
		await expect(
			ensureDeploymentState("nonexistent-binary", root),
		).rejects.toThrow("deployment identity");
		expect(existsSync(join(dir, "deployment.json"))).toBe(false);
		writeFileSync(join(dir, "deployment.json"), "corrupt");
		await expect(
			ensureDeploymentState("nonexistent-binary", root),
		).rejects.toThrow("deployment identity");
		expect(readFileSync(join(dir, "deployment.json"), "utf8")).toBe(
			"corrupt",
		);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("fresh personal settings default admin and knowledge generation off", () => {
	const store = new DesktopSecretStore({
		userDataDir: "unused-test-settings",
		processEnv: {},
		safeStorage: {
			isEncryptionAvailable: () => false,
			encryptString: () => Buffer.alloc(0),
			decryptString: () => "",
		},
	});
	expect(store.buildSnapshot("").localAdmin).toBe(false);
	expect(store.buildSnapshot("").knowledgeProduction).toBe(false);
});

test.skipIf(process.platform === "win32")(
	"startup snapshots before spawning changed bundle and restart preserves data",
	async () => {
		const root = mkdtempSync(join(tmpdir(), "tf-startup-"));
		let running:
			| Awaited<ReturnType<typeof startLocalConvexBackend>>
			| undefined;
		try {
			const dir = join(root, "convex");
			mkdirSync(join(dir, "storage"), { recursive: true });
			writeFileSync(
				join(dir, "deployment.json"),
				JSON.stringify({ ...state, pushedBundleSha256: "old" }),
			);
			writeFileSync(
				join(dir, "convex_local_backend.sqlite3"),
				"preserved study library",
			);
			writeFileSync(join(dir, "storage", "upload"), "preserved upload");
			const binaryPath = join(root, "fake-backend");
			writeFileSync(
				binaryPath,
				`#!${process.execPath}
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const args = process.argv.slice(2);
const backups = path.join(${JSON.stringify(root)}, "backups");
const complete = fs.existsSync(backups) && fs.readdirSync(backups).some(d => fs.existsSync(path.join(backups, d, "snapshot.json")));
fs.writeFileSync(path.join(${JSON.stringify(root)}, "spawn.json"), JSON.stringify({ args, complete }));
const port = Number(args[args.indexOf("--port") + 1]);
const server = http.createServer((req, res) => { req.resume(); res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(req.url === "/api/deploy2/wait_for_schema" ? { type: "complete" } : { schemaChange: {} })); });
server.listen(port, "127.0.0.1");
process.on("SIGTERM", () => server.close(() => process.exit(0)));
`,
				{ mode: 0o755 },
			);
			const manifestPath = join(root, "manifest.json");
			const bundlePath = join(root, "bundle.br");
			writeFileSync(
				manifestPath,
				JSON.stringify({
					sha256: "new",
					generatedAt: "test",
					convexVersion: "test",
					moduleCount: 0,
				}),
			);
			writeFileSync(bundlePath, brotliCompressSync(Buffer.from("{}")));
			const secretStore = new DesktopSecretStore({
				userDataDir: root,
				processEnv: {},
				safeStorage: {
					isEncryptionAvailable: () => false,
					encryptString: () => Buffer.alloc(0),
					decryptString: () => "",
				},
			});
			const paths = {
				binaryPath,
				bundlePath,
				manifestPath,
				userDataDir: root,
				electronExecutablePath: process.execPath,
			};
			running = await startLocalConvexBackend({ paths, secretStore });
			const spawned = JSON.parse(
				readFileSync(join(root, "spawn.json"), "utf8"),
			);
			expect(spawned.complete).toBe(true);
			expect(spawned.args.slice(0, 2)).toEqual([
				"--interface",
				"127.0.0.1",
			]);
			await expect(
				startLocalConvexBackend({ paths, secretStore }),
			).rejects.toThrow("already starting or running");
			await running.stop();
			running = undefined;
			expect(
				readFileSync(join(dir, "convex_local_backend.sqlite3"), "utf8"),
			).toBe("preserved study library");
			expect(readFileSync(join(dir, "storage", "upload"), "utf8")).toBe(
				"preserved upload",
			);
			expect(
				JSON.parse(readFileSync(join(dir, "deployment.json"), "utf8"))
					.pushedBundleSha256,
			).toBe("new");
			expect(readdirSync(join(root, "backups"))).toHaveLength(1);
			running = await startLocalConvexBackend({ paths, secretStore });
			expect(readdirSync(join(root, "backups"))).toHaveLength(1);
		} finally {
			await running?.stop();
			rmSync(root, { recursive: true, force: true });
		}
	},
	15_000,
);
