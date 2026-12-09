import { describe, expect, test } from "bun:test";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { hydrateSeedConvexDir } from "../src/main/convex-backend.ts";

describe("hydrateSeedConvexDir", () => {
	test("refuses to mix a packaged seed with partial existing deployment data", () => {
		const root = mkdtempSync(join(tmpdir(), "tf-desktop-seed-partial-"));
		const seedDir = join(root, "seed");
		const convexDir = join(root, "user-convex");
		try {
			mkdirSync(seedDir);
			mkdirSync(join(convexDir, "storage"), { recursive: true });
			writeFileSync(
				join(seedDir, "convex_local_backend.sqlite3"),
				"seed",
			);
			writeFileSync(
				join(convexDir, "deployment.json"),
				"corrupt identity",
			);
			writeFileSync(join(convexDir, "storage", "blob"), "user upload");
			expect(() => hydrateSeedConvexDir(seedDir, convexDir)).toThrow(
				"existing deployment data",
			);
			expect(
				existsSync(join(convexDir, "convex_local_backend.sqlite3")),
			).toBe(false);
			expect(
				readFileSync(join(convexDir, "deployment.json"), "utf8"),
			).toBe("corrupt identity");
			expect(
				readFileSync(join(convexDir, "storage", "blob"), "utf8"),
			).toBe("user upload");
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});

	test("copies seed sqlite, deployment.json, and storage on first boot only", () => {
		const root = mkdtempSync(join(tmpdir(), "tf-desktop-seed-"));
		const seedDir = join(root, "seed");
		const convexDir = join(root, "user-convex");
		try {
			mkdirSync(join(seedDir, "storage", "nested"), { recursive: true });
			writeFileSync(
				join(seedDir, "convex_local_backend.sqlite3"),
				"seed-db-bytes",
			);
			writeFileSync(
				join(seedDir, "deployment.json"),
				'{"instanceName":"textfresser-local"}\n',
			);
			writeFileSync(
				join(seedDir, "storage", "nested", "blob.txt"),
				"original-file",
			);

			expect(hydrateSeedConvexDir(seedDir, convexDir)).toBe(true);
			expect(
				readFileSync(
					join(convexDir, "convex_local_backend.sqlite3"),
					"utf8",
				),
			).toBe("seed-db-bytes");
			expect(
				readFileSync(join(convexDir, "deployment.json"), "utf8"),
			).toContain("textfresser-local");
			expect(
				readFileSync(
					join(convexDir, "storage", "nested", "blob.txt"),
					"utf8",
				),
			).toBe("original-file");

			// Mutate user database and ensure subsequent launches never overwrite it.
			writeFileSync(
				join(convexDir, "convex_local_backend.sqlite3"),
				"user-modified-db",
			);
			expect(hydrateSeedConvexDir(seedDir, convexDir)).toBe(false);
			expect(
				readFileSync(
					join(convexDir, "convex_local_backend.sqlite3"),
					"utf8",
				),
			).toBe("user-modified-db");
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});

	test("returns false when seed directory has no sqlite database", () => {
		const root = mkdtempSync(join(tmpdir(), "tf-desktop-seed-empty-"));
		const seedDir = join(root, "seed");
		const convexDir = join(root, "user-convex");
		try {
			mkdirSync(seedDir, { recursive: true });
			expect(hydrateSeedConvexDir(seedDir, convexDir)).toBe(false);
			expect(existsSync(convexDir)).toBe(false);
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});
});
