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
import { snapshotStoppedDeployment } from "../src/main/deployment-snapshot.ts";

function fixture() {
	const root = mkdtempSync(join(tmpdir(), "tf-snapshot-"));
	mkdirSync(join(root, "convex", "storage"), { recursive: true });
	writeFileSync(
		join(root, "convex", "deployment.json"),
		'{"identity":"original"}',
	);
	writeFileSync(
		join(root, "convex", "convex_local_backend.sqlite3"),
		"original database",
	);
	writeFileSync(
		join(root, "convex", "convex_local_backend.sqlite3-wal"),
		"wal",
	);
	writeFileSync(join(root, "convex", "storage", "blob"), "original upload");
	return root;
}

test("changed bundle snapshots full stopped deployment and never overwrites prior snapshots", async () => {
	const root = fixture();
	try {
		const first = await snapshotStoppedDeployment({
			userDataDir: root,
			previousSha256: "old",
			nextSha256: "new",
		});
		expect(first).not.toBeNull();
		if (first === null) throw new Error("Expected a pre-upgrade snapshot");
		for (const path of [
			"deployment.json",
			"convex_local_backend.sqlite3",
			"convex_local_backend.sqlite3-wal",
			"storage/blob",
		]) {
			expect(readFileSync(join(first, "convex", path))).toEqual(
				readFileSync(join(root, "convex", path)),
			);
		}
		expect(
			JSON.parse(readFileSync(join(first, "snapshot.json"), "utf8"))
				.complete,
		).toBe(true);
		const second = await snapshotStoppedDeployment({
			userDataDir: root,
			previousSha256: "old",
			nextSha256: "new",
		});
		expect(second).not.toBe(first);
		expect(existsSync(first)).toBe(true);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("first run and unchanged bundle skip snapshot", async () => {
	const root = fixture();
	try {
		expect(
			await snapshotStoppedDeployment({
				userDataDir: root,
				previousSha256: "same",
				nextSha256: "same",
			}),
		).toBeNull();
		rmSync(join(root, "convex", "convex_local_backend.sqlite3"));
		expect(
			await snapshotStoppedDeployment({
				userDataDir: root,
				nextSha256: "new",
			}),
		).toBeNull();
		expect(existsSync(join(root, "backups"))).toBe(false);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("bounded snapshot failure preserves source and incomplete evidence, never marks complete", async () => {
	const root = fixture();
	try {
		await expect(
			snapshotStoppedDeployment({
				userDataDir: root,
				nextSha256: "new",
				maxBytes: 1,
			}),
		).rejects.toThrow("Snapshot");
		expect(
			readFileSync(
				join(root, "convex", "convex_local_backend.sqlite3"),
				"utf8",
			),
		).toBe("original database");
		for (const dir of readdirSync(join(root, "backups")))
			expect(
				existsSync(join(root, "backups", dir, "snapshot.json")),
			).toBe(false);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});
