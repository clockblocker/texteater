import { describe, expect, test } from "bun:test";
import type * as Dumrel from "dumrel/types";

import {
	breakdownConstituentsKey,
	breakdownConstituentsOf,
	buildBreakdownSentence,
	fusionLookupsNeeded,
} from "../server/breakdownSentence";

type Constituent = NonNullable<
	NonNullable<Dumrel.ReadingKnowledge["breakdown"]>["constituents"]
>[number];

const shadow = (
	kind: string,
	canonicalForm: string,
	language = "de",
): NonNullable<Extract<Constituent, { target?: unknown }>["target"]> =>
	({
		language,
		family: "Lexeme",
		kind,
		canonicalForm,
	}) as NonNullable<Extract<Constituent, { target?: unknown }>["target"]>;

describe("buildBreakdownSentence", () => {
	test("builds multi-word article+noun and verb units for eine Rolle spielen", () => {
		const constituents: Constituent[] = [
			{ letters: "eine Rolle", target: shadow("NOUN", "Rolle") },
			{ letters: " " },
			{ letters: "spielen", target: shadow("VERB", "spielen") },
		];
		expect(fusionLookupsNeeded("de", constituents)).toEqual([]);
		const built = buildBreakdownSentence({ language: "de", constituents });
		expect(built).toEqual({
			stitchedText: "eine Rolle spielen",
			segments: [
				{ kind: "ResolvableText", text: "eine" },
				{ kind: "Whitespace", text: " " },
				{ kind: "ResolvableText", text: "Rolle" },
				{ kind: "Whitespace", text: " " },
				{ kind: "ResolvableText", text: "spielen" },
			],
			units: [
				{
					segments: [0, 2],
					route: { language: "de", family: "Lexeme", kind: "NOUN" },
				},
				{
					segments: [4],
					route: { language: "de", family: "Lexeme", kind: "VERB" },
				},
			],
		});
	});

	test("marks fused preposition+article pieces with fusionGroup and surfaces", () => {
		const constituents: Constituent[] = [
			{ letters: "zu", target: shadow("ADP", "zu") },
			{ letters: "r Sprache", target: shadow("NOUN", "Sprache") },
			{ letters: " " },
			{ letters: "bringen", target: shadow("VERB", "bringen") },
		];
		expect(fusionLookupsNeeded("de", constituents)).toEqual(["zur"]);
		const built = buildBreakdownSentence({
			language: "de",
			constituents,
			fusions: new Map([["zur", ["zu", "der"]]]),
		});
		expect(built).toEqual({
			stitchedText: "zur Sprache bringen",
			segments: [
				{
					kind: "ResolvableText",
					text: "zu",
					surface: "zu",
					fusionGroup: 0,
				},
				{
					kind: "ResolvableText",
					text: "r",
					surface: "der",
					fusionGroup: 0,
				},
				{ kind: "Whitespace", text: " " },
				{ kind: "ResolvableText", text: "Sprache" },
				{ kind: "Whitespace", text: " " },
				{ kind: "ResolvableText", text: "bringen" },
			],
			units: [
				{
					segments: [0],
					route: { language: "de", family: "Lexeme", kind: "ADP" },
				},
				{
					segments: [1, 3],
					route: { language: "de", family: "Lexeme", kind: "NOUN" },
				},
				{
					segments: [5],
					route: { language: "de", family: "Lexeme", kind: "VERB" },
				},
			],
		});
	});

	test("keeps punctuation, ellipses, and unlinked placeholder fillers non-clickable", () => {
		const constituents: Constituent[] = [
			{ letters: "um", target: shadow("ADP", "um") },
			{ letters: " … " },
			{ letters: "zu", target: shadow("PART", "zu") },
		];
		const built = buildBreakdownSentence({ language: "de", constituents });
		expect(built).toEqual({
			stitchedText: "um … zu",
			segments: [
				{ kind: "ResolvableText", text: "um" },
				{ kind: "Whitespace", text: " " },
				{ kind: "Punctuation", text: "…" },
				{ kind: "Whitespace", text: " " },
				{ kind: "ResolvableText", text: "zu" },
			],
			units: [
				{
					segments: [0],
					route: { language: "de", family: "Lexeme", kind: "ADP" },
				},
				{
					segments: [4],
					route: { language: "de", family: "Lexeme", kind: "PART" },
				},
			],
		});

		const withPlaceholder = buildBreakdownSentence({
			language: "de",
			constituents: [
				{ letters: "jdm. " },
				{ letters: "eine Rolle", target: shadow("NOUN", "Rolle") },
			],
		});
		expect(withPlaceholder?.segments.slice(0, 3)).toEqual([
			{ kind: "OpaqueText", text: "jdm" },
			{ kind: "Punctuation", text: "." },
			{ kind: "Whitespace", text: " " },
		]);
		expect(withPlaceholder?.units).toEqual([
			{
				segments: [3, 5],
				route: { language: "de", family: "Lexeme", kind: "NOUN" },
			},
		]);
	});

	test("merges a Saying's lexical reflexive piece with its verb into one unit", () => {
		const constituents: Constituent[] = [
			{ letters: "Das Blatt", target: shadow("NOUN", "Blatt") },
			{ letters: " " },
			{ letters: "wendet", target: shadow("VERB", "wenden") },
			{ letters: " " },
			{ letters: "sich", target: shadow("VERB", "wenden") },
		];
		const built = buildBreakdownSentence({ language: "de", constituents });
		expect(built?.units).toEqual([
			{
				segments: [0, 2],
				route: { language: "de", family: "Lexeme", kind: "NOUN" },
			},
			{
				segments: [4, 6],
				route: { language: "de", family: "Lexeme", kind: "VERB" },
			},
		]);
	});

	test("extracts ClosedClassIdentity from stored DET/PRON Lemmas and keeps key stable across Shadow -> Lemma migration", () => {
		const shadowPieces: Constituent[] = [
			{ letters: "alles", target: shadow("PRON", "alle") },
			{ letters: " " },
			{ letters: "in", target: shadow("ADP", "in") },
			{ letters: " " },
			{ letters: "allem", target: shadow("PRON", "alle") },
		];
		const lemmaPieces: Constituent[] = [
			{
				letters: "alles",
				target: {
					unitKind: "Lemma",
					language: "de",
					family: "Lexeme",
					kind: "PRON",
					canonicalForm: "alle",
					coreFeatures: {
						case: null,
						gender: null,
						number: null,
						person: null,
						polite: null,
						poss: null,
						pronType: "Tot",
					},
				},
			},
			{ letters: " " },
			{ letters: "in", target: shadow("ADP", "in") },
			{ letters: " " },
			{ letters: "allem", target: shadow("PRON", "alle") },
		];

		expect(breakdownConstituentsKey(shadowPieces)).toBe(
			breakdownConstituentsKey(lemmaPieces),
		);

		const built = buildBreakdownSentence({
			language: "de",
			constituents: lemmaPieces,
		});
		expect(built?.units[0]).toEqual({
			segments: [0],
			route: { language: "de", family: "Lexeme", kind: "PRON" },
			identity: { kind: "PRON", canonicalForm: "alle", pronType: "Tot" },
		});
	});

	test("returns null for Morpheme constituents or malformed knowledge", () => {
		expect(breakdownConstituentsOf({})).toBeNull();
		expect(
			buildBreakdownSentence({
				language: "de",
				constituents: [
					{
						letters: "auf",
						target: {
							language: "de",
							family: "Morpheme",
							kind: "Prefix",
							canonicalForm: "auf-",
						},
					},
					{ letters: "machen", target: shadow("VERB", "machen") },
				],
			}),
		).toBeNull();
	});
});
