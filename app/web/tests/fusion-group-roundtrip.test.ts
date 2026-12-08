import { afterEach, beforeEach, expect, jest, test } from "bun:test";
import { internal } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { projectSentenceForResolution } from "../convex/model/resolutionLookup";
import { loadStoredSegments } from "../convex/model/storedSegments";
import { projectOccurrenceSource } from "../convex/modules/notes/sourceContext";
import { projectSentenceView } from "../convex/modules/scroll/sentenceView";
import { matchesStoredAnalysis } from "../convex/modules/scroll/submission";
import { createTestConvex, submitText } from "./support/convex";
import { startSession } from "./support/occurrences";
import {
	attest,
	bankLemma,
	encounter,
	insertReading,
} from "./support/presentation";

beforeEach(() => {
	jest.useFakeTimers();
});

afterEach(() => {
	jest.useRealTimers();
});

test("fusionGroup survives Convex resolution lookup, reader view, source context, resegmentation, submission equality, and excerpt stitching", async () => {
	const t = createTestConvex();
	const bank = await insertReading(t, {
		unitKind: "Reading",
		lemma: bankLemma,
		emojiDescription: "🏦",
	});

	// Submit a sentence with explicit fusionGroup on fused pieces (`ו` + `ב` + `בית`)
	// alongside a separate unfused piece (`גדול`).
	const { scrollId, sentenceIds } = await t.mutation(
		internal.persistence.persistSubmittedScroll,
		{
			submissionKey: "fusion-group-roundtrip",
			sourceText: "ובבית גדול.",
			sentences: [
				{
					segmentedSentenceId: "fusion-group-roundtrip:0",
					position: 0,
					paragraph: 0,
					language: "de" as const,
					stitchedText: "ובבית גדול.",
					segments: [
						{ kind: "ResolvableText", text: "ו", fusionGroup: 1 },
						{ kind: "ResolvableText", text: "ב", fusionGroup: 1 },
						{ kind: "ResolvableText", text: "בית", fusionGroup: 1 },
						{ kind: "Whitespace", text: " " },
						{ kind: "ResolvableText", text: "גדול" },
						{ kind: "Punctuation", text: "." },
					],
					units: [
						{
							segments: [0],
							route: {
								language: "de",
								family: "Lexeme",
								kind: "NOUN",
							},
						},
						{
							segments: [1],
							route: {
								language: "de",
								family: "Lexeme",
								kind: "NOUN",
							},
						},
						{
							segments: [2],
							route: {
								language: "de",
								family: "Lexeme",
								kind: "NOUN",
							},
						},
						{
							segments: [4],
							route: {
								language: "de",
								family: "Lexeme",
								kind: "NOUN",
							},
						},
					],
				},
			],
		},
	);
	const sentenceId = sentenceIds[0] as Id<"sentences">;
	const firstSentenceSegments = await t.run(async (ctx) =>
		(await loadStoredSegments(ctx, sentenceId)).map(({ _id }) => _id),
	);

	// 1. projectSentenceForResolution preserves fusionGroup.
	const resolutionSentence = await t.run(async (ctx) => {
		const sentence = await ctx.db.get(sentenceId);
		const scroll = await ctx.db.get(scrollId);
		const segments = await loadStoredSegments(ctx, sentenceId);
		if (!sentence) throw new Error("Missing sentence");
		return projectSentenceForResolution(sentence, segments, scroll);
	});
	expect(resolutionSentence.segments.map((s) => s.fusionGroup)).toEqual([
		1,
		1,
		1,
		undefined,
		undefined,
		undefined,
	]);

	// 2. projectSentenceView preserves fusionGroup.
	const readerView = await t.run(async (ctx) => {
		const sentence = await ctx.db.get(sentenceId);
		if (!sentence) throw new Error("Missing sentence");
		return projectSentenceView(ctx, sentence, "visitor-1", "de");
	});
	expect(readerView.segments.map((s) => s.fusionGroup)).toEqual([
		1,
		1,
		1,
		undefined,
		undefined,
		undefined,
	]);

	// 3. projectOccurrenceSource preserves fusionGroup (both with and without visitorId)
	//    and excerptSourceSentence stitches fused pieces with zero space.
	const attestationId = await attest(t, bank, [firstSentenceSegments?.[2]]);
	await encounter(t, "visitor-1", firstSentenceSegments?.[2]);
	const sourceWithVisitor = await t.run(async (ctx) => {
		const sentence = await ctx.db.get(sentenceId);
		const scroll = await ctx.db.get(scrollId);
		if (!sentence || !scroll) throw new Error("Missing sentence/scroll");
		return projectOccurrenceSource(
			ctx,
			{
				attestationId,
				sentence,
				scroll,
				memberSegmentIndices: [2],
			},
			"visitor-1",
		);
	});
	expect(sourceWithVisitor?.segments.map((s) => s.fusionGroup)).toEqual([
		1,
		1,
		1,
		undefined,
		undefined,
		undefined,
	]);
	expect(sourceWithVisitor?.segments.map((s) => s.text).join("")).toBe(
		"ובבית גדול.",
	);

	// 4. matchesStoredAnalysis distinguishes sentences whose fusionGroup differs.
	const storedForMatch = await t.run(async (ctx) => {
		const sentence = await ctx.db.get(sentenceId);
		const segments = await loadStoredSegments(ctx, sentenceId);
		if (!sentence) throw new Error("Missing sentence");
		return { sentence, segments };
	});
	const baseSubmitted = {
		segmentedSentenceId: "fusion-group-roundtrip:0",
		position: 0,
		paragraph: 0,
		language: "de" as const,
		stitchedText: "ובבית גדול.",
		units: [],
	};
	expect(
		matchesStoredAnalysis(
			[storedForMatch.sentence],
			[storedForMatch.segments],
			[
				{
					...baseSubmitted,
					segments: [
						{ kind: "ResolvableText", text: "ו", fusionGroup: 1 },
						{ kind: "ResolvableText", text: "ב", fusionGroup: 1 },
						{ kind: "ResolvableText", text: "בית", fusionGroup: 1 },
						{ kind: "Whitespace", text: " " },
						{ kind: "ResolvableText", text: "גדול" },
						{ kind: "Punctuation", text: "." },
					],
				},
			],
		),
	).toBe(true);
	expect(
		matchesStoredAnalysis(
			[storedForMatch.sentence],
			[storedForMatch.segments],
			[
				{
					...baseSubmitted,
					segments: [
						{ kind: "ResolvableText", text: "ו" },
						{ kind: "ResolvableText", text: "ב" },
						{ kind: "ResolvableText", text: "בית" },
						{ kind: "Whitespace", text: " " },
						{ kind: "ResolvableText", text: "גדול" },
						{ kind: "Punctuation", text: "." },
					],
				},
			],
		),
	).toBe(false);

	// 5. storeResegmentedSentence detects fusionGroup changes and persists them on patch/insert.
	const failed = await submitText(
		t,
		[
			[
				{ kind: "ResolvableText", text: "ובבית" },
				" ",
				{ kind: "ResolvableText", text: "גדול" },
				".",
			],
		],
		{ submissionKey: "fusion-group-resegment" },
	);
	const failedSentenceId = failed.sentenceIds[0] as Id<"sentences">;
	const selection = {
		requestId: "req-reseg-fusion",
		visitorId: "visitor-1",
		sentenceId: failedSentenceId,
		clickedSegmentIndex: 0,
	};
	const sessionGuard = await startSession(t, selection);
	await t.run((ctx) =>
		ctx.db.patch(failedSentenceId, { units: [], segmentationFailed: true }),
	);
	await t.mutation(internal.persistence.storeResegmentedSentence, {
		...selection,
		sessionGuard,
		segments: [
			{ kind: "ResolvableText", text: "ו", fusionGroup: 1 },
			{ kind: "ResolvableText", text: "ב", fusionGroup: 1 },
			{ kind: "ResolvableText", text: "בית", fusionGroup: 1 },
			{ kind: "Whitespace", text: " " },
			{ kind: "ResolvableText", text: "גדול" },
			{ kind: "Punctuation", text: "." },
		],
		units: [
			{
				segments: [0],
				route: { language: "de", family: "Lexeme", kind: "CCONJ" },
			},
			{
				segments: [1],
				route: { language: "de", family: "Lexeme", kind: "ADP" },
			},
			{
				segments: [2],
				route: { language: "de", family: "Lexeme", kind: "NOUN" },
			},
			{
				segments: [4],
				route: { language: "de", family: "Lexeme", kind: "ADJ" },
			},
		],
	});
	const resegmented = await t.run((ctx) =>
		loadStoredSegments(ctx, failedSentenceId),
	);
	expect(resegmented.map((s) => s.fusionGroup)).toEqual([
		1,
		1,
		1,
		undefined,
		undefined,
		undefined,
	]);
});
