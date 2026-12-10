import { describe, expect, test } from "bun:test";
import type * as Dumling from "dumling/types";
import { internal } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { withStoredLinkTargets } from "../convex/model/knowledgeGenerationSupport";
import { lemmaTableFields } from "../convex/model/occurrenceAttestations";
import { moveLinksToStoredLemma } from "../convex/model/pendingLinks";
import {
	replaceAccumulatedKnowledge,
	shadowKeyFor,
	structuralShadowLocatorKey,
} from "../convex/model/shadows";
import { loadFormations } from "../convex/modules/notes/breakdown";
import { buildShadowReferencePage } from "../convex/modules/notes/shadowNote";
import { bindExplicitShadowLink } from "../convex/shadowResolution";
import {
	lemmaIdentityKey,
	readingIdentityKey,
} from "../server/linguisticIdentity";
import { createTestConvex } from "./support/convex";

function makeLemma(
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

function makeMorphemeLemma(
	kind: Dumling.Kind<"de", "Morpheme">,
	canonicalForm: string,
): Dumling.Lemma<"de", "Morpheme"> {
	return {
		unitKind: "Lemma",
		language: "de",
		family: "Morpheme",
		kind,
		canonicalForm,
		coreFeatures: kind === "Prefix" ? { hasSepPrefix: null } : {},
	} as Dumling.Lemma<"de", "Morpheme">;
}

async function seedReadingWithKnowledge(
	t: ReturnType<typeof createTestConvex>,
	input: {
		readonly lemma: Dumling.Lemma<"de">;
		readonly emoji: string;
		readonly knowledge: Record<string, unknown>;
		readonly inDictionary?: boolean;
	},
) {
	const lemmaKey = lemmaIdentityKey(input.lemma);
	const reading = {
		unitKind: "Reading" as const,
		lemma: input.lemma,
		emojiDescription: input.emoji,
	};
	const readingKey = readingIdentityKey(reading);
	return t.run(async (ctx) => {
		let lemmaRow = await ctx.db
			.query("lemmas")
			.withIndex("by_lemma_key", (q) => q.eq("lemmaKey", lemmaKey))
			.unique();
		if (!lemmaRow) {
			const lemmaId = await ctx.db.insert(
				"lemmas",
				lemmaTableFields(input.lemma, lemmaKey),
			);
			lemmaRow = await ctx.db.get(lemmaId);
		}
		if (!lemmaRow) throw new Error("Failed to insert lemma");
		if (input.inDictionary !== false) {
			const existingDict = await ctx.db
				.query("dictionaryLemmas")
				.withIndex("by_lemma_id", (q) => q.eq("lemmaId", lemmaRow._id))
				.unique();
			if (!existingDict) {
				await ctx.db.insert("dictionaryLemmas", {
					lemmaId: lemmaRow._id,
				});
			}
		}
		const readingId = await ctx.db.insert("readings", {
			readingKey,
			lemmaId: lemmaRow._id,
			emojiDescription: input.emoji,
		});
		await ctx.db.insert("readingEntries", {
			readingId,
			record: {
				attestedTranslations: [],
				notes: "",
				knowledge: input.knowledge,
			},
		});
		await replaceAccumulatedKnowledge(ctx, readingKey, input.knowledge, {
			status: "Full",
		});
		return { lemmaId: lemmaRow._id, lemmaKey, readingId, readingKey };
	});
}

describe("Ticket #1463: Homograph-safe pendingLinks & non-fatal Shadow rows", () => {
	test("homograph-safe pendingLinks blocks auto-binding on See/übersetzen, preserves Merge.parts promotion, and retracts only autoBound links on 2nd homograph", async () => {
		const t = createTestConvex();

		// 1. Seed `der See` (lake) and `die Nordsee` bound to `die See` (sea)
		const derSee = makeLemma("See", "NOUN", { gender: "Masc" });
		const dieSee = makeLemma("See", "NOUN", { gender: "Fem" });
		const derSeeSeed = await seedReadingWithKnowledge(t, {
			lemma: derSee,
			emoji: "🏞",
			knowledge: {
				translations: { en: [[{ kind: "Text", text: "lake" }]] },
			},
		});

		// `Seefahrt` referencing unbound Shadow `See` must NOT auto-bind to `der See`!
		const seefahrtSeed = await seedReadingWithKnowledge(t, {
			lemma: makeLemma("Seefahrt", "NOUN", { gender: "Fem" }),
			emoji: "⛵",
			knowledge: {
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
		});

		// `withStoredLinkTargets` must leave `See` unbound, while promoting non-homograph `Unterricht`
		const unterricht = makeLemma("Unterricht", "NOUN", { gender: "Masc" });
		await seedReadingWithKnowledge(t, {
			lemma: unterricht,
			emoji: "📚",
			knowledge: {},
		});
		const rewritten = await t.run((ctx) =>
			withStoredLinkTargets(ctx, [
				{
					aspect: "breakdown",
					value: [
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
							letters: "unterricht",
							target: {
								language: "de",
								family: "Lexeme",
								kind: "NOUN",
								canonicalForm: "Unterricht",
							},
						},
					],
				},
			]),
		);
		const pieces = (
			rewritten[0] as { value: { target: Record<string, unknown> }[] }
		).value;
		expect(pieces[0]?.target.unitKind).toBeUndefined();
		expect(pieces[1]?.target.unitKind).toBe("Lemma");

		// Running `moveLinksToStoredLemma` for `der See` must NOT auto-bind `Seefahrt`
		const movedSee = await t.run(async (ctx) => [
			...(await moveLinksToStoredLemma(ctx, derSee)),
		]);
		expect(movedSee.length).toBe(0);

		// Now seed `die See` and bind `Seefahrt` explicitly to `die See` (`autoBound: false`)
		const dieSeeSeed = await seedReadingWithKnowledge(t, {
			lemma: dieSee,
			emoji: "🌊",
			knowledge: {
				translations: { en: [[{ kind: "Text", text: "sea" }]] },
			},
		});
		await t.run(async (ctx) => {
			const seeShadow = await ctx.db
				.query("shadows")
				.withIndex("by_shadow_key", (q) =>
					q.eq(
						"shadowKey",
						shadowKeyFor({
							language: "de",
							family: "Lexeme",
							kind: "NOUN",
							canonicalForm: "See",
						}),
					),
				)
				.unique();
			if (!seeShadow) throw new Error("Missing See shadow");
			const bound = await bindExplicitShadowLink(ctx, {
				ownerReadingId: seefahrtSeed.readingId,
				shadowId: seeShadow._id,
				lemma: dieSee,
			});
			expect(bound).toBe(true);
		});

		// Cross-homograph filter: `der See` formations must NOT list `Seefahrt`, `die See` MUST!
		const [derSeeFormations, dieSeeFormations] = await t.run((ctx) =>
			Promise.all([
				loadFormations(
					ctx,
					{
						language: "de",
						family: "Lexeme",
						kind: "NOUN",
						canonicalForm: "See",
					},
					{ forLemmaKey: derSeeSeed.lemmaKey },
				),
				loadFormations(
					ctx,
					{
						language: "de",
						family: "Lexeme",
						kind: "NOUN",
						canonicalForm: "See",
					},
					{ forLemmaKey: dieSeeSeed.lemmaKey },
				),
			]),
		);
		expect(
			derSeeFormations.flatMap((g) =>
				g.formations.map((f) => f.canonicalForm),
			),
		).toEqual([]);
		expect(
			dieSeeFormations.flatMap((g) =>
				g.formations.map((f) => f.canonicalForm),
			),
		).toEqual(["Seefahrt"]);

		// 2. Unlisted noun homograph retraction test: autoBound: true retracts, autoBound: false survives!
		const fooMasc = makeLemma("Zork", "NOUN", { gender: "Masc" });
		const fooFem = makeLemma("Zork", "NOUN", { gender: "Fem" });
		const autoOwner = await seedReadingWithKnowledge(t, {
			lemma: makeLemma("Zorkhaus", "NOUN", { gender: "Neut" }),
			emoji: "🏠",
			knowledge: {
				breakdown: {
					constituents: [
						{
							letters: "Zork",
							target: {
								language: "de",
								family: "Lexeme",
								kind: "NOUN",
								canonicalForm: "Zork",
							},
						},
						{
							letters: "haus",
							target: {
								language: "de",
								family: "Lexeme",
								kind: "NOUN",
								canonicalForm: "Haus",
							},
						},
					],
				},
			},
		});
		const explicitOwner = await seedReadingWithKnowledge(t, {
			lemma: makeLemma("Zorkbaum", "NOUN", { gender: "Masc" }),
			emoji: "🌳",
			knowledge: {
				breakdown: {
					constituents: [
						{
							letters: "Zork",
							target: {
								language: "de",
								family: "Lexeme",
								kind: "NOUN",
								canonicalForm: "Zork",
							},
						},
						{
							letters: "baum",
							target: {
								language: "de",
								family: "Lexeme",
								kind: "NOUN",
								canonicalForm: "Baum",
							},
						},
					],
				},
			},
		});
		await seedReadingWithKnowledge(t, {
			lemma: fooMasc,
			emoji: "1️⃣",
			knowledge: {},
		});
		// Explicitly bind `Zorkbaum` first (`autoBound: false`), then auto-promote `Zorkhaus` (`autoBound: true`)
		await t.run(async (ctx) => {
			const zorkShadow = await ctx.db
				.query("shadows")
				.withIndex("by_shadow_key", (q) =>
					q.eq(
						"shadowKey",
						shadowKeyFor({
							language: "de",
							family: "Lexeme",
							kind: "NOUN",
							canonicalForm: "Zork",
						}),
					),
				)
				.unique();
			if (!zorkShadow) throw new Error("Missing Zork shadow");
			await bindExplicitShadowLink(ctx, {
				ownerReadingId: explicitOwner.readingId,
				shadowId: zorkShadow._id,
				lemma: fooMasc,
			});
			const promoted = await moveLinksToStoredLemma(ctx, fooMasc);
			expect(promoted.has(autoOwner.readingKey)).toBe(true);
		});

		// Now a 2nd homograph `die Zork` arrives → `Zorkhaus` retracts to Shadow, `Zorkbaum` stays bound!
		await seedReadingWithKnowledge(t, {
			lemma: fooFem,
			emoji: "2️⃣",
			knowledge: {},
		});
		const retracted = await t.run(async (ctx) => [
			...(await moveLinksToStoredLemma(ctx, fooFem)),
		]);
		expect(retracted).toContain(autoOwner.readingKey);
		expect(retracted).not.toContain(explicitOwner.readingKey);

		const [autoAfter, explicitAfter] = await t.run(async (ctx) => {
			const [a, e] = await Promise.all([
				ctx.db
					.query("accumulatedKnowledge")
					.withIndex("by_owner_reading_key", (q) =>
						q.eq("ownerReadingKey", autoOwner.readingKey),
					)
					.unique(),
				ctx.db
					.query("accumulatedKnowledge")
					.withIndex("by_owner_reading_key", (q) =>
						q.eq("ownerReadingKey", explicitOwner.readingKey),
					)
					.unique(),
			]);
			return [a?.knowledge, e?.knowledge] as const;
		});
		const autoTarget = (
			autoAfter as {
				breakdown: {
					constituents: { target: Record<string, unknown> }[];
				};
			}
		).breakdown.constituents[0]?.target;
		const explicitTarget = (
			explicitAfter as {
				breakdown: {
					constituents: { target: Record<string, unknown> }[];
				};
			}
		).breakdown.constituents[0]?.target;
		expect(autoTarget?.unitKind).toBeUndefined();
		expect(explicitTarget?.unitKind).toBe("Lemma");

		// 3. Merge.parts promotes on `moveLinksToStoredLemma` + `backfillPendingBreakdownLinks`
		const rootGess = makeMorphemeLemma("Root", "gess");
		const mergeOwner = await seedReadingWithKnowledge(t, {
			lemma: makeLemma("vergessen", "VERB", { hasSepPrefix: null }),
			emoji: "🧠",
			knowledge: {
				breakdown: {
					morphemes: [
						{
							letters: "gess",
							parts: [
								{
									language: "de",
									family: "Morpheme",
									kind: "Root",
									canonicalForm: "gess",
								},
								{
									language: "de",
									family: "Morpheme",
									kind: "Infix",
									canonicalForm: "-e-",
								},
							],
						},
					],
				},
			},
		});
		await seedReadingWithKnowledge(t, {
			lemma: rootGess,
			emoji: "🌱",
			knowledge: {},
		});
		const backfillRes = await t.mutation(
			internal.backfillLenses.backfillPendingBreakdownLinks,
			{},
		);
		expect(backfillRes.movedOwners).toBeGreaterThanOrEqual(1);
		const mergeAfter = await t.run((ctx) =>
			ctx.db
				.query("accumulatedKnowledge")
				.withIndex("by_owner_reading_key", (q) =>
					q.eq("ownerReadingKey", mergeOwner.readingKey),
				)
				.unique(),
		);
		const mergeKnowledge = mergeAfter?.knowledge as
			| {
					breakdown: {
						morphemes: { parts: Record<string, unknown>[] }[];
					};
			  }
			| undefined;
		const mergeParts = mergeKnowledge?.breakdown.morphemes[0]?.parts;
		expect(mergeParts?.[0]?.unitKind).toBe("Lemma");
		expect(mergeParts?.[1]?.unitKind).toBeUndefined();
	});

	test("buildShadowReferencePage skips one malformed row without nulling valid sibling rows", () => {
		const shadowId = "shadow-meteor" as Id<"shadows">;
		const desc = {
			language: "de",
			canonicalForm: "Meteorit",
			family: "Lexeme",
			kind: "NOUN",
		} as const;
		const shadow = {
			_id: shadowId,
			shadowKey: shadowKeyFor(desc),
			...desc,
		};
		const page = buildShadowReferencePage(
			shadow,
			{
				pendingRows: [],
				structuralRows: [
					{
						ownerReadingKey: "r-good",
						aspect: "breakdown",
						path: "constituents.0",
						locatorKey: structuralShadowLocatorKey(
							"r-good",
							"breakdown",
							"constituents.0",
						),
					},
					{
						ownerReadingKey: "r-stale",
						aspect: "breakdown",
						path: "constituents.9",
						locatorKey: structuralShadowLocatorKey(
							"r-stale",
							"breakdown",
							"constituents.9",
						),
					},
				],
				continueCursor: "",
				isDone: true,
			},
			new Map([
				[
					"r-good",
					{
						reading: {
							_id: "reading-good" as Id<"readings">,
							emojiDescription: "☄️",
						},
						lemma: {
							family: "Lexeme",
							canonicalForm: "Meteoritenhagel",
						},
						knowledge: {
							_id: "know-good" as Id<"accumulatedKnowledge">,
							knowledge: {
								breakdown: {
									constituents: [
										{ letters: "Meteorit", target: desc },
									],
								},
							},
						},
					},
				],
				[
					"r-stale",
					{
						reading: {
							_id: "reading-stale" as Id<"readings">,
							emojiDescription: "❓",
						},
						lemma: { family: "Lexeme", canonicalForm: "StaleWord" },
						knowledge: {
							_id: "know-stale" as Id<"accumulatedKnowledge">,
							knowledge: { breakdown: { constituents: [] } },
						},
					},
				],
			]),
			() => {},
		);

		expect(page).not.toBeNull();
		expect(page?.page.map((g) => g.reading.canonicalForm)).toEqual([
			"Meteoritenhagel",
		]);
	});
});
