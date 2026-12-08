import { describe, expect, test } from "bun:test";
import {
	computeArcGeometry,
	crackTokenDisplay,
	elasticDeckOrder,
	telescopeCollapsedWords,
} from "./geometry";
import { elasticCaseById } from "./story";

describe("elastic-sentence geometry & transformations", () => {
	test("same-line tokens produce a smooth Bézier path above or below the line", () => {
		const from = { left: 40, top: 100, width: 44, height: 22 };
		const to = { left: 220, top: 100, width: 32, height: 22 };

		const above = computeArcGeometry(from, to, "above");
		expect(above.wrapped).toBe(false);
		if (!above.wrapped) {
			expect(above.path).toContain("Q ");
			expect(above.labelY).toBeLessThan(from.top);
		}

		const below = computeArcGeometry(from, to, "below");
		expect(below.wrapped).toBe(false);
		if (!below.wrapped) {
			expect(below.labelY).toBeGreaterThan(from.top + from.height);
		}
	});

	test("wrapped multi-line tokens switch cleanly to paired anchor pins instead of crossing text", () => {
		const line1 = { left: 280, top: 100, width: 50, height: 22 };
		const line2 = { left: 24, top: 146, width: 30, height: 22 };

		const wrapped = computeArcGeometry(line1, line2, "below");
		expect(wrapped.wrapped).toBe(true);
		if (wrapped.wrapped) {
			expect(wrapped.fromX).toBe(305);
			expect(wrapped.toX).toBe(39);
		}
	});

	test("fusion cracking splits im, zum, and damit into their two constituents", () => {
		const im = elasticCaseById("im-wald")?.attestation.fusion;
		const zum = elasticCaseById("zum-bahnhof")?.attestation.fusion;
		const damit = elasticCaseById("hatte-zu-tun")?.attestation.fusion;
		if (!im || !zum || !damit) throw new Error("missing fusions");

		expect(crackTokenDisplay(im, false)).toEqual(["im"]);
		expect(crackTokenDisplay(im, true)).toEqual(["in", "dem"]);
		expect(crackTokenDisplay(zum, true)).toEqual(["zu", "dem"]);
		expect(crackTokenDisplay(damit, true)).toEqual(["da", "mit"]);
	});

	test("telescope collapse orders German Satzklammer pieces into canonical base order", () => {
		const anf = elasticCaseById("anfangen")?.attestation.telescope;
		const loc = elasticCaseById("hatte-zu-tun")?.attestation.telescope;
		if (!anf || !loc) throw new Error("missing telescopes");

		expect(telescopeCollapsedWords(anf, false)).toEqual([]);
		expect(telescopeCollapsedWords(anf, true)).toEqual(["an", "fängt"]);
		expect(telescopeCollapsedWords(loc, true)).toEqual([
			"damit",
			"zu",
			"tun",
			"hatte",
		]);
	});

	test("deck follows ADR 0011 deal order with Reading in front", () => {
		expect(elasticDeckOrder()).toEqual([
			"attestation",
			"surface",
			"lemma",
			"reading",
		]);
	});
});
