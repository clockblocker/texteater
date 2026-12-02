import { describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
	buildDesktopCsp,
	DESKTOP_ORIGIN,
	resolveStaticAssetPath,
} from "../src/main/protocol-paths.ts";

function makeFixtureRoot(): {
	readonly dir: string;
	readonly cleanup: () => void;
} {
	const dir = mkdtempSync(join(tmpdir(), "tf-desktop-protocol-"));
	mkdirSync(join(dir, "assets"), { recursive: true });
	writeFileSync(join(dir, "index.html"), "<!doctype html><html></html>");
	writeFileSync(join(dir, "assets", "app.js"), "console.log('ok');");
	return {
		dir,
		cleanup: () => rmSync(dir, { recursive: true, force: true }),
	};
}

describe("protocol static asset resolution", () => {
	test("serves exact static asset files with matching content type", () => {
		const fixture = makeFixtureRoot();
		try {
			const resolved = resolveStaticAssetPath(
				fixture.dir,
				`${DESKTOP_ORIGIN}/assets/app.js`,
			);
			expect(resolved).toEqual({
				filePath: join(fixture.dir, "assets", "app.js"),
				isHtml: false,
				contentType: "text/javascript; charset=utf-8",
			});
		} finally {
			fixture.cleanup();
		}
	});

	test("falls back to index.html for path-based workspace routes", () => {
		const fixture = makeFixtureRoot();
		try {
			const resolved = resolveStaticAssetPath(
				fixture.dir,
				`${DESKTOP_ORIGIN}/scrolls/my-scroll`,
			);
			expect(resolved).toEqual({
				filePath: join(fixture.dir, "index.html"),
				isHtml: true,
				contentType: "text/html; charset=utf-8",
			});
		} finally {
			fixture.cleanup();
		}
	});

	test("returns null for missing files inside /assets/ instead of HTML", () => {
		const fixture = makeFixtureRoot();
		try {
			expect(
				resolveStaticAssetPath(
					fixture.dir,
					`${DESKTOP_ORIGIN}/assets/missing.js`,
				),
			).toBeNull();
		} finally {
			fixture.cleanup();
		}
	});

	test("blocks directory traversal attempts outside renderer root", () => {
		const fixture = makeFixtureRoot();
		try {
			const resolved = resolveStaticAssetPath(
				fixture.dir,
				`${DESKTOP_ORIGIN}/../../etc/passwd`,
			);
			expect(resolved?.filePath).toBe(join(fixture.dir, "index.html"));
		} finally {
			fixture.cleanup();
		}
	});

	test("rejects unrelated schemes and hosts", () => {
		const fixture = makeFixtureRoot();
		try {
			expect(
				resolveStaticAssetPath(fixture.dir, "https://example.com/"),
			).toBeNull();
			expect(
				resolveStaticAssetPath(fixture.dir, "texteater://other/"),
			).toBeNull();
		} finally {
			fixture.cleanup();
		}
	});

	test("CSP permits local Convex HTTP and WebSocket connections", () => {
		const csp = buildDesktopCsp();
		expect(csp).toContain("connect-src 'self' blob: http: https: ws: wss:");
	});
});
