import { afterEach, beforeEach, describe, expect, jest, test } from "bun:test";
import type * as Dumling from "dumling/types";
import type * as Dumrel from "dumrel/types";
import * as Effect from "effect/Effect";
import { internal } from "../convex/_generated/api";
import type { ActionCtx } from "../convex/_generated/server";
import { generateKnowledge } from "../convex/knowledgeGenerationActions";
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
import { actionContext, createTestConvex, submitText } from "./support/convex";
import { schedule } from "./support/knowledge-generation";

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

describe("Ticket #1465: Citation valency top-up, homograph splits, Drifted guard & Tier B Roots", () => {
	test("Citation-mode valent verb sets pendingOccurrenceValency and tops up valency on its first real Scroll Attestation", async () => {
		const t = createTestConvex();
		// Seed a parent word referencing `singen` (VERB) as a shadow.
		await seedReading(
			t,
			deLexemeLemma("Gesang", "NOUN", { gender: "Masc" }),
			"🎵",
			{
				source: {
					target: {
						language: "de",
						family: "Lexeme",
						kind: "VERB",
						canonicalForm: "singen",
					},
					meaning: "Transparent",
				},
			},
		);
		const singenShadowId = await t.run(
			async (ctx) =>
				(await ctx.db.query("shadows").collect()).find(
					(s) => s.canonicalForm === "singen",
				)?._id,
		);
		expect(singenShadowId).toBeTruthy();

		const singenLemma = deLexemeLemma("singen", "VERB", {
			hasSepPrefix: "No",
		});
		const resolved = await runResolveShadowOnDemand(
			actionContext(t),
			{ visitorId: "visitor-1", shadowId: singenShadowId },
			{
				dictionaryLookup: async () => ({
					_tag: "New",
					lemma: singenLemma,
					emojiDescription: "🎤",
					senseHint: "to sing",
				}),
				morphemeRoot: async () => {
					throw new Error("unexpected");
				},
			},
		);
		expect(resolved.status).toBe("Resolved");
		if (resolved.status !== "Resolved") return;

		const citationAttempt = await t.run(
			async (ctx) =>
				(
					await ctx.db.query("knowledgeGenerationAttempts").collect()
				)[0],
		);
		expect(citationAttempt).toBeTruthy();
		if (!citationAttempt) return;

		// Run Citation-mode Knowledge Generation (no valency asked).
		const citationInputs: KnowledgeInput[] = [];
		await generateKnowledge(
			actionContext(t) as ActionCtx,
			{ attemptKey: citationAttempt.attemptKey },
			(input) =>
				Effect.sync(() => {
					citationInputs.push(input);
					return {
						changes: [
							{
								kind: "Contribute" as const,
								aspect: "definition" as const,
								value: "Mit der Stimme Töne erzeugen.",
							},
							{
								kind: "Contribute" as const,
								aspect: "transcription" as const,
								value: "ˈzɪŋən",
							},
							{
								kind: "Contribute" as const,
								aspect: "translations" as const,
								language: "en" as const,
								value: [
									[
										{
											kind: "Text" as const,
											text: "to sing",
										},
									],
								],
							},
							{
								kind: "Contribute" as const,
								aspect: "translations" as const,
								language: "ru" as const,
								value: [
									[{ kind: "Text" as const, text: "петь" }],
								],
							},
						],
						pendingRelations: [],
						failures: [],
					};
				}),
		);
		expect("valency" in (citationInputs[0]?.request ?? {})).toBe(false);

		// Verify `pendingOccurrenceValency === true` on accumulatedKnowledge.
		const singenReading = deReading(singenLemma, "🎤");
		const singenKey = readingIdentityKey(singenReading);
		const afterCitation = await t.run((ctx) =>
			findAccumulatedKnowledge(ctx, singenKey),
		);
		expect(afterCitation?.status).toBe("Full");
		expect(afterCitation?.pendingOccurrenceValency).toBe(true);

		// Now a REAL Scroll Attestation arrives for the exact same `singen` Reading!
		const { segmentIds } = await submitText(t, [
			[
				{ kind: "OpaqueText", text: "Sie " },
				{ kind: "ResolvableText", text: "singt" },
				{ kind: "OpaqueText", text: " ein Lied." },
			],
		]);
		const segmentId = segmentIds[0]?.[1];
		expect(segmentId).toBeTruthy();
		if (!segmentId) return;

		const attestationId = await t.run(async (ctx) => {
			const surfaceId = await ctx.db.insert("surfaces", {
				surfaceKey: `surface:singen:singt`,
				lemmaId: resolved.lemmaId,
				language: "de",
				normalizedSurface: "singt",
				spelling: { kind: "Canonical" },
				surfaceFeatures: null,
				inflectionalFeatures: {
					mood: "Ind",
					number: "Sing",
					person: "3",
					tense: "Pres",
					verbForm: "Fin",
					expletive: null,
					perfect: null,
					future: null,
					voice: null,
					passive: null,
				},
			});
			const id = await ctx.db.insert("attestations", {
				surfaceId,
				readingId: resolved.readingId,
				realizationCoverage: "Full",
				expletiveEvidence: null,
				valencyEvidence: [],
				auxiliaryEvidence: [],
			});
			await ctx.db.patch(segmentId, {
				attestationMembership: {
					attestationId: id,
					orthography: "Standard",
				},
			});
			return id;
		});
		await schedule(t, {
			attemptKey: "first-real-scroll-singen",
			visitorId: "visitor-1",
			readingId: resolved.readingId,
			attestationId,
		});

		const occAttempt = await t.run(async (ctx) =>
			ctx.db
				.query("knowledgeGenerationAttempts")
				.withIndex("by_attempt_key", (q) =>
					q.eq("attemptKey", "first-real-scroll-singen"),
				)
				.unique(),
		);
		expect(occAttempt).toBeTruthy();
		expect(occAttempt?.attestationId).toBe(attestationId);

		// Run the Occurrence top-up and verify it asks ONLY for valency!
		const occInputs: KnowledgeInput[] = [];
		const valencyPattern: Dumrel.ValencyPattern<"de"> = [
			{ kind: "Case", governedCase: "Nom" },
			{ kind: "Case", governedCase: "Acc" },
		];
		await generateKnowledge(
			actionContext(t) as ActionCtx,
			{ attemptKey: "first-real-scroll-singen" },
			(input) =>
				Effect.sync(() => {
					occInputs.push(input);
					return {
						changes: [
							{
								kind: "Contribute" as const,
								aspect: "valency" as const,
								value: [valencyPattern],
							},
						],
						pendingRelations: [],
						failures: [],
					};
				}),
		);
		expect(occInputs).toHaveLength(1);
		expect(occInputs[0]?.attestation).toBeTruthy();
		expect(occInputs[0]?.request).toEqual({ valency: null });
		expect(occInputs[0]?.origin).toBe("New");

		// Verify `pendingOccurrenceValency` is cleared and `realizedValencyPattern` is recorded!
		const [afterOcc, storedAttestation] = await t.run(async (ctx) => [
			await findAccumulatedKnowledge(ctx, singenKey),
			await ctx.db.get(attestationId),
		]);
		expect(afterOcc?.pendingOccurrenceValency).toBe(false);
		expect(storedAttestation?.realizedValencyPattern).toEqual(
			valencyPattern,
		);
	});

	test("Homograph split (Seefahrt -> die See when der See exists) explicitly binds Seefahrt with autoBound: false", async () => {
		const t = createTestConvex();
		// Seed `der See` (Masc = lake) already in dictionary.
		await seedReading(
			t,
			deLexemeLemma("See", "NOUN", { gender: "Masc" }),
			"🏞️",
			{
				definition: "Ein Binnengewässer.",
				translations: { en: [[{ kind: "Text", text: "lake" }]] },
			},
		);
		// Seed `Seefahrt` with unbound homograph-risk Shadow `See`.
		const seefahrt = await seedReading(
			t,
			deLexemeLemma("Seefahrt", "NOUN", { gender: "Fem" }),
			"⛵",
			{
				breakdown: {
					constituents: [
						{
							letters: "See",
							target: {
								language: "de",
								family: "Lexeme",
								kind: "NOUN",
								canonicalForm: "See",
							},
						},
						{
							letters: "fahrt",
							target: {
								language: "de",
								family: "Lexeme",
								kind: "NOUN",
								canonicalForm: "Fahrt",
							},
						},
					],
				},
			},
		);
		const seeShadowId = await t.run(
			async (ctx) =>
				(await ctx.db.query("shadows").collect()).find(
					(s) => s.canonicalForm === "See",
				)?._id,
		);
		expect(seeShadowId).toBeTruthy();

		const dieSeeLemma = deLexemeLemma("See", "NOUN", { gender: "Fem" });
		const captured: Parameters<
			ShadowLookupResolvers["dictionaryLookup"]
		>[0][] = [];
		const result = await runResolveShadowOnDemand(
			actionContext(t),
			{
				visitorId: "visitor-1",
				shadowId: seeShadowId,
				contextReadingId: seefahrt.readingId,
			},
			{
				dictionaryLookup: async (input) => {
					captured.push(input);
					return {
						_tag: "New",
						lemma: dieSeeLemma,
						emojiDescription: "🌊",
						senseHint: "sea / ocean",
					};
				},
				morphemeRoot: async () => {
					throw new Error("unexpected");
				},
			},
		);
		expect(result.status).toBe("Resolved");
		expect(captured[0]?.contextHint).toBe("constituent of Seefahrt");
		expect(captured[0]?.existingCandidates).toHaveLength(1);
		expect(
			(
				captured[0]?.existingCandidates?.[0]?.lemma.coreFeatures as {
					gender?: string;
				}
			)?.gender,
		).toBe("Masc");

		// Verify Seefahrt is now explicitly bound to `die See` (Fem) with `autoBound: false`.
		const [seefahrtAccum, seeRef] = await t.run(async (ctx) => {
			const accum = await findAccumulatedKnowledge(
				ctx,
				seefahrt.readingKey,
			);
			const refs = await ctx.db
				.query("structuralShadowReferences")
				.withIndex("by_owner_reading_key", (q) =>
					q.eq("ownerReadingKey", seefahrt.readingKey),
				)
				.collect();
			return [accum, refs.find((r) => r.shadowId === seeShadowId)];
		});
		const boundTarget = (
			seefahrtAccum?.knowledge as {
				breakdown?: {
					constituents?: Array<{
						target?: {
							unitKind?: string;
							coreFeatures?: { gender?: string };
						};
					}>;
				};
			}
		)?.breakdown?.constituents?.[0]?.target;
		expect(boundTarget?.unitKind).toBe("Lemma");
		expect(boundTarget?.coreFeatures?.gender).toBe("Fem");
		expect(seeRef?.autoBound).toBe(false);
	});

	test("Drifted participle Source (verrückt <- verrücken) omits contextHint so Luna resolves standalone sense", async () => {
		const t = createTestConvex();
		const verrueckt = await seedReading(
			t,
			deLexemeLemma("verrückt", "ADJ", { comparable: "Yes" }),
			"🤪",
			{
				source: {
					target: {
						language: "de",
						family: "Lexeme",
						kind: "VERB",
						canonicalForm: "verrücken",
					},
					meaning: "Drifted",
				},
			},
		);
		const verrueckenShadowId = await t.run(
			async (ctx) =>
				(await ctx.db.query("shadows").collect()).find(
					(s) => s.canonicalForm === "verrücken",
				)?._id,
		);
		expect(verrueckenShadowId).toBeTruthy();

		const prepared = await t.query(
			internal.shadowResolution.prepareShadowResolution,
			{
				shadowId: verrueckenShadowId,
				contextReadingId: verrueckt.readingId,
			},
		);
		expect(prepared?.tier).toBe("TierC");
		if (prepared?.tier === "TierC") {
			expect(prepared.contextHint).toBeUndefined();
		}
	});

	test("Tier B Morpheme/Root Explain root commits explanation, flips pending Root links non-shadow, and short-circuits $0 on repeat", async () => {
		const t = createTestConvex();
		const spannen = await seedReading(
			t,
			deLexemeLemma("spannen", "VERB", { hasSepPrefix: "No" }),
			"🪢",
			{
				breakdown: {
					morphemes: [
						{
							letters: "spann",
							target: {
								language: "de",
								family: "Morpheme",
								kind: "Root",
								canonicalForm: "spann",
							},
						},
					],
				},
			},
		);
		const rootShadowId = await t.run(
			async (ctx) =>
				(await ctx.db.query("shadows").collect()).find(
					(s) =>
						s.family === "Morpheme" && s.canonicalForm === "spann",
				)?._id,
		);
		expect(rootShadowId).toBeTruthy();

		const rootLemma: Dumling.Lemma<"de", "Morpheme", "Root"> = {
			unitKind: "Lemma",
			language: "de",
			family: "Morpheme",
			kind: "Root",
			canonicalForm: "spann",
			coreFeatures: {},
		};
		let rootCalls = 0;
		const capturedExamples: (readonly string[] | undefined)[] = [];
		const resolvers: ShadowLookupResolvers = {
			dictionaryLookup: async () => {
				throw new Error("unexpected");
			},
			morphemeRoot: async (input) => {
				rootCalls += 1;
				capturedExamples.push(input.exampleWords);
				return {
					_tag: "New",
					lemma: rootLemma,
					emojiDescription: "🪢",
					definition: "Kernwurzel für ziehen, spannen und dehnen.",
					translations: {
						en: ["stretch", "pull tight"],
						ru: ["натягивать", "напрягать"],
					},
				};
			},
		};

		const first = await runResolveShadowOnDemand(
			actionContext(t),
			{ visitorId: "visitor-1", shadowId: rootShadowId },
			resolvers,
		);
		expect(first.status).toBe("Resolved");
		expect(rootCalls).toBe(1);
		expect(capturedExamples[0]).toContain("spannen");

		// Verify spannen's Root morpheme link flipped from Shadow to stored Morpheme/Root Lemma!
		const updatedSpannen = await t.run((ctx) =>
			findAccumulatedKnowledge(ctx, spannen.readingKey),
		);
		const rootTarget = (
			updatedSpannen?.knowledge as {
				breakdown?: {
					morphemes?: Array<{
						target?: { unitKind?: string; family?: string };
					}>;
				};
			}
		)?.breakdown?.morphemes?.[0]?.target;
		expect(rootTarget?.unitKind).toBe("Lemma");
		expect(rootTarget?.family).toBe("Morpheme");

		// Repeat call is $0 and idempotent!
		const second = await runResolveShadowOnDemand(
			actionContext(t),
			{ visitorId: "visitor-2", shadowId: rootShadowId },
			resolvers,
		);
		expect(second).toEqual(first);
		expect(rootCalls).toBe(1);
	});
});
