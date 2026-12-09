import { afterEach, beforeEach, expect, jest, test } from "bun:test";

import { api, internal } from "../convex/_generated/api";
import type { ActionCtx } from "../convex/_generated/server";
import {
	findBreakdownText,
	syncBreakdownText,
} from "../convex/model/breakdownTexts";
import { stripScrollAnalysisGraph } from "../convex/model/scrollAnalysisStripping";
import { replaceAccumulatedKnowledge } from "../convex/model/shadows";
import { actionContext, createTestConvex, submitText } from "./support/convex";

beforeEach(() => {
	jest.useFakeTimers();
});

afterEach(() => {
	jest.useRealTimers();
});

async function seedPhrasemeReading(
	t: ReturnType<typeof createTestConvex>,
	input: {
		readonly readingKey: string;
		readonly lemmaKey: string;
		readonly canonicalForm: string;
		readonly family: "Locution" | "Saying" | "Lexeme";
		readonly kind: "VERB" | "NOUN" | "Saying";
		readonly emojiDescription: string;
		readonly coreFeatures?: Record<string, unknown>;
	},
) {
	return t.run(async (ctx) => {
		const lemmaId = await ctx.db.insert("lemmas", {
			lemmaKey: input.lemmaKey,
			language: "de",
			family: input.family,
			kind: input.kind,
			canonicalForm: input.canonicalForm,
			foldedCanonicalForm: input.canonicalForm.toLowerCase(),
			coreFeatures: input.coreFeatures ?? {},
		});
		await ctx.db.insert("dictionaryLemmas", { lemmaId });
		const readingId = await ctx.db.insert("readings", {
			readingKey: input.readingKey,
			lemmaId,
			emojiDescription: input.emojiDescription,
		});
		await ctx.db.insert("readingEntries", {
			readingId,
			record: {
				unitKind: "Reading",
				lemma: {
					unitKind: "Lemma",
					language: "de",
					family: input.family,
					kind: input.kind,
					canonicalForm: input.canonicalForm,
					coreFeatures: input.coreFeatures ?? {},
				},
				emojiDescription: input.emojiDescription,
				knowledge: {},
			},
		});
		return { lemmaId, readingId };
	});
}

const EINE_ROLLE_SPIELEN_KNOWLEDGE = {
	breakdown: {
		constituents: [
			{
				letters: "eine Rolle",
				target: {
					language: "de",
					family: "Lexeme",
					kind: "NOUN",
					canonicalForm: "Rolle",
				},
			},
			{ letters: " " },
			{
				letters: "spielen",
				target: {
					language: "de",
					family: "Lexeme",
					kind: "VERB",
					canonicalForm: "spielen",
				},
			},
		],
	},
};

test("writing a Locution's Constituents materializes a hidden Breakdown Text, keeps it out of the Library, and projects it on the Reading Note", async () => {
	const t = createTestConvex();
	const locution = await seedPhrasemeReading(t, {
		readingKey: "reading:eine-rolle-spielen",
		lemmaKey: "lemma:eine-rolle-spielen",
		canonicalForm: "eine Rolle spielen",
		family: "Locution",
		kind: "VERB",
		emojiDescription: "🎭",
	});
	const word = await seedPhrasemeReading(t, {
		readingKey: "reading:wachstube",
		lemmaKey: "lemma:wachstube",
		canonicalForm: "Wachstube",
		family: "Lexeme",
		kind: "NOUN",
		emojiDescription: "💂",
		coreFeatures: { gender: "Fem" },
	});

	await t.run(async (ctx) => {
		await replaceAccumulatedKnowledge(
			ctx,
			"reading:eine-rolle-spielen",
			EINE_ROLLE_SPIELEN_KNOWLEDGE,
		);
		await replaceAccumulatedKnowledge(ctx, "reading:wachstube", {
			breakdown: {
				constituents: [
					{
						letters: "Wach",
						target: {
							language: "de",
							family: "Lexeme",
							kind: "VERB",
							canonicalForm: "wachen",
						},
					},
					{
						letters: "stube",
						target: {
							language: "de",
							family: "Lexeme",
							kind: "NOUN",
							canonicalForm: "Stube",
						},
					},
				],
			},
		});
	});

	// Hidden Breakdown Texts never appear in the Library.
	expect(await t.query(api.library.list, { visitorId: "visitor-1" })).toEqual(
		[],
	);

	// Single-word Lexemes get no Breakdown Text.
	const wordRow = await t.run((ctx) =>
		findBreakdownText(ctx, "reading:wachstube"),
	);
	expect(wordRow).toBeNull();
	const wordNote = await t.query(api.readingNotes.get, {
		readingId: word.readingId,
		visitorId: "visitor-1",
	});
	expect(wordNote?.breakdownText).toBeUndefined();

	// The Locution Reading Note exposes its Breakdown Text as a clickable Sentence.
	const note = await t.query(api.readingNotes.get, {
		readingId: locution.readingId,
		visitorId: "visitor-1",
	});
	expect(note?.breakdownText?.stitchedText).toBe("eine Rolle spielen");
	expect(
		note?.breakdownText?.segments.map((segment) => ({
			index: segment.index,
			kind: segment.kind,
			text: segment.text,
			unit: segment.unit,
		})),
	).toEqual([
		{
			index: 0,
			kind: "ResolvableText",
			text: "eine",
			unit: {
				segments: [0, 2],
				route: { language: "de", family: "Lexeme", kind: "NOUN" },
			},
		},
		{ index: 1, kind: "Whitespace", text: " ", unit: undefined },
		{
			index: 2,
			kind: "ResolvableText",
			text: "Rolle",
			unit: {
				segments: [0, 2],
				route: { language: "de", family: "Lexeme", kind: "NOUN" },
			},
		},
		{ index: 3, kind: "Whitespace", text: " ", unit: undefined },
		{
			index: 4,
			kind: "ResolvableText",
			text: "spielen",
			unit: {
				segments: [4],
				route: { language: "de", family: "Lexeme", kind: "VERB" },
			},
		},
	]);
});

test("upgrading a Breakdown piece from Shadow to Lemma keeps the live Breakdown Text and its Attestations intact, and resolved words cite the Locution Reading Note", async () => {
	const t = createTestConvex();
	const locution = await seedPhrasemeReading(t, {
		readingKey: "reading:eine-rolle-spielen",
		lemmaKey: "lemma:eine-rolle-spielen",
		canonicalForm: "eine Rolle spielen",
		family: "Locution",
		kind: "VERB",
		emojiDescription: "🎭",
	});
	const rolle = await seedPhrasemeReading(t, {
		readingKey: "reading:rolle",
		lemmaKey: "lemma:rolle",
		canonicalForm: "Rolle",
		family: "Lexeme",
		kind: "NOUN",
		emojiDescription: "🎭",
		coreFeatures: { gender: "Fem" },
	});

	await t.run(async (ctx) => {
		await replaceAccumulatedKnowledge(
			ctx,
			"reading:eine-rolle-spielen",
			EINE_ROLLE_SPIELEN_KNOWLEDGE,
		);
	});

	const beforeRow = await t.run((ctx) =>
		findBreakdownText(ctx, "reading:eine-rolle-spielen"),
	);
	if (!beforeRow) throw new Error("Expected a Breakdown Text row.");

	// Simulate an Attestation committed on `eine Rolle` inside the Breakdown Text.
	const attestationId = await t.run(async (ctx) => {
		const segments = await ctx.db
			.query("segments")
			.withIndex("by_sentence_id_and_index", (q) =>
				q.eq("sentenceId", beforeRow.sentenceId),
			)
			.collect();
		const eine = segments[0];
		const rolleSeg = segments[2];
		if (!eine || !rolleSeg) throw new Error("Expected eine and Rolle.");
		const surfaceId = await ctx.db.insert("surfaces", {
			surfaceKey: "surface:rolle:acc:sing",
			lemmaId: rolle.lemmaId,
			language: "de",
			normalizedSurface: "Rolle",
			spelling: { kind: "Canonical" },
			surfaceFeatures: {},
		});
		const createdAttestation = await ctx.db.insert("attestations", {
			surfaceId,
			readingId: rolle.readingId,
			realizationCoverage: "Full",
		});
		for (const seg of [eine, rolleSeg]) {
			await ctx.db.patch(seg._id, {
				attestationMembership: {
					attestationId: createdAttestation,
					orthography: "Standard",
				},
			});
			await ctx.db.insert("visitorEncounters", {
				requestId: `req:${seg._id}`,
				visitorId: "visitor-1",
				scrollId: beforeRow.scrollId,
				sentenceId: beforeRow.sentenceId,
				segmentId: seg._id,
				attestationId: createdAttestation,
				readingId: rolle.readingId,
				encounteredAt: 1,
			});
		}
		return createdAttestation;
	});

	// Simulate `moveLinksToStoredLemma` replacing the Shadow target with a Lemma target.
	await t.run(async (ctx) => {
		await replaceAccumulatedKnowledge(ctx, "reading:eine-rolle-spielen", {
			breakdown: {
				constituents: [
					{
						letters: "eine Rolle",
						target: {
							unitKind: "Lemma",
							language: "de",
							family: "Lexeme",
							kind: "NOUN",
							canonicalForm: "Rolle",
							coreFeatures: { gender: "Fem" },
						},
					},
					{ letters: " " },
					{
						letters: "spielen",
						target: {
							language: "de",
							family: "Lexeme",
							kind: "VERB",
							canonicalForm: "spielen",
						},
					},
				],
			},
		});
	});

	// Same Breakdown Text Scroll and Sentence survive untouched with no pending strip.
	const afterRow = await t.run((ctx) =>
		findBreakdownText(ctx, "reading:eine-rolle-spielen"),
	);
	expect(afterRow?._id).toBe(beforeRow._id);
	expect(afterRow?.scrollId).toBe(beforeRow.scrollId);
	expect(afterRow?.pendingConstituentsKey).toBeUndefined();

	// Rolle's Reading Note cites the Breakdown origin and links straight to the Locution Reading Note.
	const rolleNote = await t.query(api.readingNotes.get, {
		readingId: rolle.readingId,
		visitorId: "visitor-1",
	});
	expect(rolleNote?.sourceContexts.page).toHaveLength(1);
	expect(rolleNote?.sourceContexts.page[0]).toMatchObject({
		attestationId,
		sentenceSnippet: "eine Rolle spielen",
		memberSegmentIndices: [0, 2],
		origin: {
			kind: "Breakdown",
			readingId: locution.readingId,
			emojiDescription: "🎭",
			canonicalForm: "eine Rolle spielen",
		},
		target: {
			kind: "Reading",
			readingId: locution.readingId,
		},
	});
});

test("pruning an owning Locution Reading strips and deletes its Breakdown Text and orphan Readings inside it", async () => {
	const t = createTestConvex();
	const { scrollId: visitorScrollId, sentenceIds } = await submitText(t, [
		["eine Rolle spielen"],
	]);
	const visitorSentenceId = sentenceIds[0];
	if (!visitorSentenceId) throw new Error("Expected visitor sentence.");

	const locution = await seedPhrasemeReading(t, {
		readingKey: "reading:eine-rolle-spielen",
		lemmaKey: "lemma:eine-rolle-spielen",
		canonicalForm: "eine Rolle spielen",
		family: "Locution",
		kind: "VERB",
		emojiDescription: "🎭",
	});
	const rolle = await seedPhrasemeReading(t, {
		readingKey: "reading:rolle",
		lemmaKey: "lemma:rolle",
		canonicalForm: "Rolle",
		family: "Lexeme",
		kind: "NOUN",
		emojiDescription: "🎭",
		coreFeatures: { gender: "Fem" },
	});

	await t.run(async (ctx) => {
		// Attach the Locution's only Attestation to the visitor Scroll.
		const visitorSeg = await ctx.db
			.query("segments")
			.withIndex("by_sentence_id_and_index", (q) =>
				q.eq("sentenceId", visitorSentenceId),
			)
			.first();
		if (!visitorSeg) throw new Error("Expected visitor segment.");
		const locSurfaceId = await ctx.db.insert("surfaces", {
			surfaceKey: "surface:eine-rolle-spielen",
			lemmaId: locution.lemmaId,
			language: "de",
			normalizedSurface: "eine Rolle spielen",
			spelling: { kind: "Canonical" },
			surfaceFeatures: {},
		});
		const locAttestationId = await ctx.db.insert("attestations", {
			surfaceId: locSurfaceId,
			readingId: locution.readingId,
			realizationCoverage: "Full",
		});
		await ctx.db.patch(visitorSeg._id, {
			attestationMembership: {
				attestationId: locAttestationId,
				orthography: "Standard",
			},
		});

		await replaceAccumulatedKnowledge(
			ctx,
			"reading:eine-rolle-spielen",
			EINE_ROLLE_SPIELEN_KNOWLEDGE,
		);
		const breakdownRow = await findBreakdownText(
			ctx,
			"reading:eine-rolle-spielen",
		);
		if (!breakdownRow) throw new Error("Expected breakdown row.");
		const rolleSeg = await ctx.db
			.query("segments")
			.withIndex("by_sentence_id_and_index", (q) =>
				q.eq("sentenceId", breakdownRow.sentenceId).eq("index", 2),
			)
			.unique();
		if (!rolleSeg) throw new Error("Expected Rolle segment.");
		const rolleSurfaceId = await ctx.db.insert("surfaces", {
			surfaceKey: "surface:rolle",
			lemmaId: rolle.lemmaId,
			language: "de",
			normalizedSurface: "Rolle",
			spelling: { kind: "Canonical" },
			surfaceFeatures: {},
		});
		const rolleAttestationId = await ctx.db.insert("attestations", {
			surfaceId: rolleSurfaceId,
			readingId: rolle.readingId,
			realizationCoverage: "Full",
		});
		await ctx.db.patch(rolleSeg._id, {
			attestationMembership: {
				attestationId: rolleAttestationId,
				orthography: "Standard",
			},
		});
	});

	await stripScrollAnalysisGraph(
		actionContext(t) as ActionCtx,
		visitorScrollId,
	);

	const remaining = await t.run(async (ctx) => ({
		breakdownTexts: await ctx.db.query("breakdownTexts").collect(),
		readings: await ctx.db.query("readings").collect(),
		breakdownScrolls: (await ctx.db.query("scrolls").collect()).filter(
			(s) => s.origin?.kind === "Breakdown",
		),
	}));
	expect(remaining.breakdownTexts).toEqual([]);
	expect(remaining.breakdownScrolls).toEqual([]);
	expect(remaining.readings).toEqual([]);
});

test("backfillAll materializes Breakdown Texts for pre-existing phraseme Readings idempotently", async () => {
	const t = createTestConvex();
	await seedPhrasemeReading(t, {
		readingKey: "reading:eine-rolle-spielen",
		lemmaKey: "lemma:eine-rolle-spielen",
		canonicalForm: "eine Rolle spielen",
		family: "Locution",
		kind: "VERB",
		emojiDescription: "🎭",
	});
	// Insert accumulatedKnowledge directly (simulating pre-existing DB rows).
	await t.run(async (ctx) => {
		await ctx.db.insert("accumulatedKnowledge", {
			ownerReadingKey: "reading:eine-rolle-spielen",
			knowledge: EINE_ROLLE_SPIELEN_KNOWLEDGE,
			status: "Full",
			updatedAt: 1,
		});
	});

	const first = await t.action(internal.breakdownTextActions.backfillAll, {});
	expect(first).toEqual({ scanned: 1, created: 1 });

	const second = await t.action(
		internal.breakdownTextActions.backfillAll,
		{},
	);
	expect(second).toEqual({ scanned: 1, created: 0 });
});

test("changing Constituents triggers strip-and-replace via breakdownTextActions.sync", async () => {
	const t = createTestConvex();
	await seedPhrasemeReading(t, {
		readingKey: "reading:eine-rolle-spielen",
		lemmaKey: "lemma:eine-rolle-spielen",
		canonicalForm: "eine Rolle spielen",
		family: "Locution",
		kind: "VERB",
		emojiDescription: "🎭",
	});

	await t.run((ctx) =>
		syncBreakdownText(
			ctx,
			"reading:eine-rolle-spielen",
			EINE_ROLLE_SPIELEN_KNOWLEDGE,
		),
	);
	const initial = await t.run((ctx) =>
		findBreakdownText(ctx, "reading:eine-rolle-spielen"),
	);
	if (!initial) throw new Error("Expected initial Breakdown Text.");

	const updatedKnowledge = {
		breakdown: {
			constituents: [
				{
					letters: "Rolle",
					target: {
						language: "de",
						family: "Lexeme",
						kind: "NOUN",
						canonicalForm: "Rolle",
					},
				},
				{ letters: " " },
				{
					letters: "spielen",
					target: {
						language: "de",
						family: "Lexeme",
						kind: "VERB",
						canonicalForm: "spielen",
					},
				},
			],
		},
	};
	await t.run((ctx) =>
		replaceAccumulatedKnowledge(
			ctx,
			"reading:eine-rolle-spielen",
			updatedKnowledge,
		),
	);

	await t.action(internal.breakdownTextActions.sync, {
		ownerReadingKey: "reading:eine-rolle-spielen",
	});

	const replaced = await t.run((ctx) =>
		findBreakdownText(ctx, "reading:eine-rolle-spielen"),
	);
	expect(replaced).not.toBeNull();
	expect(replaced?.scrollId).not.toBe(initial.scrollId);
	expect(replaced?.pendingConstituentsKey).toBeUndefined();
	const sentence = await t.run(async (ctx) =>
		replaced ? ctx.db.get(replaced.sentenceId) : null,
	);
	expect(sentence?.stitchedText).toBe("Rolle spielen");
});
