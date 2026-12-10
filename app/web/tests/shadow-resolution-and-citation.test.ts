import { afterEach, beforeEach, describe, expect, jest, test } from "bun:test";
import type * as Dumling from "dumling/types";
import * as Effect from "effect/Effect";
import { api, internal } from "../convex/_generated/api";
import type { ActionCtx } from "../convex/_generated/server";
import { ensureReadingKnowledgeForActor } from "../convex/knowledgeGeneration";
import { generateKnowledge } from "../convex/knowledgeGenerationActions";
import { defaultKnowledgeSettings } from "../convex/knowledgeSettings";
import { findAccumulatedKnowledge } from "../convex/model/knowledgeCoverage";
import { lemmaTableFields } from "../convex/model/occurrenceAttestations";
import { replaceAccumulatedKnowledge } from "../convex/model/shadows";
import {
	runResolveShadowOnDemand,
	type ShadowLookupResolvers,
} from "../convex/shadowPromotionActions";
import type { KnowledgeInput } from "../server/knowledgeProduction";
import {
	lemmaIdentityKey,
	readingIdentityKey,
} from "../server/linguisticIdentity";
import { actionContext, createTestConvex } from "./support/convex";

beforeEach(() => {
	jest.useFakeTimers();
});

afterEach(() => {
	jest.useRealTimers();
});

function deLexemeLemma(
	canonicalForm: string,
	kind: Dumling.Kind<"de", "Lexeme"> = "NOUN",
	coreFeatures: Record<string, unknown> = { gender: "Masc" },
): Dumling.Lemma<"de", "Lexeme"> {
	return {
		unitKind: "Lemma",
		language: "de",
		family: "Lexeme",
		kind,
		canonicalForm,
		coreFeatures,
	} as Dumling.Lemma<"de", "Lexeme">;
}

function deReading(
	lemma: Dumling.Lemma<"de">,
	emojiDescription: string,
): Dumling.Reading<"de"> {
	return {
		unitKind: "Reading",
		lemma,
		emojiDescription,
	} as Dumling.Reading<"de">;
}

async function seedReading(
	t: ReturnType<typeof createTestConvex>,
	lemma: Dumling.Lemma<"de">,
	emoji: string,
	knowledge: Record<string, unknown>,
) {
	const lemmaKey = lemmaIdentityKey(lemma);
	const reading = deReading(lemma, emoji);
	const readingKey = readingIdentityKey(reading);
	return t.run(async (ctx) => {
		let lemmaRow = await ctx.db
			.query("lemmas")
			.withIndex("by_lemma_key", (q) => q.eq("lemmaKey", lemmaKey))
			.unique();
		if (!lemmaRow) {
			const lemmaId = await ctx.db.insert(
				"lemmas",
				lemmaTableFields(lemma, lemmaKey),
			);
			lemmaRow = await ctx.db.get(lemmaId);
		}
		if (!lemmaRow) throw new Error("Failed to insert lemma");
		const existingDict = await ctx.db
			.query("dictionaryLemmas")
			.withIndex("by_lemma_id", (q) => q.eq("lemmaId", lemmaRow._id))
			.unique();
		if (!existingDict) {
			await ctx.db.insert("dictionaryLemmas", { lemmaId: lemmaRow._id });
		}
		const readingId = await ctx.db.insert("readings", {
			readingKey,
			lemmaId: lemmaRow._id,
			emojiDescription: emoji,
		});
		await ctx.db.insert("readingEntries", {
			readingId,
			record: { attestedTranslations: [], notes: "", knowledge },
		});
		await replaceAccumulatedKnowledge(ctx, readingKey, knowledge, {
			status: "Full",
		});
		return { lemmaId: lemmaRow._id, readingId, readingKey, reading };
	});
}

describe("Ticket #1465: Citation-Mode Knowledge Generation & On-Demand Shadow Resolution", () => {
	test("Tier A closed-class morphemes redirect $0 to their Morpheme Hub without calling any model or materializing Lemmas", async () => {
		const t = createTestConvex();
		await t.action(internal.authoredCatalogSync.syncAuthoredCatalog, {});

		const owner = await seedReading(
			t,
			deLexemeLemma("verstehen", "VERB", { hasSepPrefix: "No" }),
			"🧠",
			{
				breakdown: {
					morphemes: [
						{
							letters: "ver",
							target: {
								language: "de",
								family: "Morpheme",
								kind: "Prefix",
								canonicalForm: "ver-",
							},
						},
					],
				},
			},
		);
		expect(owner.readingId).toBeTruthy();

		const verShadowId = await t.run(async (ctx) => {
			const shadows = await ctx.db.query("shadows").collect();
			return shadows.find((s) => s.canonicalForm === "ver-")?._id;
		});
		expect(verShadowId).toBeTruthy();

		let modelCalls = 0;
		const resolvers: ShadowLookupResolvers = {
			dictionaryLookup: async () => {
				modelCalls += 1;
				throw new Error("Should not call dictionaryLookup for Tier A");
			},
			morphemeRoot: async () => {
				modelCalls += 1;
				throw new Error("Should not call morphemeRoot for Tier A");
			},
		};

		const result = await runResolveShadowOnDemand(
			actionContext(t),
			{ visitorId: "visitor-1", shadowId: verShadowId },
			resolvers,
		);
		expect(result).toEqual({
			status: "Redirect",
			target: {
				kind: "Lens",
				lensKind: "hub",
				language: "de",
				canonicalForm: "ver-",
				family: "Morpheme",
				formKind: "Prefix",
				shadowId: verShadowId,
			},
		});
		expect(modelCalls).toBe(0);

		const morphemeLemmas = await t.run(async (ctx) =>
			(await ctx.db.query("lemmas").collect()).filter(
				(l) => l.family === "Morpheme",
			),
		);
		expect(morphemeLemmas).toHaveLength(0);
	});

	test("Closed-class Authored Lexemes materialize $0 via by_shadow_descriptor with zero model calls and zero fake Attestations", async () => {
		const t = createTestConvex();
		await t.action(internal.authoredCatalogSync.syncAuthoredCatalog, {});

		// Find an authored Lexeme with a unique shadowDescriptorKey in the catalog (e.g. de:Lexeme:ADP:mit).
		const uniqueDescriptor = await t.run(async (ctx) => {
			const rows = await ctx.db
				.query("authoredCatalogReadings")
				.collect();
			const counts = new Map<string, number>();
			for (const row of rows) {
				if (row.shadowDescriptorKey) {
					counts.set(
						row.shadowDescriptorKey,
						(counts.get(row.shadowDescriptorKey) ?? 0) + 1,
					);
				}
			}
			const match = rows.find(
				(r) =>
					r.language === "de" &&
					r.shadowDescriptorKey &&
					counts.get(r.shadowDescriptorKey) === 1 &&
					r.shadowDescriptorKey.includes(":Lexeme:ADP:"),
			);
			return match
				? {
						readingKey: match.readingKey,
						lemma: JSON.parse(
							match.lemmaJson,
						) as Dumling.Lemma<"de">,
					}
				: null;
		});
		expect(uniqueDescriptor).toBeTruthy();
		if (!uniqueDescriptor) return;

		// Seed a compound word referencing that authored ADP as an unmet Shadow.
		await seedReading(
			t,
			deLexemeLemma("Mitmensch", "NOUN", { gender: "Masc" }),
			"🤝",
			{
				breakdown: {
					constituents: [
						{
							letters: uniqueDescriptor.lemma.canonicalForm,
							target: {
								language: "de",
								family: uniqueDescriptor.lemma.family,
								kind: uniqueDescriptor.lemma.kind,
								canonicalForm:
									uniqueDescriptor.lemma.canonicalForm,
							},
						},
					],
				},
			},
		);
		const shadowId = await t.run(async (ctx) => {
			const rows = await ctx.db.query("shadows").collect();
			return rows.find(
				(s) =>
					s.canonicalForm === uniqueDescriptor.lemma.canonicalForm &&
					s.kind === uniqueDescriptor.lemma.kind,
			)?._id;
		});
		expect(shadowId).toBeTruthy();

		let modelCalls = 0;
		const resolvers: ShadowLookupResolvers = {
			dictionaryLookup: async () => {
				modelCalls += 1;
				throw new Error(
					"Should not call dictionaryLookup for authored ADP",
				);
			},
			morphemeRoot: async () => {
				modelCalls += 1;
				throw new Error(
					"Should not call morphemeRoot for authored ADP",
				);
			},
		};

		const result = await runResolveShadowOnDemand(
			actionContext(t),
			{ visitorId: "visitor-1", shadowId },
			resolvers,
		);
		expect(result.status).toBe("Resolved");
		expect(modelCalls).toBe(0);

		const [attestations, encounters] = await t.run(async (ctx) => [
			await ctx.db.query("attestations").collect(),
			await ctx.db.query("visitorEncounters").collect(),
		]);
		expect(attestations).toHaveLength(0);
		expect(encounters).toHaveLength(0);
	});

	test("Tier C Lexeme lookup creates zero fake Attestations/Encounters, moves pending links, and runs Citation-mode Knowledge Generation without valency", async () => {
		const t = createTestConvex();
		const enOnlySettings = defaultKnowledgeSettings();
		enOnlySettings.translations = { en: true, ru: false };
		await t.mutation(api.knowledgeSettings.update, {
			visitorId: "visitor-1",
			settings: enOnlySettings,
		});
		const compound = await seedReading(
			t,
			deLexemeLemma("Meteoritenhagel", "NOUN", { gender: "Masc" }),
			"☄️",
			{
				breakdown: {
					constituents: [
						{
							letters: "Meteorit",
							target: {
								language: "de",
								family: "Lexeme",
								kind: "NOUN",
								canonicalForm: "Meteorit",
							},
						},
						{
							letters: "en",
							target: {
								language: "de",
								family: "Morpheme",
								kind: "Interfix",
								canonicalForm: "-en-",
							},
						},
						{
							letters: "hagel",
							target: {
								language: "de",
								family: "Lexeme",
								kind: "NOUN",
								canonicalForm: "Hagel",
							},
						},
					],
				},
			},
		);

		const meteoritShadowId = await t.run(
			async (ctx) =>
				(await ctx.db.query("shadows").collect()).find(
					(s) => s.canonicalForm === "Meteorit",
				)?._id,
		);
		expect(meteoritShadowId).toBeTruthy();

		const capturedLookupInputs: Parameters<
			ShadowLookupResolvers["dictionaryLookup"]
		>[0][] = [];
		const meteoritLemma = deLexemeLemma("Meteorit", "NOUN", {
			gender: "Masc",
		});
		const resolvers: ShadowLookupResolvers = {
			dictionaryLookup: async (input) => {
				capturedLookupInputs.push(input);
				return {
					_tag: "New",
					lemma: meteoritLemma,
					emojiDescription: "🪨",
					senseHint: "space rock",
				};
			},
			morphemeRoot: async () => {
				throw new Error("unexpected");
			},
		};

		const resolved = await runResolveShadowOnDemand(
			actionContext(t),
			{
				visitorId: "visitor-1",
				shadowId: meteoritShadowId,
				contextReadingId: compound.readingId,
			},
			resolvers,
		);
		expect(resolved.status).toBe("Resolved");
		if (resolved.status !== "Resolved") return;

		expect(capturedLookupInputs).toHaveLength(1);
		expect(capturedLookupInputs[0]?.contextHint).toBe(
			"constituent of Meteoritenhagel",
		);

		// Zero fake Scroll Attestations or Visitor Encounters!
		const [attestations, encounters, attempts, updatedCompound] =
			await t.run(async (ctx) => [
				await ctx.db.query("attestations").collect(),
				await ctx.db.query("visitorEncounters").collect(),
				await ctx.db.query("knowledgeGenerationAttempts").collect(),
				await findAccumulatedKnowledge(ctx, compound.readingKey),
			]);
		expect(attestations).toHaveLength(0);
		expect(encounters).toHaveLength(0);
		expect(attempts).toHaveLength(1);
		expect(attempts[0]?.attestationId).toBeUndefined();
		expect(attempts[0]?.contextHint).toBe("constituent of Meteoritenhagel");

		// Pending link in Meteoritenhagel moved to the stored Meteorit Lemma!
		const updatedBreakdown = (
			updatedCompound?.knowledge as {
				breakdown?: {
					constituents?: Array<{
						target?: { unitKind?: string; canonicalForm?: string };
					}>;
				};
			}
		)?.breakdown;
		expect(updatedBreakdown?.constituents?.[0]?.target?.unitKind).toBe(
			"Lemma",
		);
		expect(updatedBreakdown?.constituents?.[0]?.target?.canonicalForm).toBe(
			"Meteorit",
		);

		// Run Citation-mode Knowledge Generation on the scheduled attempt.
		const observedKnowledgeInputs: KnowledgeInput[] = [];
		const attemptKey = attempts[0]?.attemptKey;
		expect(attemptKey).toBeTruthy();
		if (!attemptKey) return;

		await generateKnowledge(
			actionContext(t) as ActionCtx,
			{ attemptKey },
			(input, options) =>
				Effect.gen(function* () {
					observedKnowledgeInputs.push(input);
					const changes = [
						{
							kind: "Contribute" as const,
							aspect: "definition" as const,
							value: "Ein aus dem Weltraum stammender Gesteinskörper.",
						},
						{
							kind: "Contribute" as const,
							aspect: "transcription" as const,
							value: "meteoˈʁiːt",
						},
						{
							kind: "Contribute" as const,
							aspect: "translations" as const,
							language: "en" as const,
							value: [
								[{ kind: "Text" as const, text: "meteorite" }],
							],
						},
					];
					yield* options.onContribution(changes);
					return { changes, pendingRelations: [], failures: [] };
				}),
		);

		expect(observedKnowledgeInputs).toHaveLength(1);
		expect(observedKnowledgeInputs[0]?.encounter).toBeUndefined();
		expect(observedKnowledgeInputs[0]?.attestation).toBeUndefined();
		expect(observedKnowledgeInputs[0]?.contextHint).toBe(
			"constituent of Meteoritenhagel",
		);
		expect("valency" in (observedKnowledgeInputs[0]?.request ?? {})).toBe(
			false,
		);
		expect(observedKnowledgeInputs[0]?.breakdown).toBe(true);

		// Verify Knowledge committed as Full and ensureReadingKnowledgeForActor supports ru top-up in Citation mode!
		const meteoritAccum = await t.run(async (ctx) => {
			const reading = await ctx.db.get(resolved.readingId);
			return reading
				? findAccumulatedKnowledge(ctx, reading.readingKey)
				: null;
		});
		expect(meteoritAccum?.status).toBe("Full");

		const ruSettings = defaultKnowledgeSettings();
		ruSettings.translations = { en: true, ru: true };
		await t.mutation(api.knowledgeSettings.update, {
			visitorId: "visitor-ru",
			settings: ruSettings,
		});
		const scheduledTopUp = await t.run((ctx) =>
			ensureReadingKnowledgeForActor(ctx, {
				actorId: "visitor-ru",
				readingId: resolved.readingId,
			}),
		);
		expect(scheduledTopUp).toBe(true);
		const ruAttempt = await t.run(async (ctx) =>
			(await ctx.db.query("knowledgeGenerationAttempts").collect()).find(
				(a) => a.visitorId === "visitor-ru",
			),
		);
		expect(ruAttempt).toBeTruthy();
		expect(ruAttempt?.attestationId).toBeUndefined();
		expect(ruAttempt?.translationLanguages).toContain("ru");

		// Second on-demand resolution on Meteorit short-circuits $0 without calling Luna.
		const secondCall = await runResolveShadowOnDemand(
			actionContext(t),
			{ visitorId: "visitor-2", shadowId: meteoritShadowId },
			resolvers,
		);
		expect(secondCall).toEqual({
			status: "Redirect",
			target: {
				kind: "Reading",
				readingId: resolved.readingId,
				lemmaId: resolved.lemmaId,
			},
		});
		expect(capturedLookupInputs).toHaveLength(1);
	});
});
