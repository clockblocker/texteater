import { expect, test } from "bun:test";
import { testEffect } from "common-utils/effect-test";
import * as Effect from "effect/Effect";
import {
	locutionSettings,
	wordingOf,
} from "../../../lab/segmentation/de/legacy/locution-choice.js";
import { productionUnitSettings } from "../../../lab/segmentation/de/legacy/units.js";
import type { Answer } from "../../../src/segment/ask.js";
import { sentenceOf } from "../../../src/segment/de/sentence.js";
import { segmentsOf } from "../../lab/evaluation/spec-corpus/fixtures.js";
import { fakeJudge, germanUnits, noul, picked } from "./fake-judge.js";

const withLocution = { ...productionUnitSettings, locution: locutionSettings };

/** The units' Segment groups and the requests' stages, with the Locution Choice on. */
function run(sentence: string, answers: Record<string, Answer>) {
	return Effect.gen(function* () {
		const judge = fakeJudge(answers);
		const units = yield* germanUnits(
			{ segments: segmentsOf(sentence) },
			judge.ask,
			withLocution,
		);
		return {
			groups: units.map((unit) => unit.segments),
			units,
			judge,
		};
	});
}

// Sie0 _1 nahm2 _3 das4 _5 Risiko6 _7 in8 _9 Kauf10 .11
const kauf = "Sie nahm das Risiko in Kauf.";
const idiomUnderFloor = {
	s_article_3: picked("p4"),
	s_idiom_6: picked("p2", { p2: 0.4, none: 0.6 }),
};

const fixedSide = picked("fixed", { fixed: 0.8, free: 0.2 });

testEffect(
	"an idiom host share under the floor asks the Locution Choice; both units fixed merge, with the opening preposition",
	() =>
		Effect.gen(function* () {
			const { groups, units, judge } = yield* run(kauf, {
				...idiomUnderFloor,
				lc_2_x_6_l: fixedSide,
				lc_2_x_6_r: fixedSide,
				r_2_5_6: picked("Locution/VERB", {
					"Locution/VERB": 0.6,
					"Lexeme/VERB": 0.4,
				}),
			});
			const locution = judge.questionsOf("locution");
			expect(Object.keys(locution ?? {})).toEqual([
				"lc_2_x_6_l",
				"lc_2_x_6_r",
			]);
			// The judge sees the unit the merge would make, the opening in included.
			expect(JSON.stringify(locution)).toContain(
				'one established multiword expression, \\"nahm … in Kauf\\"',
			);
			expect(groups).toEqual([[0], [2, 8, 10], [4, 6]]);
			expect(
				units.find((unit) => unit.segments.length === 3)?.route,
			).toEqual(
				expect.objectContaining({ family: "Locution", kind: "VERB" }),
			);
			// The new group's route is asked after the batches.
			expect(judge.stages().at(-1)).toBe("route-extra");
		}),
);

testEffect(
	"a merge needs both units fixed at the floor; a free unit keeps them apart",
	() =>
		Effect.gen(function* () {
			const { groups } = yield* run(kauf, {
				...idiomUnderFloor,
				lc_2_x_6_l: fixedSide,
				lc_2_x_6_r: picked("free", { fixed: 0.4, free: 0.6 }),
			});
			expect(groups).toEqual([[0], [2], [4, 6], [8], [10]]);
		}),
);

testEffect(
	"without the setting, or with no candidate, no locution request is sent",
	() =>
		Effect.gen(function* () {
			const off = fakeJudge(idiomUnderFloor);
			const { locution: _, ...without } = productionUnitSettings;
			yield* germanUnits(
				{ segments: segmentsOf(kauf) },
				off.ask,
				without,
			);
			expect(off.questionsOf("locution")).toBeUndefined();
			const { judge } = yield* run(kauf, {});
			expect(judge.questionsOf("locution")).toBeUndefined();
		}),
);

testEffect(
	"no merge reaches a unit of one word the Rules keep apart: a pronoun, nicht or a modal",
	() =>
		Effect.gen(function* () {
			// Es0 _1 tut2 _3 uns4 _5 leid6 .7: Es and tut … leid heard as one expression.
			const { judge } = yield* run("Es tut uns leid.", {
				f_1: noul(0.6),
				f_2: noul(0.9),
				f_4: noul(0.9),
				e_1_2: noul(0.65),
				e_2_4: noul(0.95),
			});
			expect(judge.questionsOf("locution")).toBeUndefined();
			// Er0 _1 kann2 _3 nicht4 _5 schwimmen6 .7
			const modal = yield* run("Er kann nicht schwimmen.", {
				f_2: noul(0.6),
				f_3: noul(0.6),
				f_4: noul(0.6),
				e_2_4: noul(0.6),
				e_3_4: noul(0.6),
			});
			expect(modal.judge.questionsOf("locution")).toBeUndefined();
		}),
);

test("the wording shows the pieces as written, with … for a gap", () => {
	const sentence = sentenceOf({
		segments: segmentsOf("Er hat, wie man sagt, Schwein gehabt."),
	});
	expect(wordingOf({ sentence }, [2, 6, 7])).toBe("hat … Schwein gehabt");
	expect(wordingOf({ sentence }, [1, 2])).toBe("Er hat");
});

// Zu0 m1 _2 Beispiel3 _4 fängt5 _6 die7 _8 Schule9 _10 morgen11 _12 an13 .14
const zumBeispiel = [
	{ kind: "ResolvableText", text: "Zu", surface: "zu" },
	{ kind: "ResolvableText", text: "m", surface: "dem" },
	...segmentsOf(" Beispiel fängt die Schule morgen an."),
] as const;

/**
 * tf-demo's live smoke (#851): nomination hears zum Beispiel, but under the
 * floors (fixedness Zu 0.63 to 0.68, m 0.37 to 0.43, Beispiel 0.81;
 * expression Zu~Beispiel 0.49 to 0.63, m~Beispiel 0.65 to 0.70).
 */
const zumBeispielHeard: Record<string, Answer> = {
	f_1: noul(0.65),
	f_2: noul(0.4),
	f_3: noul(0.81),
	e_1_2: noul(0.62),
	e_1_3: noul(0.55),
	e_2_3: noul(0.68),
	s_particle_8: picked("p4"),
	s_article_5: picked("p6"),
};

/** The same with Beispiel read fixed under the expression floor. */
const zumBeispielUnder: Record<string, Answer> = {
	...zumBeispielHeard,
	f_3: noul(0.65),
};

testEffect(
	"Zum Beispiel, capitalized and fused: Beispiel read fixed at the floor takes the fused word; under it, m still joins its noun; an accepted link keeps the fused halves together",
	() =>
		Effect.gen(function* () {
			const segments = [...zumBeispiel];
			const sentence = sentenceOf({ segments });
			expect(
				sentence.pieces.slice(0, 2).map((piece) => piece.fusedWord),
			).toEqual(["Zum", "Zum"]);
			const production = yield* germanUnits(
				{ segments },
				fakeJudge(zumBeispielHeard).ask,
			);
			expect(production.map((unit) => unit.segments)).toEqual([
				[0, 1, 3],
				[5, 13],
				[7, 9],
				[11],
			]);
			// Under the floor no link holds Zum Beispiel, and the fused article
			// still never stands alone (#1334).
			const under = yield* germanUnits(
				{ segments },
				fakeJudge(zumBeispielUnder).ask,
			);
			expect(under.map((unit) => unit.segments)).toEqual([
				[0],
				[1, 3],
				[5, 13],
				[7, 9],
				[11],
			]);
			// One expression link over the floors, and the fused halves follow it.
			const linked = yield* germanUnits(
				{ segments },
				fakeJudge({
					...zumBeispielUnder,
					f_2: noul(0.6),
					e_2_3: noul(0.75),
				}).ask,
			);
			expect(linked.map((unit) => unit.segments)).toContainEqual([
				0, 1, 3,
			]);
		}),
);

testEffect(
	"Zum Beispiel: the Locution Choice asks about the heard links and, both units fixed, makes [Zu, m, Beispiel] one Locution",
	() =>
		Effect.gen(function* () {
			const judge = fakeJudge({
				...zumBeispielUnder,
				// m joined Beispiel (#1334), so one link is left between the units.
				lc_1_x_2_3_l: fixedSide,
				lc_1_x_2_3_r: fixedSide,
				r_1_2_3: picked("Locution/ADV"),
			});
			const units = yield* germanUnits(
				{ segments: [...zumBeispiel] },
				judge.ask,
				withLocution,
			);
			const locution = judge.questionsOf("locution");
			expect(JSON.stringify(locution)).toContain(
				'expression, \\"Zum Beispiel\\"',
			);
			expect(units[0]).toEqual({
				segments: [0, 1, 3],
				route: expect.objectContaining({
					family: "Locution",
					kind: "ADV",
				}),
			});
		}),
);

testEffect(
	"a fused word split between units is a candidate when the other unit holds a possibly fixed word: Im Allgemeinen",
	() =>
		Effect.gen(function* () {
			// I0 m1 _2 Allgemeinen3 _4 ist5 _6 er7 _8 pünktlich9 .10
			const segments = [
				{ kind: "ResolvableText", text: "I", surface: "in" },
				{ kind: "ResolvableText", text: "m", surface: "dem" },
				...segmentsOf(" Allgemeinen ist er pünktlich."),
			] as const;
			const judge = fakeJudge({
				f_3: noul(0.7),
				s_article_2: picked("p3", { p3: 0.6, none: 0.4 }),
				lc_1_x_2_3_l: fixedSide,
				lc_1_x_2_3_r: fixedSide,
			});
			const units = yield* germanUnits(
				{ segments: [...segments] },
				judge.ask,
				withLocution,
			);
			expect(units.map((unit) => unit.segments)).toEqual([
				[0, 1, 3],
				[5],
				[7],
				[9],
			]);
			// Without a possibly fixed word beside it, the fused piece asks nothing.
			const plain = fakeJudge({ s_article_2: picked("p3") });
			yield* germanUnits(
				{ segments: [...segments] },
				plain.ask,
				withLocution,
			);
			expect(plain.questionsOf("locution")).toBeUndefined();
		}),
);

testEffect(
	"an unfused free adposition right before a possibly fixed Lexeme unit enters the Locution Choice even without an expression pair: um seinetwillen, in der Regel",
	() =>
		Effect.gen(function* () {
			// Nicht0 _1 um2 _3 seinetwillen4 .5 (pieces: p1 Nicht, p2 um, p3 seinetwillen)
			const merged = yield* run("Nicht um seinetwillen.", {
				f_2: noul(0.15),
				f_3: noul(0.41),
				lc_2_x_3_l: fixedSide,
				lc_2_x_3_r: fixedSide,
				r_2_3: picked("Locution/ADV"),
			});
			expect(
				Object.keys(merged.judge.questionsOf("locution") ?? {}),
			).toEqual(["lc_2_x_3_l", "lc_2_x_3_r"]);
			expect(merged.groups).toEqual([[0], [2, 4]]);
			expect(merged.units[1]?.route).toEqual(
				expect.objectContaining({ family: "Locution", kind: "ADV" }),
			);

			// Rejected by the Locution Choice: stays split.
			const keptApart = yield* run("Nicht um seinetwillen.", {
				f_2: noul(0.15),
				f_3: noul(0.41),
				lc_2_x_3_l: picked("none", { fixed: 0.1, none: 0.9 }),
				lc_2_x_3_r: picked("none", { fixed: 0.1, none: 0.9 }),
			});
			expect(keptApart.groups).toEqual([[0], [2], [4]]);

			// Adposition before [article, Noun]: triggers when the noun is fixed, not when only the article is.
			// In0 _1 der2 _3 Regel4 _5 klappt6 _7 es8 .9
			const inDerRegel = yield* run("In der Regel klappt es.", {
				s_article_2: picked("p3"),
				f_1: noul(0.1),
				f_3: noul(0.5),
				lc_1_x_2_3_l: fixedSide,
				lc_1_x_2_3_r: fixedSide,
				r_1_2_3: picked("Locution/ADV"),
			});
			expect(
				Object.keys(inDerRegel.judge.questionsOf("locution") ?? {}),
			).toEqual(["lc_1_x_2_3_l", "lc_1_x_2_3_r"]);
			expect(inDerRegel.groups).toContainEqual([0, 2, 4]);

			const articleOnlyFixed = yield* run("Wegen des Wetters blieb er.", {
				s_article_2: picked("p3"),
				f_2: noul(0.35),
				f_3: noul(0.05),
			});
			expect(
				articleOnlyFixed.judge.questionsOf("locution"),
			).toBeUndefined();

			// Preposition before another preposition (von zu) does not trigger.
			const prepPrep = yield* run("Er arbeitet von zu Hause.", {
				f_4: noul(0.45),
			});
			expect(
				Object.keys(prepPrep.judge.questionsOf("locution") ?? {}),
			).toEqual([]);
		}),
);

testEffect(
	"a plain circumposition merges in the Locution Choice only with units inside its bracket, never a word outside it",
	() =>
		Effect.gen(function* () {
			// Nicht0 _1 um2 _3 ihn4 ,5 _6 sondern7 _8 um9 _10 Himmels11 _12 willen13 .14
			// pieces: p1 Nicht, p2 um, p3 ihn, p4 sondern, p5 um, p6 Himmels, p7 willen
			const judge = fakeJudge({
				c_5_7: noul(0.95),
				f_2: noul(0.48),
				f_4: noul(0.5),
				f_5: noul(0.53),
				f_6: noul(0.6),
				f_7: noul(0.71),
				e_2_7: noul(0.63),
				e_4_5: noul(0.57),
				e_5_6: noul(0.65),
				lc_5_7_x_6_l: fixedSide,
				lc_5_7_x_6_r: fixedSide,
				r_5_6_7: picked("Locution/INTJ"),
			});
			const units = yield* germanUnits(
				{
					segments: segmentsOf(
						"Nicht um ihn, sondern um Himmels willen.",
					),
				},
				judge.ask,
				withLocution,
			);
			const asked = Object.keys(judge.questionsOf("locution") ?? {});
			// Inside the bracket (Himmels, p6) is asked and merges into [um, Himmels, willen].
			expect(asked).toContain("lc_5_7_x_6_l");
			expect(asked).toContain("lc_5_7_x_6_r");
			// Outside the bracket (p2 um, p4 sondern) must never merge into [p5 um, p7 willen].
			expect(asked.some((id) => id.includes("lc_2_x_5_7"))).toBe(false);
			expect(asked.some((id) => id.includes("lc_4_x_5_7"))).toBe(false);
			expect(units.map((unit) => unit.segments)).toContainEqual([
				9, 11, 13,
			]);
		}),
);

testEffect(
	"production asks the Locution Choice and merges at 0.6 (#851, X5)",
	() =>
		Effect.gen(function* () {
			expect(productionUnitSettings.locution).toEqual({
				floor: 0.6,
				absorb: true,
				members: 0.7,
			});
			const at = (share: number) =>
				run(kauf, {
					...idiomUnderFloor,
					lc_2_x_6_l: fixedSide,
					lc_2_x_6_r: picked("fixed", {
						fixed: share,
						free: 1 - share,
					}),
				}).pipe(Effect.map(({ groups }) => groups));
			const judge = fakeJudge({
				...idiomUnderFloor,
				lc_2_x_6_l: fixedSide,
				lc_2_x_6_r: picked("fixed", { fixed: 0.55, free: 0.45 }),
			});
			const units = yield* germanUnits(
				{ segments: segmentsOf(kauf) },
				judge.ask,
			);
			expect(judge.questionsOf("locution")).toBeDefined();
			expect(units.map((unit) => unit.segments)).toEqual(yield* at(0.4));
			expect(yield* at(0.55)).toContainEqual([2, 8, 10]);
		}),
);
