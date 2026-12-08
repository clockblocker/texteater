import { describe, expect, test } from "bun:test";
import {
	coverAxesOf,
	dealDeck,
	groundEchoUnitIds,
	latheStopAt,
	seededMetUnits,
} from "./logic";
import { entryByUnit } from "./story";

describe("surface-bridge deck & adaptation logic", () => {
	test("Adaptive compresses mastered regular rules into a hairline collar; Deterministic keeps the tail", () => {
		const haeusern = entryByUnit("haeusern");
		if (!haeusern) throw new Error("missing haeusern");

		const adaptive = dealDeck(
			haeusern,
			"adaptive",
			"mastered",
			new Set(["haeusern"]),
		);
		expect(adaptive.cards).toEqual(["reading"]);
		expect(adaptive.compressedCollar?.kind).toBe("surface");

		const deterministic = dealDeck(
			haeusern,
			"deterministic",
			"mastered",
			new Set(["haeusern"]),
		);
		expect(deterministic.cards).toEqual(["surface", "reading"]);
		expect(deterministic.compressedCollar).toBeNull();
	});

	test("Lapse and Leech snap mastered regular rules back to a full Surface tail", () => {
		const haeusern = entryByUnit("haeusern");
		if (!haeusern) throw new Error("missing haeusern");

		for (const stage of ["lapse", "leech"] as const) {
			const dealt = dealDeck(
				haeusern,
				"adaptive",
				stage,
				new Set(["haeusern"]),
			);
			expect(dealt.cards).toContain("surface");
			expect(dealt.compressedCollar).toBeNull();
		}
	});

	test("Irregulars, splits, and fusions never compress into a collar even when mastered", () => {
		for (const id of ["ging", "anfangen", "im-wald", "abgewandt"]) {
			const entry = entryByUnit(id);
			if (!entry) throw new Error(`missing ${id}`);
			const dealt = dealDeck(
				entry,
				"adaptive",
				"mastered",
				new Set([id]),
			);
			expect(dealt.compressedCollar).toBeNull();
			expect(dealt.cards).toContain("surface");
		}
	});

	test("Cross-Paragraph Amnesia fix deals Lemma Hub and emits Ground Encounter Echoes for 1-Reading gehen", () => {
		const gegangen = entryByUnit("gegangen");
		if (!gegangen) throw new Error("missing gegangen");

		const met = seededMetUnits();
		const dealt = dealDeck(gegangen, "adaptive", "first", met);
		expect(dealt.cards).toEqual([
			"attestation",
			"surface",
			"lemma",
			"reading",
		]);

		const echoes = groundEchoUnitIds(gegangen, met);
		expect(echoes.has("ging")).toBe(true);
		expect(echoes.has("geht")).toBe(true);
		expect(echoes.has("gegangen")).toBe(false);
	});

	test("Article-wrapped Nom.Sg Grundform (der Hund) deals Reading only", () => {
		const hund = entryByUnit("hund");
		if (!hund) throw new Error("missing hund");

		const dealt = dealDeck(
			hund,
			"deterministic",
			"first",
			new Set(["hund"]),
		);
		expect(dealt.cards).toEqual(["reading"]);
	});

	test("Derivational Grundform (Unabhängigkeit) elevates Lemma breakdown without a fake Surface card", () => {
		const entry = entryByUnit("unabhaengigkeit");
		if (!entry) throw new Error("missing unabhaengigkeit");

		const dealt = dealDeck(
			entry,
			"adaptive",
			"first",
			new Set(["unabhaengigkeit"]),
		);
		expect(dealt.cards).toEqual(["lemma", "reading"]);
	});

	test("Lathe scrubber maps 0..100 cleanly across Page, Morphemes, and Lemma stops", () => {
		const haeusern = entryByUnit("haeusern");
		if (!haeusern?.surface) throw new Error("missing haeusern surface");

		expect(latheStopAt(haeusern.surface.lathe, 0).stop.id).toBe("page");
		expect(latheStopAt(haeusern.surface.lathe, 50).stop.id).toBe(
			"morphemes",
		);
		expect(latheStopAt(haeusern.surface.lathe, 100).stop.id).toBe("lemma");
	});

	test("Spelling axis appears on ambiguous entries (Bank, Wald) and hides on unambiguous ones (Haus)", () => {
		const bank = entryByUnit("baenke");
		const haus = entryByUnit("haeusern");
		if (!bank || !haus) throw new Error("missing entries");

		expect(coverAxesOf(bank)).toContain("spelling");
		expect(coverAxesOf(haus)).not.toContain("spelling");
	});
});
