import { afterEach, beforeEach, expect, jest, test } from "bun:test";
import type { FunctionReturnType } from "convex/server";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { api } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { DEFAULT_KNOWLEDGE_SETTINGS } from "../shared/knowledge-preferences";
import { renderNote } from "../src/notes";
import { ReaderSentence } from "../src/views/reader-sentence";
import { createTestConvex, submitText } from "./support/convex";
import {
	anrufenLemma,
	attest,
	bankLemma,
	encounter,
	insertReading,
} from "./support/presentation";

/* Cross-text encounter memory: calm familiarity cues and quiet encounter counts. */

type ReadingNote = Extract<
	NonNullable<FunctionReturnType<typeof api.readingNotes.get>>,
	{ readonly kind: "Reading" }
>;

const SENTENCE_ID = "sentences_1" as Id<"sentences">;
const ATTESTATION_BANK = "attestations_bank" as Id<"attestations">;
const ATTESTATION_RUFE = "attestations_rufe" as Id<"attestations">;
const ATTESTATION_HAUS = "attestations_haus" as Id<"attestations">;

const hausLemma = {
	unitKind: "Lemma",
	language: "de",
	family: "Lexeme",
	kind: "NOUN",
	canonicalForm: "Haus",
	coreFeatures: { gender: "Neut" },
} as const;

beforeEach(() => {
	jest.useFakeTimers();
});

afterEach(() => {
	jest.useRealTimers();
});

test("projects cross-Scroll familiarity and gender for Visitor A while isolating Visitor B", async () => {
	const t = createTestConvex();
	const bank = await insertReading(t, {
		unitKind: "Reading",
		lemma: bankLemma,
		emojiDescription: "🏦",
	});
	const anrufen = await insertReading(t, {
		unitKind: "Reading",
		lemma: anrufenLemma,
		emojiDescription: "📞",
	});
	const haus = await insertReading(t, {
		unitKind: "Reading",
		lemma: hausLemma,
		emojiDescription: "🏠",
	});

	const scrollOne = await submitText(t, [
		["Die", " ", "Bank", " ", "rufe", " ", "an", "."],
	]);
	const scrollTwo = await submitText(t, [
		[
			"Eine",
			" ",
			"Bank",
			" ",
			"rufe",
			" ",
			"das",
			" ",
			"Haus",
			" ",
			"an",
			".",
		],
	]);
	const [sentenceOne] = scrollOne.segmentIds;
	const [sentenceTwo] = scrollTwo.segmentIds;

	await attest(t, bank, [sentenceOne?.[2]]);
	await attest(t, anrufen, [sentenceOne?.[4], sentenceOne?.[6]]);

	await attest(t, bank, [sentenceTwo?.[2]]);
	await attest(t, anrufen, [sentenceTwo?.[4], sentenceTwo?.[10]]);
	await attest(t, haus, [sentenceTwo?.[8]]);

	// Visitor A meets Bank and anrufen in Scroll 1 only (never Haus, never Scroll 2).
	await encounter(t, "visitor-a", sentenceOne?.[2]);
	await encounter(t, "visitor-a", sentenceOne?.[4]);

	const visitorAScrollTwo = await t.query(api.scrollViews.get, {
		scrollId: scrollTwo.scrollId,
		visitorId: "visitor-a",
	});
	const segmentsA2 = Object.fromEntries(
		(visitorAScrollTwo?.sentences[0]?.segments ?? []).map((segment) => [
			segment.text,
			segment,
		]),
	);

	expect(segmentsA2.Bank).toMatchObject({
		encountered: false,
		familiar: true,
		gender: "Fem",
	});
	expect(segmentsA2.rufe).toMatchObject({
		encountered: false,
		familiar: true,
	});
	expect(segmentsA2.rufe?.gender).toBeUndefined();
	expect(segmentsA2.an).toMatchObject({
		encountered: false,
		familiar: true,
	});
	expect(segmentsA2.an?.gender).toBeUndefined();
	// Never met by Visitor A: neither familiar nor leaking gender.
	expect(segmentsA2.Haus?.encountered).toBe(false);
	expect(segmentsA2.Haus?.familiar).toBeUndefined();
	expect(segmentsA2.Haus?.gender).toBeUndefined();

	// In Scroll 1, locally encountered occurrences stay encountered, not familiar.
	const visitorAScrollOne = await t.query(api.scrollViews.get, {
		scrollId: scrollOne.scrollId,
		visitorId: "visitor-a",
	});
	const segmentsA1 = Object.fromEntries(
		(visitorAScrollOne?.sentences[0]?.segments ?? []).map((segment) => [
			segment.text,
			segment,
		]),
	);
	expect(segmentsA1.Bank).toMatchObject({
		encountered: true,
		gender: "Fem",
	});
	expect(segmentsA1.Bank?.familiar).toBeUndefined();
	expect(segmentsA1.rufe?.encountered).toBe(true);
	expect(segmentsA1.rufe?.familiar).toBeUndefined();
	expect(segmentsA1.an?.encountered).toBe(true);
	expect(segmentsA1.an?.familiar).toBeUndefined();

	// Visitor B has no encounters: strict isolation across every Segment.
	const visitorBScrollTwo = await t.query(api.scrollViews.get, {
		scrollId: scrollTwo.scrollId,
		visitorId: "visitor-b",
	});
	expect(
		visitorBScrollTwo?.sentences[0]?.segments.every(
			({ encountered, familiar, gender }) =>
				!encountered && familiar === undefined && gender === undefined,
		),
	).toBe(true);
});

test("marks a second unclicked occurrence of the same Reading in the same Scroll as familiar", async () => {
	const t = createTestConvex();
	const bank = await insertReading(t, {
		unitKind: "Reading",
		lemma: bankLemma,
		emojiDescription: "🏦",
	});
	const { scrollId, segmentIds } = await submitText(t, [
		["Die", " ", "Bank", "."],
		["Eine", " ", "Bank", "."],
	]);
	await attest(t, bank, [segmentIds[0]?.[2]]);
	await attest(t, bank, [segmentIds[1]?.[2]]);
	await encounter(t, "visitor-a", segmentIds[0]?.[2]);

	const view = await t.query(api.scrollViews.get, {
		scrollId,
		visitorId: "visitor-a",
	});
	const firstBank = view?.sentences[0]?.segments[2];
	const secondBank = view?.sentences[1]?.segments[2];

	expect(firstBank).toMatchObject({ encountered: true, gender: "Fem" });
	expect(firstBank?.familiar).toBeUndefined();
	expect(secondBank).toMatchObject({
		encountered: false,
		familiar: true,
		gender: "Fem",
	});
});

test("Reading Note encounterSummary deduplicates multi-segment occurrences and isolates Visitors", async () => {
	const t = createTestConvex();
	const anrufen = await insertReading(t, {
		unitKind: "Reading",
		lemma: anrufenLemma,
		emojiDescription: "📞",
	});

	const scrollOne = await submitText(t, [
		["Ich", " ", "rufe", " ", "dich", " ", "an", "."],
		["Sie", " ", "rufe", " ", "uns", " ", "an", "."],
	]);
	const scrollTwo = await submitText(t, [
		["Wir", " ", "rufe", " ", "später", " ", "an", "."],
	]);
	const scrollThree = await submitText(t, [
		["Er", " ", "rufe", " ", "sofort", " ", "an", "."],
	]);

	await attest(t, anrufen, [
		scrollOne.segmentIds[0]?.[2],
		scrollOne.segmentIds[0]?.[6],
	]);
	await attest(t, anrufen, [
		scrollOne.segmentIds[1]?.[2],
		scrollOne.segmentIds[1]?.[6],
	]);
	await attest(t, anrufen, [
		scrollTwo.segmentIds[0]?.[2],
		scrollTwo.segmentIds[0]?.[6],
	]);
	await attest(t, anrufen, [
		scrollThree.segmentIds[0]?.[2],
		scrollThree.segmentIds[0]?.[6],
	]);

	// Visitor A meets BOTH segments of occurrence 1 in Scroll 1 (counts once),
	// one segment of occurrence 2 in Scroll 1, and BOTH segments in Scroll 2 (counts once).
	await encounter(t, "visitor-a", scrollOne.segmentIds[0]?.[2]);
	await encounter(t, "visitor-a", scrollOne.segmentIds[0]?.[6]);
	await encounter(t, "visitor-a", scrollOne.segmentIds[1]?.[2]);
	await encounter(t, "visitor-a", scrollTwo.segmentIds[0]?.[2]);
	await encounter(t, "visitor-a", scrollTwo.segmentIds[0]?.[6]);

	// Visitor B meets occurrence in Scroll 3 only.
	await encounter(t, "visitor-b", scrollThree.segmentIds[0]?.[2]);

	const noteA = await t.query(api.readingNotes.get, {
		readingId: anrufen.readingId,
		visitorId: "visitor-a",
	});
	const noteB = await t.query(api.readingNotes.get, {
		readingId: anrufen.readingId,
		visitorId: "visitor-b",
	});
	const noteC = await t.query(api.readingNotes.get, {
		readingId: anrufen.readingId,
		visitorId: "visitor-c",
	});

	expect(noteA?.encounterSummary).toEqual({
		count: 3,
		scrollCount: 2,
		capped: false,
	});
	expect(noteB?.encounterSummary).toEqual({
		count: 1,
		scrollCount: 1,
		capped: false,
	});
	expect(noteC?.encounterSummary).toEqual({
		count: 0,
		scrollCount: 0,
		capped: false,
	});
});

test("Reading Note encounterSummary caps scans at 100 encounters", async () => {
	const t = createTestConvex();
	const bank = await insertReading(t, {
		unitKind: "Reading",
		lemma: bankLemma,
		emojiDescription: "🏦",
	});
	const scrolls = await Promise.all([
		submitText(t, [["Bank", "."]], { submissionKey: "cap-1" }),
		submitText(t, [["Bank", "!"]], { submissionKey: "cap-2" }),
		submitText(t, [["Bank", "?"]], { submissionKey: "cap-3" }),
	]);
	const baseScrolls = scrolls.map((scroll) => ({
		scrollId: scroll.scrollId,
		sentenceId: scroll.sentenceIds[0],
		segmentId: scroll.segmentIds[0]?.[0],
	}));

	await t.run(async (ctx) => {
		for (let i = 0; i < 101; i++) {
			const target = baseScrolls[i % baseScrolls.length];
			if (!target?.sentenceId || !target.segmentId) {
				throw new Error("Expected seeded Scroll coordinates.");
			}
			const attestationId = await ctx.db.insert("attestations", {
				surfaceId: bank.surfaceId,
				readingId: bank.readingId,
				realizationCoverage: "Full",
			});
			await ctx.db.insert("visitorEncounters", {
				requestId: `cap-click-${i}`,
				visitorId: "visitor-a",
				scrollId: target.scrollId,
				sentenceId: target.sentenceId,
				segmentId: target.segmentId,
				attestationId,
				readingId: bank.readingId,
				encounteredAt: i + 1,
			});
		}
	});

	const note = await t.query(api.readingNotes.get, {
		readingId: bank.readingId,
		visitorId: "visitor-a",
	});
	expect(note?.encounterSummary).toEqual({
		count: 100,
		scrollCount: 3,
		capped: true,
	});
});

test("ReaderSentence renders calm visual and accessible cues for familiar nouns and non-nouns", () => {
	const markup = renderToStaticMarkup(
		createElement(ReaderSentence, {
			sentence: {
				sentenceId: SENTENCE_ID,
				language: "de",
				stitchedText: "Bank rufe Haus Lokal",
				segments: [
					{
						index: 0,
						kind: "ResolvableText",
						text: "Bank",
						attestationId: ATTESTATION_BANK,
						encountered: false,
						familiar: true,
						gender: "Fem",
					},
					{
						index: 1,
						kind: "Whitespace",
						text: " ",
						encountered: false,
					},
					{
						index: 2,
						kind: "ResolvableText",
						text: "rufe",
						attestationId: ATTESTATION_RUFE,
						encountered: false,
						familiar: true,
					},
					{
						index: 3,
						kind: "Whitespace",
						text: " ",
						encountered: false,
					},
					{
						index: 4,
						kind: "ResolvableText",
						text: "Haus",
						attestationId: ATTESTATION_HAUS,
						encountered: false,
					},
					{
						index: 5,
						kind: "Whitespace",
						text: " ",
						encountered: false,
					},
					{
						index: 6,
						kind: "ResolvableText",
						text: "Lokal",
						attestationId: ATTESTATION_BANK,
						encountered: true,
						gender: "Fem",
					},
				],
			},
			selectedSegmentKey: null,
			onSegmentClick: () => {},
		}),
	);

	const familiarNoun = buttonMarkup(markup, "Bank");
	expect(familiarNoun).toContain('data-familiar="true"');
	expect(familiarNoun).toContain('data-gender="Fem"');
	expect(familiarNoun).toContain('aria-label="Bank, met before"');
	expect(familiarNoun).toContain(
		"text-[color-mix(in_oklab,var(--gender-feminine)_55%,var(--ink))]",
	);
	expect(familiarNoun).not.toContain("decoration-dotted");
	expect(familiarNoun).not.toContain('data-state="retained"');

	const familiarVerb = buttonMarkup(markup, "rufe");
	expect(familiarVerb).toContain('data-familiar="true"');
	expect(familiarVerb).toContain('aria-label="rufe, met before"');
	expect(familiarVerb).toContain("decoration-dotted");
	expect(familiarVerb).toContain("decoration-line-strong/35");
	expect(familiarVerb).toContain("underline-offset-[0.22em]");
	expect(familiarVerb).not.toContain("data-gender");

	const unfamiliar = buttonMarkup(markup, "Haus");
	expect(unfamiliar).not.toContain("data-familiar");
	expect(unfamiliar).not.toContain("data-gender");
	expect(unfamiliar).not.toContain("color-mix");
	expect(unfamiliar).not.toContain("decoration-dotted");

	const retained = buttonMarkup(markup, "Lokal");
	expect(retained).toContain('data-state="retained"');
	expect(retained).toContain('data-gender="Fem"');
	expect(retained).toContain("[--link:var(--gender-feminine)]");
	expect(retained).not.toContain("data-familiar");
});

test("Source Contexts block renders quiet encounter counts without ever printing scroll", () => {
	const renderWithSummary = (
		encounterSummary: ReadingNote["encounterSummary"],
	) => {
		const note = readingNoteFixture(encounterSummary);
		return renderToStaticMarkup(
			renderNote({
				noteData: note,
				capabilities: {
					presentation: "Sheet",
					knowledgeSettings: DEFAULT_KNOWLEDGE_SETTINGS,
					sourceContexts: {
						items: note.sourceContexts.page,
						hasMore: false,
						isLoading: false,
						error: null,
						loadMore: null,
					},
					personalAnnotation: {
						isSaving: false,
						error: null,
						save: null,
					},
					follow: () => {},
				},
			}),
		);
	};

	const multiText = renderWithSummary({
		count: 4,
		scrollCount: 2,
		capped: false,
	});
	expect(multiText).toContain("Met 4 times across 2 texts");
	expect(multiText).toContain('data-encounter-summary=""');
	expect(multiText.toLowerCase()).not.toContain("scroll");

	const capped = renderWithSummary({
		count: 100,
		scrollCount: 5,
		capped: true,
	});
	expect(capped).toContain("Met 100+ times across 5 texts");

	const singleText = renderWithSummary({
		count: 3,
		scrollCount: 1,
		capped: false,
	});
	expect(singleText).toContain("Met 3 times in this text");

	const once = renderWithSummary({
		count: 1,
		scrollCount: 1,
		capped: false,
	});
	expect(once).not.toContain("data-encounter-summary");
	expect(once).not.toContain("Met 1 ");
});

function buttonMarkup(markup: string, text: string): string {
	return markup.match(new RegExp(`<button[^>]*>${text}</button>`))?.[0] ?? "";
}

function readingNoteFixture(
	encounterSummary: ReadingNote["encounterSummary"],
): ReadingNote {
	return {
		kind: "Reading",
		target: {
			kind: "Reading",
			readingId: "readings_1" as Id<"readings">,
		},
		reading: {
			unitKind: "Reading",
			ownerKind: "Reading",
			ownerKey: "reading:bank",
			readingId: "readings_1" as Id<"readings">,
			emojiDescription: "🏦",
			lemma: {
				unitKind: "Lemma",
				ownerKind: "Lemma",
				ownerKey: "lemma:bank",
				lemmaId: "lemmas_1" as Id<"lemmas">,
				language: "de",
				family: "Lexeme",
				kind: "NOUN",
				canonicalForm: "Bank",
				coreFeatures: { gender: "Fem" },
			},
		},
		knowledgeState: { status: "Full", activity: "Idle" },
		knowledge: {
			translations: {
				en: [[{ kind: "Text", text: "bank" }]],
			},
		},
		personalAnnotation: "",
		knowledgeUpdatedAt: null,
		definitionText: { state: "Absent" },
		relations: [],
		relationsTruncated: false,
		grammaticalAlternatives: [],
		pendingRelations: [],
		structuralReferences: [],
		sourceLinks: [],
		sourceContexts: {
			page: [
				{
					attestationId: ATTESTATION_BANK,
					scrollId: "scrolls_1" as Id<"scrolls">,
					sentencePosition: 0,
					sentenceSnippet: "Die Bank steht da.",
					segments: [
						{ kind: "ResolvableText", text: "Die" },
						{ kind: "Whitespace", text: " " },
						{ kind: "ResolvableText", text: "Bank", gender: "Fem" },
						{ kind: "Punctuation", text: "." },
					],
					memberSegmentIndices: [2],
					memberTexts: ["Bank"],
					origin: { kind: "Scroll" },
					target: {
						kind: "Scroll",
						scrollId: "scrolls_1" as Id<"scrolls">,
						focusAttestationId: ATTESTATION_BANK,
						title: "Die Bank steht da.",
					},
				},
			],
			continueCursor: "",
			isDone: true,
		},
		...(encounterSummary ? { encounterSummary } : {}),
	};
}
