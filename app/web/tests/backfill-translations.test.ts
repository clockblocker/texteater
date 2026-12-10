import { expect, test } from "bun:test";
import { internal } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import {
	foldedCanonicalForm,
	lemmaIdentityKey,
	readingIdentityKey,
} from "../server/linguisticIdentity";
import {
	createTestConvex,
	submitText,
	type TestConvexDb,
} from "./support/convex";

const SAUFEN = {
	unitKind: "Reading",
	lemma: {
		unitKind: "Lemma",
		language: "de",
		family: "Lexeme",
		kind: "VERB",
		canonicalForm: "saufen",
		coreFeatures: { hasSepPrefix: null },
	},
	emojiDescription: "🍻",
} as const;

async function seedSaufen(t: TestConvexDb) {
	const readingKey = readingIdentityKey(SAUFEN);
	const { readingId, surfaceId } = await t.run(async (ctx) => {
		const lemmaId = await ctx.db.insert("lemmas", {
			lemmaKey: lemmaIdentityKey(SAUFEN.lemma),
			language: "de",
			family: SAUFEN.lemma.family,
			kind: SAUFEN.lemma.kind,
			canonicalForm: SAUFEN.lemma.canonicalForm,
			foldedCanonicalForm: foldedCanonicalForm(SAUFEN.lemma),
			coreFeatures: SAUFEN.lemma.coreFeatures,
		});
		const readingId = await ctx.db.insert("readings", {
			readingKey,
			lemmaId,
			emojiDescription: SAUFEN.emojiDescription,
		});
		const surfaceId = await ctx.db.insert("surfaces", {
			surfaceKey: `surface:${readingKey}`,
			lemmaId,
			language: "de",
			normalizedSurface: "saufen",
			inflectionalFeatures: null,
			spelling: { kind: "Canonical" },
			surfaceFeatures: null,
		});
		await ctx.db.insert("dictionaryLemmas", { lemmaId });
		const knowledge = {
			definition: "viel Alkohol trinken",
			translations: {
				en: [[{ kind: "Text", text: "drink" }]],
				ru: [[{ kind: "Text", text: "пить" }]],
			},
		};
		await ctx.db.insert("readingEntries", {
			readingId,
			record: {
				attestedTranslations: [],
				attestations: [],
				notes: "",
				knowledge,
			},
		});
		await ctx.db.insert("accumulatedKnowledge", {
			ownerReadingKey: readingKey,
			knowledge,
			coveredTranslationLanguages: ["en", "ru"],
			status: "Full",
			updatedAt: 1,
		});
		return { readingId, surfaceId };
	});

	const { segmentIds } = await submitText(
		t,
		[[{ kind: "ResolvableText", text: "saufen" }]],
		{ submissionKey: "saufen-backfill-test" },
	);
	const segmentId = segmentIds[0]?.[0];
	if (!segmentId) throw new Error("Expected a segment.");
	await t.run(async (ctx) => {
		const attestationId = await ctx.db.insert("attestations", {
			surfaceId,
			readingId,
			realizationCoverage: "Full",
			expletiveEvidence: null,
			valencyEvidence: [],
		});
		await ctx.db.patch(segmentId, {
			attestationMembership: {
				attestationId,
				orthography: "Standard",
			},
		});
	});

	return { readingId, readingKey };
}

test("listCandidates returns Readings with stored translations and applyCorrection replaces bland Slot #1 via Correct", async () => {
	const t = createTestConvex();
	const { readingId } = await seedSaufen(t);

	const listed = await t.query(internal.backfillTranslations.listCandidates, {
		cursor: null,
		limit: 10,
	});
	expect(listed.isDone).toBe(true);
	expect(listed.candidates).toHaveLength(1);
	expect(listed.candidates[0]).toMatchObject({
		readingId,
		languages: ["en", "ru"],
		definition: "viel Alkohol trinken",
	});

	const outcome = await t.mutation(
		internal.backfillTranslations.applyCorrection,
		{
			readingId,
			reading: SAUFEN,
			changes: [
				{
					kind: "Contribute",
					aspect: "register",
					value: "Colloquial",
				},
				{
					kind: "Correct",
					aspect: "translations",
					language: "en",
					value: [
						[{ kind: "Text", text: "booze" }],
						[{ kind: "Text", text: "drink heavily" }],
					],
				},
				{
					kind: "Correct",
					aspect: "translations",
					language: "ru",
					value: [
						[{ kind: "Text", text: "бухать" }],
						[{ kind: "Text", text: "квасить" }],
					],
				},
			],
		},
	);
	expect(outcome).toEqual({ status: "Committed" });

	const [entry, accumulated] = await t.run(async (ctx) => {
		const e = await ctx.db
			.query("readingEntries")
			.withIndex("by_reading_id", (q) => q.eq("readingId", readingId))
			.unique();
		const a = await ctx.db.query("accumulatedKnowledge").unique();
		return [e, a] as const;
	});

	const expected = {
		definition: "viel Alkohol trinken",
		register: "Colloquial",
		translations: {
			en: [
				[{ kind: "Text", text: "booze" }],
				[{ kind: "Text", text: "drink heavily" }],
			],
			ru: [
				[{ kind: "Text", text: "бухать" }],
				[{ kind: "Text", text: "квасить" }],
			],
		},
	};
	const entryKnowledge = (
		entry?.record as { knowledge?: unknown } | undefined
	)?.knowledge;
	expect(entryKnowledge).toEqual(expected);
	expect(accumulated?.knowledge).toEqual(expected);
});

test("applyCorrection rejects disallowed change kinds or aspects", async () => {
	const t = createTestConvex();
	const { readingId } = await seedSaufen(t);

	await expect(
		t.mutation(internal.backfillTranslations.applyCorrection, {
			readingId: readingId as Id<"readings">,
			reading: SAUFEN,
			changes: [
				{
					kind: "Contribute",
					aspect: "definition",
					value: "nope",
				},
			],
		}),
	).rejects.toThrow("Translation backfill accepts");
});
