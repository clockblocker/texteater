import { describe, expect, test } from "bun:test";
import * as Effect from "effect/Effect";
import { InvalidModelOutput } from "../../src/errors.js";
import { operations } from "../../src/operations.js";
import type { RouteKey } from "../../src/segment/de/routes.js";
import { liveOver } from "../live-over.js";
import {
	attested,
	fakeJev,
	resolveOnce,
	sentenceOf,
	unitOf,
	writes,
} from "./support.js";

async function expectInvalidHeadword(
	sentence: string,
	segments: number[],
	route: RouteKey,
	canonicalForm: string,
	jevAnswers: Readonly<Record<string, string>> = {},
) {
	const failure = await Effect.runPromise(
		Effect.flip(
			operations.resolve
				.grammar({
					language: "de",
					sentence: sentenceOf(sentence),
					unit: unitOf(segments, route),
					neighbours: {},
					lemmaCandidates: [],
				})
				.pipe(
					Effect.provide(
						liveOver({
							jev: fakeJev(jevAnswers).ask,
							luna: writes(canonicalForm).ask,
						}),
					),
				),
		),
	);
	expect(failure).toBeInstanceOf(InvalidModelOutput);
	expect(failure.stage).toBe("canonical");
	return failure;
}

describe("German verb headword guards", () => {
	test("rejects multi-word Lexeme/VERB canonicalForm such as 'gefasst sein'", async () => {
		const err = await expectInvalidHeadword(
			"Mach dich darauf gefasst.",
			[6],
			"Lexeme/VERB",
			"gefasst sein",
			{ verbForm: "Part", participle: "Past" },
		);
		expect(err.message).toContain("single word");
	});

	test("rejects Locution/VERB head-verb swap ([Mach, dich, gefasst] -> 'gefasst sein')", async () => {
		const err = await expectInvalidHeadword(
			"Mach dich darauf gefasst.",
			[0, 2, 6],
			"Locution/VERB",
			"gefasst sein",
			{ verbForm: "Fin", mood: "Imp", person: "2", number: "Sing" },
		);
		expect(err.message).toContain("swapped attested head");
	});

	test("rejects Lexeme/VERB head-verb swap ([gefasst] -> 'sein', [kommt] -> 'gehen')", async () => {
		await expectInvalidHeadword(
			"Er hat Mut gefasst.",
			[6],
			"Lexeme/VERB",
			"sein",
			{ verbForm: "Part", participle: "Past" },
		);
		await expectInvalidHeadword(
			"Er kommt heute.",
			[2],
			"Lexeme/VERB",
			"gehen",
			{ verbForm: "Fin", mood: "Ind", tense: "Pres" },
		);
	});

	test("accepts Locution/VERB '[Mach, dich, gefasst]' -> 'gefasst machen'", async () => {
		const { result } = await resolveOnce(
			{
				jev: fakeJev({
					verbForm: "Fin",
					mood: "Imp",
					person: "2",
					number: "Sing",
					coverage: "Full",
				}).ask,
				luna: writes("gefasst machen").ask,
			},
			{
				sentence: sentenceOf("Mach dich darauf gefasst."),
				unit: unitOf([0, 2, 6], "Locution/VERB"),
			},
		);
		expect(attested(result).surface.lemma.canonicalForm).toBe(
			"gefasst machen",
		);
	});

	test("accepts suppletive, strong, irregular, modal, Partizip II and separable-prefix German verbs", async () => {
		const validCases: readonly {
			readonly sentence: string;
			readonly segments: number[];
			readonly canonicalForm: string;
			readonly jev?: Readonly<Record<string, string>>;
		}[] = [
			{ sentence: "Er ist müde.", segments: [2], canonicalForm: "sein" },
			{ sentence: "Er war müde.", segments: [2], canonicalForm: "sein" },
			{ sentence: "Ich bin da.", segments: [2], canonicalForm: "sein" },
			{
				sentence: "Er wäre froh.",
				segments: [2],
				canonicalForm: "sein",
			},
			{
				sentence: "Er ist gewesen.",
				segments: [2, 4],
				canonicalForm: "sein",
				jev: { aux_m0: "u0" },
			},
			{
				sentence: "Sei ruhig!",
				segments: [0],
				canonicalForm: "sein",
				jev: { mood: "Imp", person: "2", number: "Sing" },
			},
			{
				sentence: "Er hat Zeit.",
				segments: [2],
				canonicalForm: "haben",
			},
			{
				sentence: "Er hatte Zeit.",
				segments: [2],
				canonicalForm: "haben",
			},
			{
				sentence: "Er wird alt.",
				segments: [2],
				canonicalForm: "werden",
			},
			{
				sentence: "Er wurde alt.",
				segments: [2],
				canonicalForm: "werden",
			},
			{
				sentence: "Er ging heim.",
				segments: [2],
				canonicalForm: "gehen",
			},
			{
				sentence: "Er ist gegangen.",
				segments: [2, 4],
				canonicalForm: "gehen",
				jev: { aux_m0: "u0" },
			},
			{
				sentence: "Er stand auf.",
				segments: [2],
				canonicalForm: "stehen",
			},
			{
				sentence: "Er brachte Brot.",
				segments: [2],
				canonicalForm: "bringen",
			},
			{
				sentence: "Er dachte nach.",
				segments: [2],
				canonicalForm: "denken",
				jev: { prefix: "None" },
			},
			{
				sentence: "Er nahm Geld.",
				segments: [2],
				canonicalForm: "nehmen",
			},
			{
				sentence: "Er aß Brot.",
				segments: [2],
				canonicalForm: "essen",
			},
			{
				sentence: "Er hat gegessen.",
				segments: [2, 4],
				canonicalForm: "essen",
				jev: { aux_m0: "u0" },
			},
			{
				sentence: "Er weiß alles.",
				segments: [2],
				canonicalForm: "wissen",
			},
			{
				sentence: "Er tat nichts.",
				segments: [2],
				canonicalForm: "tun",
			},
			{
				sentence: "Er darf gehen.",
				segments: [2],
				canonicalForm: "dürfen",
			},
			{
				sentence: "Er kann schwimmen.",
				segments: [2],
				canonicalForm: "können",
			},
			{
				sentence: "Er mag Tee.",
				segments: [2],
				canonicalForm: "mögen",
			},
			{
				sentence: "Er muss los.",
				segments: [2],
				canonicalForm: "müssen",
			},
			{
				sentence: "Er soll warten.",
				segments: [2],
				canonicalForm: "sollen",
			},
			{
				sentence: "Er will schlafen.",
				segments: [2],
				canonicalForm: "wollen",
			},
			{
				sentence: "Mach die Tür auf!",
				segments: [0, 6],
				canonicalForm: "aufmachen",
				jev: {
					prefix: "p0",
					mood: "Imp",
					person: "2",
					number: "Sing",
				},
			},
			{
				sentence: "Ihm blieb nichts übrig.",
				segments: [2, 6],
				canonicalForm: "übrig bleiben",
				jev: { prefix: "p0" },
			},
		];

		for (const item of validCases) {
			const { result } = await resolveOnce(
				{
					jev: fakeJev({ prefix: "None", ...item.jev }).ask,
					luna: writes(item.canonicalForm).ask,
				},
				{
					sentence: sentenceOf(item.sentence),
					unit: unitOf(item.segments, "Lexeme/VERB"),
				},
			);
			expect(attested(result).surface.lemma.canonicalForm).toBe(
				item.canonicalForm,
			);
		}
	});
});
