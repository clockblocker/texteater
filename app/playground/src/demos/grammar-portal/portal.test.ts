import { describe, expect, test } from "bun:test";
import { caseByUnit } from "./cases";
import {
	deckCardsFor,
	hasParadigmTable,
	isZeroMarkedCase,
	partitionSightings,
	resolveLicenceGroup,
	syncreticTwinsOf,
} from "./logic";

describe("grammar-portal deductive & inductive logic", () => {
	test("Syncretism X-Ray identifies identical twin cells on detaillierte and der Frau", () => {
		const det = caseByUnit("detaillierte");
		const frau = caseByUnit("der-frau");
		if (!det || !frau) throw new Error("missing cases");

		expect(syncreticTwinsOf(det.surface.bloom).length).toBe(4);
		expect(syncreticTwinsOf(frau.surface.bloom).map((c) => c.id)).toEqual([
			"art-m-nom",
		]);
	});

	test("HistoryMode partitions Echo Loom sightings between Chapter 5 personal conquests and Day 1 cold-start seeds", () => {
		const haeusern = caseByUnit("haeusern");
		if (!haeusern) throw new Error("missing haeusern");
		const stamp = haeusern.surface.echo.stamps.find((s) => s.id === "er-n");
		if (!stamp) throw new Error("missing er-n stamp");

		const ch5 = partitionSightings(stamp.lines, "chapter-5");
		expect(ch5.personal.length).toBe(4);
		expect(ch5.seeds.length).toBe(0);

		const day1 = partitionSightings(stamp.lines, "day-1");
		expect(day1.personal.length).toBe(1);
		expect(day1.seeds.length).toBe(3);
	});

	test("LicenceGroup doublet resolves Bänke to the 🪑 bench reading", () => {
		const baenke = caseByUnit("baenke");
		if (!baenke) throw new Error("missing baenke");

		const active = resolveLicenceGroup(baenke.surface.bloom);
		expect(active?.id).toBe("bench");
		expect(active?.plural).toBe("die Bänke");
	});

	test("Zero-mark detector identifies plural Mädchen", () => {
		const maedchen = caseByUnit("maedchen");
		const haeusern = caseByUnit("haeusern");
		if (!maedchen || !haeusern) throw new Error("missing cases");

		expect(isZeroMarkedCase(maedchen)).toBe(true);
		expect(isZeroMarkedCase(haeusern)).toBe(false);
	});

	test("Locution (hatte … zu tun) refuses a fake paradigm grid and includes an Attestation card", () => {
		const loc = caseByUnit("hatte-zu-tun");
		if (!loc) throw new Error("missing locution");

		expect(hasParadigmTable(loc)).toBe(false);
		expect(deckCardsFor(loc)).toEqual([
			"attestation",
			"surface",
			"lemma",
			"reading",
		]);
	});
});
