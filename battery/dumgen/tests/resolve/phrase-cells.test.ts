import { expect, test } from "bun:test";
import { surfaceCases } from "../../src/resolve/de/open-route/phrase-cells.js";
import { targetOf } from "../../src/resolve/de/target.js";
import type { RouteKey } from "../../src/segment/de/routes.js";
import type { Unit } from "../../src/segment/segmented-sentence.js";
import {
	attested,
	fakeJev,
	fakeLuna,
	resolveOnce,
	sentenceOf,
	unitOf,
	writes,
} from "./support.js";

// What stands before an agreeing Surface narrows the cases its question
// offers (#1326): its phrase's determiner, the preposition governing the
// phrase, and an ADJ's ending.

/** The cases the unit at `clicked` can take, the Sentence's units routed as `routes` says. */
function casesOf(
	text: string,
	routes: readonly (readonly [number[], RouteKey])[],
	clicked: number,
) {
	const units: Unit[] = routes.map(([segments, key]) =>
		unitOf(segments, key),
	);
	const sentence = { ...sentenceOf(text), units };
	const unit = units[clicked];
	if (!unit || unit.route === "Unresolved") throw Error("no unit");
	return surfaceCases(targetOf(sentence, unit, unit.route), units);
}

test("a preposition, a determiner and an ending each narrow an attributive ADJ's cases", () => {
	// mit0 _1 großem2 _3 Mut3: the preposition and -em agree on Dat.
	expect(
		casesOf(
			"mit großem Mut",
			[
				[[0], "Lexeme/ADP"],
				[[2], "Lexeme/ADJ"],
				[[4], "Lexeme/NOUN"],
			],
			1,
		),
	).toEqual(["Dat"]);
	// in0 _1 den2 _3 großen4 _5 Garten6: in takes Acc or Dat, den Acc or Dat.
	expect(
		casesOf(
			"in den großen Garten",
			[
				[[0], "Lexeme/ADP"],
				[[2, 6], "Lexeme/NOUN"],
				[[4], "Lexeme/ADJ"],
			],
			2,
		),
	).toEqual(["Acc", "Dat"]);
	// Sie0 _1 sehen2 _3 die4 _5 beiden6 _7 alten8 _9 Häuser10 .11: the first
	// determiner of a run opens the phrase, so beiden's own cells are not read.
	expect(
		casesOf(
			"Sie sehen die beiden alten Häuser.",
			[
				[[0], "Lexeme/PRON"],
				[[2], "Lexeme/VERB"],
				[[4, 10], "Lexeme/NOUN"],
				[[6], "Lexeme/NUM"],
				[[8], "Lexeme/ADJ"],
			],
			4,
		),
	).toEqual(["Nom", "Acc"]);
});

test("an attributive ADJ inside its noun's unit reads its cases where that unit opens, over an attribute of its own between", () => {
	// mit0 _1 einer2 _3 in4 _5 einem6 _7 Rohr8 _9 untergebrachten10 _11 Wendel12:
	// in einem Rohr stands between einer and the ADJ, and mit einer is Dat.
	expect(
		casesOf(
			"mit einer in einem Rohr untergebrachten Wendel",
			[
				[[0], "Lexeme/ADP"],
				[[2, 12], "Lexeme/NOUN"],
				[[4], "Lexeme/ADP"],
				[[6, 8], "Lexeme/NOUN"],
				[[10], "Lexeme/ADJ"],
			],
			4,
		),
	).toEqual(["Dat"]);
	// des0 _1 aus2 _3 Hamburg4 _5 kommenden6 _7 Zuges8: des is only Gen.
	expect(
		casesOf(
			"des aus Hamburg kommenden Zuges",
			[
				[[0, 8], "Lexeme/NOUN"],
				[[2], "Lexeme/ADP"],
				[[4], "Lexeme/PROPN"],
				[[6], "Lexeme/ADJ"],
			],
			3,
		),
	).toEqual(["Gen"]);
	// A noun whose unit opens with the noun itself says nothing: all four.
	// aus0 _1 Hamburg2 _3 kommenden4 _5 Zügen6
	expect(
		casesOf(
			"aus Hamburg kommenden Zügen",
			[
				[[0], "Lexeme/ADP"],
				[[2], "Lexeme/PROPN"],
				[[4], "Lexeme/ADJ"],
				[[6], "Lexeme/NOUN"],
			],
			2,
		),
	).toEqual(["Nom", "Acc", "Dat", "Gen"]);
});

test("a circumposition's last word governs nothing after it", () => {
	// von0 _1 seinem2 _3 Bett4 _5 aus6 _7 die8 _9 alte10 _11 Frau12
	expect(
		casesOf(
			"von seinem Bett aus die alte Frau",
			[
				[[0, 6], "Lexeme/ADP"],
				[[2, 4], "Lexeme/NOUN"],
				[[8, 12], "Lexeme/NOUN"],
				[[10], "Lexeme/ADJ"],
			],
			3,
		),
	).toEqual(["Nom", "Acc"]);
});

test("an ADJ whose phrase leaves one case is asked none, and takes it", async () => {
	// Er0 _1 kam2 _3 mit4 _5 großem6 _7 Mut8 .9
	const units = [
		unitOf([0], "Lexeme/PRON"),
		unitOf([2], "Lexeme/VERB"),
		unitOf([4], "Lexeme/ADP"),
		unitOf([6], "Lexeme/ADJ"),
		unitOf([8], "Lexeme/NOUN"),
	];
	const jev = fakeJev({
		comparable: "No",
		attributive: "Yes",
		"agreement.gender": "Masc",
		"agreement.number": "Sing",
	});
	const { result } = await resolveOnce(
		{ jev: jev.ask, luna: writes("groß").ask },
		{
			sentence: { ...sentenceOf("Er kam mit großem Mut."), units },
			unit: unitOf([6], "Lexeme/ADJ"),
		},
	);
	expect(attested(result).surface).toMatchObject({
		inflectionalFeatures: { case: "Dat" },
	});
	expect(jev.questions("grammar")).not.toContain("agreement.case");
});

test("a standalone verbless noun phrase resolves to Nom without asking Case", async () => {
	// Das0 _1 Wiener2 _3 Schnitzel4 !5
	const units = [unitOf([0, 2, 4], "Locution/NOUN")];
	const jev = fakeJev({
		gender: "das",
		number: "Sing",
		coverage: "Full",
	});
	const { result } = await resolveOnce(
		{
			jev: jev.ask,
			luna: writes("Wiener Schnitzel", ["Das", "Wiener", "Schnitzel"])
				.ask,
		},
		{
			sentence: { ...sentenceOf("Das Wiener Schnitzel!"), units },
			unit: units[0] ?? unitOf([0, 2, 4], "Locution/NOUN"),
		},
	);
	expect(attested(result).surface).toMatchObject({
		lemma: {
			canonicalForm: "Wiener Schnitzel",
			coreFeatures: { gender: "Neut" },
		},
		inflectionalFeatures: { case: "Nom", number: "Sing" },
	});
	expect(jev.questions("grammar")).not.toContain("case");
});

test("standalone verbless phrases narrow to Nom across headings, exclamations, leading questions, postnominal modifiers, coordination and DET", async () => {
	// Unpunctuated heading: Das0 _1 kleine2 _3 Haus4
	expect(
		casesOf(
			"Das kleine Haus",
			[
				[[0, 4], "Lexeme/NOUN"],
				[[2], "Lexeme/ADJ"],
			],
			0,
		),
	).toEqual(["Nom"]);
	expect(
		casesOf(
			"Das kleine Haus",
			[
				[[0, 4], "Lexeme/NOUN"],
				[[2], "Lexeme/ADJ"],
			],
			1,
		),
	).toEqual(["Nom"]);

	// Interjection + comma before standalone NP: Ach0 _1 je2 ,3 _4 das5 _6 arme7 _8 Kind9 !10
	expect(
		casesOf(
			"Ach je, das arme Kind!",
			[
				[[0, 2], "Locution/INTJ"],
				[[5, 9], "Lexeme/NOUN"],
				[[7], "Lexeme/ADJ"],
			],
			1,
		),
	).toEqual(["Nom"]);
	expect(
		casesOf(
			"Ach je, das arme Kind!",
			[
				[[0, 2], "Locution/INTJ"],
				[[5, 9], "Lexeme/NOUN"],
				[[7], "Lexeme/ADJ"],
			],
			2,
		),
	).toEqual(["Nom"]);

	// Leading focus particle: Nur0 _1 das2 _3 Wiener4 _5 Schnitzel6 !7
	expect(
		casesOf(
			"Nur das Wiener Schnitzel!",
			[
				[[0], "Lexeme/ADV"],
				[[2, 4, 6], "Locution/NOUN"],
			],
			1,
		),
	).toEqual(["Nom"]);

	// Leading verbless question before a verbal sentence: Das0 _1 Radio2 ?3 _4 Geht5 _6 es7 _8 wieder9 ?10
	expect(
		casesOf(
			"Das Radio? Geht es wieder?",
			[
				[[0, 2], "Lexeme/NOUN"],
				[[5], "Lexeme/VERB"],
				[[7], "Lexeme/PRON"],
				[[9], "Lexeme/ADV"],
			],
			0,
		),
	).toEqual(["Nom"]);

	// Postnominal PP and genitive: the leading NP narrows to Nom, the postnominal genitive stays open.
	// Das0 _1 Ende2 _3 der4 _5 Geschichte6
	expect(
		casesOf(
			"Das Ende der Geschichte",
			[
				[[0, 2], "Lexeme/NOUN"],
				[[4, 6], "Lexeme/NOUN"],
			],
			0,
		),
	).toEqual(["Nom"]);
	expect(
		casesOf(
			"Das Ende der Geschichte",
			[
				[[0, 2], "Lexeme/NOUN"],
				[[4, 6], "Lexeme/NOUN"],
			],
			1,
		),
	).toEqual(["Nom", "Acc", "Dat", "Gen"]);
	// Das0 _1 Haus2 _3 am4 _5 Meer6 !7
	expect(
		casesOf(
			"Das Haus am Meer!",
			[
				[[0, 2], "Lexeme/NOUN"],
				[[4], "Lexeme/ADP"],
				[[6], "Lexeme/NOUN"],
			],
			0,
		),
	).toEqual(["Nom"]);

	// Coordination: verbless Nom propagates to the second conjunct, and Acc stays Acc.
	// Die0 _1 Kinder2 _3 und4 _5 die6 _7 Eltern8 !9
	expect(
		casesOf(
			"Die Kinder und die Eltern!",
			[
				[[0, 2], "Lexeme/NOUN"],
				[[4], "Lexeme/CCONJ"],
				[[6, 8], "Lexeme/NOUN"],
			],
			2,
		),
	).toEqual(["Nom"]);
	// Einen0 _1 Kaffee2 _3 und4 _5 ein6 _7 Bier8 !9
	expect(
		casesOf(
			"Einen Kaffee und ein Bier!",
			[
				[[0, 2], "Lexeme/NOUN"],
				[[4], "Lexeme/CCONJ"],
				[[6, 8], "Lexeme/NOUN"],
			],
			2,
		),
	).toEqual(["Acc"]);

	// Closed DET in a standalone verbless NP drops Acc.
	// Mein0 _1 Buch2 !3
	const detUnits = [
		unitOf([0], "Lexeme/DET", {
			kind: "DET",
			canonicalForm: "mein",
			pronType: "Prs",
			poss: "Yes",
		}),
		unitOf([2], "Lexeme/NOUN"),
	];
	const detJev = fakeJev();
	await resolveOnce(
		{ jev: detJev.ask, luna: fakeLuna().ask },
		{
			sentence: { ...sentenceOf("Mein Buch!"), units: detUnits },
			unit: detUnits[0] ?? unitOf([0], "Lexeme/DET"),
		},
	);
	const offered =
		detJev.sent[0]?.questions.cell?.type === "choice"
			? Object.values(detJev.sent[0].questions.cell.criteria)
					.map(String)
					.filter((text) => text.startsWith("mein"))
			: [];
	expect(offered.length).toBeGreaterThan(0);
	expect(offered.every((text) => text.includes("nominative"))).toBe(true);
});

test("standalone narrowing preserves oblique exclamations, bare vocatives, postpositions, governing adjectives, requests and verbal answers", async () => {
	// Elliptical answer after a question with a verb: Wen0 _1 siehst2 _3 du4 ?5 _6 Das7 _8 Kind9 .10
	expect(
		casesOf(
			"Wen siehst du? Das Kind.",
			[
				[[0], "Lexeme/PRON"],
				[[2], "Lexeme/VERB"],
				[[4], "Lexeme/PRON"],
				[[7, 9], "Lexeme/NOUN"],
			],
			3,
		),
	).toEqual(["Nom", "Acc", "Dat", "Gen"]);

	// Trailing postposition: Das0 _1 Ufer2 _3 entlang4 !5
	expect(
		casesOf(
			"Das Ufer entlang!",
			[
				[[0, 2], "Lexeme/NOUN"],
				[[4], "Lexeme/ADP"],
			],
			0,
		),
	).toEqual(["Nom", "Acc", "Dat", "Gen"]);

	// Trailing governing adjective: Die0 _1 Mühe2 _3 wert4 !5
	expect(
		casesOf(
			"Die Mühe wert!",
			[
				[[0, 2], "Lexeme/NOUN"],
				[[4], "Lexeme/ADJ"],
			],
			0,
		),
	).toEqual(["Nom", "Acc", "Dat", "Gen"]);

	// Trailing directional adverb: Die0 _1 Treppe2 _3 hoch4 !5
	expect(
		casesOf(
			"Die Treppe hoch!",
			[
				[[0, 2], "Lexeme/NOUN"],
				[[4], "Lexeme/ADV"],
			],
			0,
		),
	).toEqual(["Nom", "Acc", "Dat", "Gen"]);

	// Trailing request word: Ein0 _1 Bier2 ,3 _4 bitte5 !6
	expect(
		casesOf(
			"Ein Bier, bitte!",
			[
				[[0, 2], "Lexeme/NOUN"],
				[[5], "Lexeme/INTJ"],
			],
			0,
		),
	).toEqual(["Nom", "Acc", "Dat", "Gen"]);

	// Interjection without a comma does not narrow what follows: Wie0 _1 geht's2 _3 ihr4 _5 heute6 ?7
	expect(
		casesOf(
			"Wie geht's ihr heute?",
			[
				[[0, 2], "Locution/INTJ"],
				[[4], "Lexeme/PRON"],
				[[6], "Lexeme/ADV"],
			],
			1,
		),
	).toEqual(["Nom", "Acc", "Dat", "Gen"]);

	// Oblique exclamation keeps Acc.Sing.Masc: Schönen0 _1 Abend2 !3
	const eveningUnits = [
		unitOf([0], "Lexeme/ADJ"),
		unitOf([2], "Lexeme/NOUN"),
	];
	const eveningJev = fakeJev({
		gender: "der",
		number: "Sing",
		case: "Acc",
	});
	const evening = await resolveOnce(
		{ jev: eveningJev.ask, luna: writes("Abend").ask },
		{
			sentence: { ...sentenceOf("Schönen Abend!"), units: eveningUnits },
			unit: eveningUnits[1] ?? unitOf([2], "Lexeme/NOUN"),
		},
	);
	expect(attested(evening.result).surface).toMatchObject({
		inflectionalFeatures: { case: "Acc", number: "Sing" },
	});

	// Oblique feminine dative/genitive keeps Dat/Gen: Der0 _1 Frau2 !3
	const womanUnits = [unitOf([0, 2], "Lexeme/NOUN")];
	const womanJev = fakeJev({
		gender: "die",
		number: "Sing",
		case: "Dat",
	});
	const woman = await resolveOnce(
		{ jev: womanJev.ask, luna: writes("Frau", ["der", "Frau"]).ask },
		{
			sentence: { ...sentenceOf("Der Frau!"), units: womanUnits },
			unit: womanUnits[0] ?? unitOf([0, 2], "Lexeme/NOUN"),
		},
	);
	expect(attested(woman.result).surface).toMatchObject({
		inflectionalFeatures: { case: "Dat", number: "Sing" },
	});

	// Bare noun after interjection + comma still offers Unmarked for direct address: Hallo0 ,1 _2 Leute3 !4
	const peopleUnits = [
		unitOf([0], "Lexeme/INTJ"),
		unitOf([3], "Lexeme/NOUN"),
	];
	const peopleJev = fakeJev({
		gender: "None",
		number: "Plur",
		case: "Unmarked",
	});
	const people = await resolveOnce(
		{ jev: peopleJev.ask, luna: writes("Leute").ask },
		{
			sentence: { ...sentenceOf("Hallo, Leute!"), units: peopleUnits },
			unit: peopleUnits[1] ?? unitOf([3], "Lexeme/NOUN"),
		},
	);
	expect(attested(people.result).surface).toMatchObject({
		inflectionalFeatures: { case: null, number: "Plur" },
	});
});
