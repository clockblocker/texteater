import { describe, expect, test } from "bun:test";
import * as Effect from "effect/Effect";
import type { Ask } from "../../../src/segment/ask.js";
import {
	type BreakdownInput,
	breakdownState,
} from "../../../src/segment/breakdown-pieces.js";
import { germanConstituents } from "../../../src/segment/de/breakdown/constituents.js";
import { dativeDeterminerOrPronoun } from "../../../src/segment/de/breakdown/forms.js";
import { germanMorphemes } from "../../../src/segment/de/breakdown/morphemes.js";
import { noneOption } from "../../../src/segment/de/breakdown/word-prompts.js";
import { input, judgeWanting, senseJudge, shown } from "./breakdown-support.js";

const runConstituents = async (
	reading: BreakdownInput,
	ask: Ask,
): Promise<readonly string[] | "NoConstituents"> => {
	const result = await Effect.runPromise(germanConstituents(reading, ask));
	return result.kind === "Constituents" ? shown(result.pieces) : result.kind;
};

describe("pre-sense contender validation for headed compounds", () => {
	test("rejects a non-word head before senseChecked and promotes the valid linking-element split", async () => {
		const judge = senseJudge(
			{
				"Vergangenheit + scharakter": 0.67,
				"Vergangenheits + charakter": 0.3,
				[noneOption]: 0.0,
			},
			{},
			"Charakter",
			"r_0=Lexeme/NOUN",
			"Vergangenheit",
		);
		expect(
			await runConstituents(
				input("Lexeme", "NOUN", "Vergangenheitscharakter", "🕰"),
				judge.ask,
			),
		).toEqual([
			"Vergangenheit→Lexeme/NOUN:Vergangenheit",
			"s→Morpheme/Interfix:-s-",
			"charakter→Lexeme/NOUN:Charakter",
		]);
		// Invalid head `Scharakter` is disqualified before `breakdown-senses` ever runs.
		expect(judge.stages()).not.toContain("breakdown-senses");
		// Both candidate heads (`Scharakter`, `Charakter`) were batched in one `breakdown-words` call.
		const headCalls = judge
			.requests()
			.filter(
				({ stage, questions }) =>
					stage === "breakdown-words" && "h_0" in questions,
			);
		expect(headCalls).toHaveLength(1);
		expect(Object.keys(headCalls[0]?.questions ?? {})).toEqual([
			"h_0",
			"h_1",
		]);
	});

	test("renormalizes surviving weights to promote a valid runner-up below contestFloor", async () => {
		const judge = senseJudge(
			{
				"Freiheit + skampf": 0.88,
				"Freiheits + kampf": 0.1,
				[noneOption]: 0.01,
			},
			{},
			"Kampf",
			"r_0=Lexeme/NOUN",
			"Freiheit",
		);
		expect(
			await runConstituents(
				input("Lexeme", "NOUN", "Freiheitskampf", "✊"),
				judge.ask,
			),
		).toEqual([
			"Freiheit→Lexeme/NOUN:Freiheit",
			"s→Morpheme/Interfix:-s-",
			"kampf→Lexeme/NOUN:Kampf",
		]);
		expect(judge.stages()).not.toContain("breakdown-senses");
	});

	test("drops rounding-noise cuts when the top pick fails head validation and returns NoConstituents without cranberry check", async () => {
		const judge = senseJudge(
			{
				"Minister + ium": 0.89,
				"Ministe + rium": 0.02,
				[noneOption]: 0.04,
			},
			{},
		);
		expect(
			await runConstituents(
				input("Lexeme", "NOUN", "Ministerium", "🏛"),
				judge.ask,
			),
		).toBe("NoConstituents");
		// Only one head-check call for `Ium`, no loop over noise cuts and no cranberry word test.
		expect(
			judge.stages().filter((stage) => stage === "breakdown-words"),
		).toHaveLength(1);
	});
});

describe("closed-class trailing pronoun routing on non-headed words", () => {
	test("dativeDeterminerOrPronoun matches dative DET/PRON cells like dem, never das or der", () => {
		expect(dativeDeterminerOrPronoun("dem")).toBe(true);
		expect(dativeDeterminerOrPronoun("das")).toBe(false);
		expect(dativeDeterminerOrPronoun("der")).toBe(false);
		expect(dativeDeterminerOrPronoun("bald")).toBe(false);
	});

	test("dem in ehedem and dessen in unterdessen link to PRON unasked", async () => {
		const ehedemJudge = senseJudge(
			{ "ehe + dem": 0.9 },
			{},
			"r_0=Lexeme/ADV",
		);
		expect(
			await runConstituents(
				input("Lexeme", "ADV", "ehedem", "⏪"),
				ehedemJudge.ask,
			),
		).toEqual(["ehe→Lexeme/ADV:ehe", "dem→Lexeme/PRON:dem"]);
		const ehedemRouted = ehedemJudge
			.requests()
			.filter(({ stage }) => stage === "breakdown-routes")
			.flatMap(({ questions }) =>
				Object.values(questions).map(({ instructions }) =>
					String(instructions),
				),
			);
		expect(ehedemRouted.some((text) => text.includes('"dem"'))).toBe(false);

		const unterdessenJudge = senseJudge(
			{ "unter- (prefix) + dessen": 0.9 },
			{},
		);
		expect(
			await runConstituents(
				input("Lexeme", "ADV", "unterdessen", "⏳"),
				unterdessenJudge.ask,
			),
		).toEqual(["unter→Lexeme/ADP:unter", "dessen→Lexeme/PRON:dessen"]);
		expect(unterdessenJudge.stages()).not.toContain("breakdown-routes");
	});
});

describe("breakdownState omits occurrence sentence (ADR 0050)", () => {
	test("long encounter sentences are excluded from Jev breakdown state", () => {
		const state = breakdownState(
			{
				...input("Lexeme", "ADV", "ehedem", "⏪"),
				sentence:
					"Sie spielte vormals, ehedem, in den alten Tagen, der Welt vor dem großen Kriege.",
			},
			"word",
		);
		expect(state).toEqual({
			word: "ehedem",
			route: "Lexeme ADV",
			meaning: "⏪",
		});
		expect("sentence" in state).toBe(false);
	});
});

describe("germanMorphemes suffix-kind filtering", () => {
	test("verb-only -el is not offered on nouns ending in -el", async () => {
		const judge = judgeWanting();
		const pieces = await Effect.runPromise(
			germanMorphemes(
				input("Lexeme", "NOUN", "Kapitel", "📖"),
				judge.ask,
			),
		);
		expect(shown(pieces)).toEqual([
			"Kapitel→Morpheme/Root:kapitel",
			"→Morpheme/Ending:∅",
		]);
		expect(judge.stages()).toEqual([]);
	});

	test("-er is not offered before -en on verbs ending in -ieren", async () => {
		const judge = judgeWanting("stud (Root) · ier (Suffix) · en (Ending)");
		const pieces = await Effect.runPromise(
			germanMorphemes(
				input("Lexeme", "VERB", "studieren", "📚"),
				judge.ask,
			),
		);
		expect(shown(pieces)).toEqual([
			"stud→Morpheme/Root:stud",
			"ier→Morpheme/Suffix:-ier",
			"en→Morpheme/Ending:-en",
		]);
		const splitCriteria = judge
			.requests()
			.filter(({ stage }) => stage === "breakdown-morphemes")
			.flatMap(({ questions }) =>
				questions.split?.type === "choice"
					? Object.values(questions.split.criteria).map(String)
					: [],
			);
		expect(splitCriteria).toEqual([
			"studier (Root) · en (Ending)",
			"stud (Root) · ier (Suffix) · en (Ending)",
		]);
	});
});
