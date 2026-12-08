import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * A Presentation is drawn from one set of components (#1344). These fail
 * when a surface writes the paper skin out again, or when the presentation
 * foundation pulls in a motion engine.
 */

/** `app/web/src`. */
const SRC = new URL("../", import.meta.url).pathname;

const SOURCES = readdirSync(SRC, { recursive: true, encoding: "utf8" })
	.filter(
		(file) =>
			/\.tsx?$/.test(file) && !/\.(test|type-test)\.tsx?$/.test(file),
	)
	.sort();

const read = (file: string) => readFileSync(join(SRC, file), "utf8");

/** The paper's elevation skin or legacy 0.9rem corners: the mark of a box skinned by hand. */
const PAPER_CORNERS =
	/rounded-\[(calc\()?0\.9rem|bg-paper-elevated|shadow-card-(?:rest|lift|tail)|shadow-cover|rounded-t-2xl/;

describe("one foundation draws every Presentation", () => {
	test("the scan reaches the presentation view", () => {
		expect(SOURCES).toContain("workspace/compass/presentation-view.tsx");
	});

	test("the paper skin is written once, in the foundation", () => {
		const skinned = SOURCES.filter((file) =>
			PAPER_CORNERS.test(read(file)),
		);
		expect(skinned).toEqual(["presentation/skin.ts"]);
	});

	test("the foundation holds no motion engine", () => {
		const moving = SOURCES.filter(
			(file) =>
				file.startsWith("presentation/") &&
				/from "motion(\/[\w-]+)?"/.test(read(file)),
		);
		expect(moving).toEqual([]);
	});
});
