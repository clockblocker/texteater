import { describe, expect, test } from "bun:test";
import {
	createPendingSemanticRelationRecord,
	unitShadowOf,
} from "dumdict/pending";
import type * as Dumling from "dumling/types";
import { renderToStaticMarkup } from "react-dom/server";
import { api, internal } from "../convex/_generated/api";
import { pendingLocatorKey } from "../convex/model/dumdictTransaction";
import {
	attachPendingShadowReference,
	replaceAccumulatedKnowledge,
} from "../convex/model/shadows";
import { runShadowPromotion } from "../convex/shadowPromotionActions";
import { generationRequestFor } from "../server/generatedKnowledgeRequest";
import {
	foldedCanonicalForm,
	readingIdentityKey,
} from "../server/linguisticIdentity";
import { parseGermanReading } from "../server/operationalParsing";
import { renderNote } from "../src/notes";
import { actionContext, createTestConvex } from "./support/convex";
import {
	insertDictionaryLemma,
	insertReading,
} from "./support/dumdict-relations";

const BANK_FEM_LEMMA: Dumling.Lemma<"de"> = {
	unitKind: "Lemma",
	language: "de",
	family: "Lexeme",
	kind: "NOUN",
	canonicalForm: "Bank",
	coreFeatures: { gender: "Fem" },
};

const BANK_MASC_LEMMA: Dumling.Lemma<"de"> = {
	unitKind: "Lemma",
	language: "de",
	family: "Lexeme",
	kind: "NOUN",
	canonicalForm: "Bank",
	coreFeatures: { gender: "Masc" },
};

const SPARKASSE_LEMMA: Dumling.Lemma<"de"> = {
	unitKind: "Lemma",
	language: "de",
	family: "Lexeme",
	kind: "NOUN",
	canonicalForm: "Sparkasse",
	coreFeatures: { gender: "Fem" },
};

const SITZGELEGENHEIT_LEMMA: Dumling.Lemma<"de"> = {
	unitKind: "Lemma",
	language: "de",
	family: "Lexeme",
	kind: "NOUN",
	canonicalForm: "Sitzgelegenheit",
	coreFeatures: { gender: "Fem" },
};

describe("ADR 0059 3-Step Bounded Shadow Promotion Funnel & Settings Wiring (#1443)", () => {
	test("Step 1 ($0 authored match), Step 2 ($0 coreFeaturesFilter reject), and Step 3 (batched verifier) work end-to-end", async () => {
		const t = createTestConvex();
		await t.action(internal.authoredCatalogSync.syncAuthoredCatalog, {});

		// Step 1 ($0): materialize `wieso` before `warum`, then `warum`, and verify Step 1 auto-promotes with 0 verifier calls
		const whLens = await t.query(api.lenses.getFacetedLens, {
			language: "de",
			lensId: "wh-adverbs",
			showUnmetGaps: true,
			visitorId: "visitor-1",
		});
		const wiesoKey = whLens.rows.find(
			(r) => r.canonicalForm === "wieso",
		)?.readingKey;
		const warumKey = whLens.rows.find(
			(r) => r.canonicalForm === "warum",
		)?.readingKey;
		if (!wiesoKey || !warumKey) {
			throw new Error("Expected authored wieso & warum rows");
		}
		await t.mutation(api.lenses.materializeAuthoredLensReading, {
			readingKey: wiesoKey,
			visitorId: "visitor-1",
		});
		const warumId = await t.mutation(
			api.lenses.materializeAuthoredLensReading,
			{ readingKey: warumKey, visitorId: "visitor-1" },
		);
		if (!warumId) throw new Error("Expected warum Reading ID");

		let verifierCalls = 0;
		const step1Result = await runShadowPromotion(
			actionContext(t),
			{ readingId: warumId, visitorId: "visitor-1" },
			async () => {
				verifierCalls += 1;
				return [];
			},
		);
		expect(step1Result.promotedCount).toBeGreaterThanOrEqual(1);
		expect(verifierCalls).toBe(0);

		// Step 2 ($0 filter reject) + Step 3 (batched verifier for open Tier-2 Shadows, NEVER auto-closed on readingCount === 1)
		const bankFemLemmaId = await insertDictionaryLemma(t, BANK_FEM_LEMMA);
		const sparkasseLemmaId = await insertDictionaryLemma(
			t,
			SPARKASSE_LEMMA,
		);
		const sitzLemmaId = await insertDictionaryLemma(
			t,
			SITZGELEGENHEIT_LEMMA,
		);
		const bankFemReading = parseGermanReading({
			unitKind: "Reading",
			lemma: BANK_FEM_LEMMA,
			emojiDescription: "🏦",
		});
		const sparkasseReading = parseGermanReading({
			unitKind: "Reading",
			lemma: SPARKASSE_LEMMA,
			emojiDescription: "💰",
		});
		const sitzReading = parseGermanReading({
			unitKind: "Reading",
			lemma: SITZGELEGENHEIT_LEMMA,
			emojiDescription: "🪑",
		});
		const bankFemId = await insertReading(
			t,
			bankFemLemmaId,
			bankFemReading,
		);
		const sparkasseId = await insertReading(
			t,
			sparkasseLemmaId,
			sparkasseReading,
		);
		await insertReading(t, sitzLemmaId, sitzReading);

		await t.run(async (ctx) => {
			await replaceAccumulatedKnowledge(
				ctx,
				readingIdentityKey(bankFemReading),
				{
					translations: {
						en: [[{ kind: "Text", text: "financial institution" }]],
					},
				},
				{ status: "Full" },
			);
			// Sparkasse -> Bank (Fem) — survives Step 2, goes to Step 3 verifier -> Promote
			const femRecord = createPendingSemanticRelationRecord(
				sparkasseReading,
				{
					relation: "hypernym",
					target: unitShadowOf(BANK_FEM_LEMMA),
					coreFeaturesFilter: { gender: "Fem" },
					displayFormHint: "Bank",
					senseGlossHint: "financial institution",
				},
			);
			const femShadowId = await attachPendingShadowReference(
				ctx,
				femRecord,
			);
			await ctx.db.insert("pendingSemanticRelations", {
				locatorKey: pendingLocatorKey(femRecord),
				sourceReadingKey: femRecord.locator.sourceReadingKey,
				targetFoldedCanonicalForm: foldedCanonicalForm(
					femRecord.pending.target,
				),
				shadowId: femShadowId,
				record: femRecord,
			});

			// Sitzgelegenheit -> Bank (Masc filter) — auto-rejected at Step 2 ($0)!
			const mascRecord = createPendingSemanticRelationRecord(
				sitzReading,
				{
					relation: "nearSynonym",
					target: unitShadowOf(BANK_MASC_LEMMA),
					coreFeaturesFilter: { gender: "Masc" },
					displayFormHint: "Bank",
					senseGlossHint: "bench",
				},
			);
			const mascShadowId = await attachPendingShadowReference(
				ctx,
				mascRecord,
			);
			await ctx.db.insert("pendingSemanticRelations", {
				locatorKey: pendingLocatorKey(mascRecord),
				sourceReadingKey: mascRecord.locator.sourceReadingKey,
				targetFoldedCanonicalForm: foldedCanonicalForm(
					mascRecord.pending.target,
				),
				shadowId: mascShadowId,
				record: mascRecord,
			});
		});

		const verifiedIds: string[] = [];
		const step23Result = await runShadowPromotion(
			actionContext(t),
			{ readingId: bankFemId, visitorId: "visitor-1" },
			async (input) => {
				for (const pair of input.pairs) verifiedIds.push(pair.id);
				return input.pairs.map((pair) => ({
					id: pair.id,
					readingKey: pair.candidate.readingKey,
					decision: "Promote" as const,
					confidence: 0.95,
				}));
			},
		);

		// Only the Fem candidate reached Step 3; the Masc candidate was $0 auto-rejected at Step 2!
		expect(verifiedIds).toHaveLength(1);
		expect(step23Result.promotedCount).toBe(1);
		expect(step23Result.rejectedCount).toBe(1);

		// Re-running promotion is a $0 no-op (promoted is resolved, rejected is persisted in rejectedReadingKeys)
		let repeatCalls = 0;
		const repeat = await runShadowPromotion(
			actionContext(t),
			{ readingId: bankFemId, visitorId: "visitor-1" },
			async () => {
				repeatCalls += 1;
				return [];
			},
		);
		expect(repeatCalls).toBe(0);
		expect(repeat.promotedCount).toBe(0);
		expect(repeat.rejectedCount).toBe(0);

		// Direct edge exists from Sparkasse -> Bank 🏦
		const edges = await t.run((ctx) =>
			ctx.db
				.query("semanticRelationEdges")
				.withIndex("by_source_reading_id_and_relation", (q) =>
					q
						.eq("sourceReadingId", sparkasseId)
						.eq("relation", "hypernym"),
				)
				.collect(),
		);
		expect(edges.some((edge) => edge.targetReadingId === bankFemId)).toBe(
			true,
		);
	});

	test("generationRequestFor honors Visitor semanticRelations settings", () => {
		const reading = parseGermanReading({
			unitKind: "Reading",
			lemma: BANK_FEM_LEMMA,
			emojiDescription: "🏦",
		});
		const allEnabled = generationRequestFor(reading, [
			"synonym",
			"antonym",
			"hypernym",
		]);
		expect(allEnabled).toMatchObject({
			semanticRelations: { synonym: null, antonym: null, hypernym: null },
		});

		const filtered = generationRequestFor(
			reading,
			["synonym", "antonym", "hypernym"],
			{
				semanticRelations: {
					synonym: true,
					antonym: false,
					hypernym: true,
				},
			},
		);
		expect(filtered).toMatchObject({
			semanticRelations: { synonym: null, hypernym: null },
		});
		expect(
			"semanticRelations" in filtered &&
				filtered.semanticRelations &&
				"antonym" in filtered.semanticRelations,
		).toBe(false);
	});

	test("Shadow Note renders learner-facing unmet-word card with senseGlossHint and human relation labels", async () => {
		const t = createTestConvex();
		const sparkasseLemmaId = await insertDictionaryLemma(
			t,
			SPARKASSE_LEMMA,
		);
		const sparkasseReading = parseGermanReading({
			unitKind: "Reading",
			lemma: SPARKASSE_LEMMA,
			emojiDescription: "💰",
		});
		await insertReading(t, sparkasseLemmaId, sparkasseReading);

		const shadowId = await t.run(async (ctx) => {
			await replaceAccumulatedKnowledge(
				ctx,
				readingIdentityKey(sparkasseReading),
				{
					translations: {
						en: [[{ kind: "Text", text: "savings bank" }]],
					},
				},
				{ status: "Full" },
			);
			const record = createPendingSemanticRelationRecord(
				sparkasseReading,
				{
					relation: "nearSynonym",
					target: unitShadowOf(BANK_FEM_LEMMA),
					displayFormHint: "Bank",
					senseGlossHint: "financial institution",
				},
			);
			const id = await attachPendingShadowReference(ctx, record);
			await ctx.db.insert("pendingSemanticRelations", {
				locatorKey: pendingLocatorKey(record),
				sourceReadingKey: record.locator.sourceReadingKey,
				targetFoldedCanonicalForm: foldedCanonicalForm(
					record.pending.target,
				),
				shadowId: id,
				record,
			});
			return id;
		});

		const note = await t.query(api.shadowNotes.get, { shadowId });
		expect(note?.kind).toBe("Shadow");
		if (note?.kind !== "Shadow") return;
		expect(note.senseGlossHint).toBe("financial institution");

		const markup = renderToStaticMarkup(
			renderNote({
				noteData: note,
				capabilities: {
					references: {
						items: note.references.page,
						hasMore: false,
						isLoading: false,
						error: null,
						loadMore: null,
					},
					cleanup: {
						activeLocator: null,
						outcome: null,
						actionError: null,
						resolve: async () => {},
					},
					follow: () => {},
				},
			}),
		);
		expect(markup).toContain("Not yet met in your reading");
		expect(markup).toContain("financial institution");
		expect(markup).toContain("Near synonym");
		expect(markup).toContain("savings bank");
		expect(markup).toContain("Maintenance");
	});
});
