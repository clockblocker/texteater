import { describe, expect, test } from "bun:test";
import { parseUnit } from "dumling";
import * as Result from "effect/Result";
import { openAttestation } from "../../src/resolve/de/open-route/attestation.js";
import {
	judgedOf,
	plan,
	readFirst,
} from "../../src/resolve/de/open-route/first-request.js";
import { Answered } from "../../src/resolve/de/questions.js";
import { targetOf } from "../../src/resolve/de/target.js";
import type { Answers } from "../../src/segment/ask.js";
import type {
	Segment,
	SegmentedSentence,
} from "../../src/segment/segmented-sentence.js";

const picked = (choice: string) =>
	({
		type: "choice",
		choice,
		confidence: 1,
		probabilities: { [choice]: 1 },
	}) as const;

/** Builds a German Lexeme VERB Attestation from sentence tokens and judged auxiliary uses. */
function buildVerbalAttestation(input: {
	readonly words: readonly string[];
	readonly memberWordIndices: readonly number[];
	readonly canonicalForm: string;
	readonly auxUses: Readonly<Record<string, string>>;
	readonly mood?: "Ind" | "Sub";
	readonly tense?: "Pres" | "Past";
	readonly person?: "1" | "2" | "3";
	readonly number?: "Sing" | "Plur";
}) {
	const segments: Segment[] = [];
	const wordToSegment: number[] = [];
	for (const [index, word] of input.words.entries()) {
		if (index > 0) segments.push({ kind: "Whitespace", text: " " });
		wordToSegment.push(segments.length);
		segments.push({ kind: "ResolvableText", text: word });
	}
	segments.push({ kind: "Punctuation", text: "." });
	const route = {
		language: "de",
		family: "Lexeme",
		kind: "VERB",
	} as const;
	const memberSegments = input.memberWordIndices.map((wordIndex) => {
		const segment = wordToSegment[wordIndex];
		if (segment === undefined) throw Error(`Missing word ${wordIndex}`);
		return segment;
	});
	const unit = { segments: memberSegments, route };
	const sentence: SegmentedSentence = {
		text: segments.map(({ text }) => text).join(""),
		segments,
		units: [unit],
	};
	const target = targetOf(sentence, unit, route);
	const planned = plan(target);
	const answerEntries: Record<string, ReturnType<typeof picked>> = {
		orthography: picked("None"),
		spelling: picked("Canonical"),
		archaic: picked("Current"),
		citation: picked("Used"),
		verbForm: picked("Fin"),
		mood: picked(input.mood ?? "Ind"),
		tense: picked(input.tense ?? "Pres"),
		person: picked(input.person ?? "3"),
		number: picked(input.number ?? "Sing"),
		participle: picked("Past"),
		prefix: picked("None"),
	};
	for (const aux of planned.verbal?.auxiliaries ?? []) {
		const expected = input.auxUses[aux.member.text];
		if (expected === undefined || expected === "Main") {
			answerEntries[aux.use.id] = picked("Main");
			continue;
		}
		const index = aux.uses.indexOf(expected);
		if (index < 0)
			throw Error(
				`Expected use ${expected} not offered for ${aux.member.text}: ${aux.uses.join(", ")}`,
			);
		answerEntries[aux.use.id] = picked(`u${index}`);
	}
	for (const chosen of planned.tail.governable) {
		if (chosen.governed) answerEntries[chosen.governed.id] = picked("Free");
	}
	const answers: Answers = answerEntries;
	const answered = new Answered(answers);
	const firstResult = readFirst(target, planned, answered);
	if (Result.isFailure(firstResult))
		throw Error(`Unresolved: ${firstResult.failure.reason}`);
	const first = firstResult.success;
	const judged = judgedOf(planned, first, answered, new Set());
	const verbal = first.block === "verbal" ? first : undefined;
	const raw = openAttestation(
		target,
		planned.shape,
		planned.article,
		{
			...first,
			realizedCase: undefined,
			expletive: verbal?.expletive,
			auxiliaries: judged.auxiliaries ?? new Set(),
			auxiliaryEvidence: verbal?.auxiliaryEvidence,
			inflection: first.inflection,
		},
		{
			canonicalForm: input.canonicalForm,
			core: first.core,
			normalized: target.members.map(({ text }) => text),
		},
		new Set(),
	);
	const parsed = parseUnit(raw);
	if (!parsed.success || parsed.chain.unitKind !== "Attestation")
		throw Error(
			`Dumling rejected Attestation: ${parsed.success ? parsed.chain.unitKind : parsed.error.message}`,
		);
	return parsed.chain.value;
}

describe("German verbal auxiliaryEvidence preservation", () => {
	test("preserves werden 💭 (würde + Inf) and keeps base-order 'kommen würde'", () => {
		for (const [words, memberWordIndices] of [
			[
				["Er", "würde", "kommen"],
				[1, 2],
			],
			[
				["weil", "er", "kommen", "würde"],
				[2, 3],
			],
		] as const) {
			const attestation = buildVerbalAttestation({
				words,
				memberWordIndices,
				canonicalForm: "kommen",
				auxUses: { würde: "werden 💭" },
				mood: "Sub",
				tense: "Past",
			});
			expect(attestation.surface.normalizedSurface).toBe("kommen würde");
			expect(
				"auxiliaryEvidence" in attestation
					? attestation.auxiliaryEvidence
					: undefined,
			).toEqual([{ canonicalForm: "werden", emojiDescription: "💭" }]);
		}
	});

	test("preserves haben 📌, sein 📋 and sein ⏳ with subordinate base order", () => {
		const cases: ReadonlyArray<{
			readonly words: readonly string[];
			readonly memberWordIndices: readonly number[];
			readonly canonicalForm: string;
			readonly auxUses: Readonly<Record<string, string>>;
			readonly person?: "1" | "2" | "3";
			readonly expectedSurface: string;
			readonly expectedEvidence: {
				canonicalForm:
					| "bekommen"
					| "haben"
					| "lassen"
					| "sein"
					| "werden";
				emojiDescription: string;
			}[];
		}> = [
			{
				words: ["Er", "hat", "zu", "arbeiten"],
				memberWordIndices: [1, 2, 3],
				canonicalForm: "arbeiten",
				auxUses: { hat: "haben 📌" },
				expectedSurface: "zu arbeiten hat",
				expectedEvidence: [
					{ canonicalForm: "haben", emojiDescription: "📌" },
				],
			},
			{
				words: ["weil", "er", "zu", "arbeiten", "hat"],
				memberWordIndices: [2, 3, 4],
				canonicalForm: "arbeiten",
				auxUses: { hat: "haben 📌" },
				expectedSurface: "zu arbeiten hat",
				expectedEvidence: [
					{ canonicalForm: "haben", emojiDescription: "📌" },
				],
			},
			{
				words: ["Das", "ist", "zu", "erledigen"],
				memberWordIndices: [1, 2, 3],
				canonicalForm: "erledigen",
				auxUses: { ist: "sein 📋" },
				expectedSurface: "zu erledigen ist",
				expectedEvidence: [
					{ canonicalForm: "sein", emojiDescription: "📋" },
				],
			},
			{
				words: ["Ich", "bin", "am", "Arbeiten"],
				memberWordIndices: [1, 2, 3],
				canonicalForm: "arbeiten",
				auxUses: { bin: "sein ⏳" },
				person: "1" as const,
				expectedSurface: "am Arbeiten bin",
				expectedEvidence: [
					{ canonicalForm: "sein", emojiDescription: "⏳" },
				],
			},
		];
		for (const item of cases) {
			const attestation = buildVerbalAttestation(item);
			expect(attestation.surface.normalizedSurface).toBe(
				item.expectedSurface,
			);
			expect(
				"auxiliaryEvidence" in attestation
					? attestation.auxiliaryEvidence
					: undefined,
			).toEqual(item.expectedEvidence);
		}
	});

	test("preserves composed auxiliaries and Ersatzinfinitiv order ('hat reparieren lassen')", () => {
		const attestation = buildVerbalAttestation({
			words: ["Er", "hat", "den", "Zaun", "reparieren", "lassen"],
			memberWordIndices: [1, 4, 5],
			canonicalForm: "reparieren",
			auxUses: { hat: "haben 🏁", lassen: "lassen 🗣👉" },
		});
		expect(attestation.surface.normalizedSurface).toBe(
			"hat reparieren lassen",
		);
		expect(
			"auxiliaryEvidence" in attestation
				? attestation.auxiliaryEvidence
				: undefined,
		).toEqual([
			{ canonicalForm: "haben", emojiDescription: "🏁" },
			{ canonicalForm: "lassen", emojiDescription: "🗣👉" },
		]);
	});

	test("omits auxiliaryEvidence when no auxiliary is judged", () => {
		const attestation = buildVerbalAttestation({
			words: ["Er", "kommt"],
			memberWordIndices: [1],
			canonicalForm: "kommen",
			auxUses: {},
		});
		expect(attestation.surface.normalizedSurface).toBe("kommt");
		expect("auxiliaryEvidence" in attestation).toBe(false);
	});
});
