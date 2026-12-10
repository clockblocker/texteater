import { describe, expect, test } from "bun:test";
import type * as Dumling from "dumling/types";
import { lemmaTableFields } from "../convex/model/occurrenceAttestations";
import { replaceAccumulatedKnowledge } from "../convex/model/shadows";
import {
	loadFormations,
	loadRootFamilyFormations,
} from "../convex/modules/notes/breakdown";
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

describe("Ticket #1463: Formations fixes, bounded 3-hop Root BFS & homograph-safe pendingLinks", () => {
	test("Formations index morphemes.* and Merge.parts, suppress headRole on non-Compounds, and expose verb separabilityGroup", async () => {
		const t = createTestConvex();

		// 1. Bottom word with `morphemes.*` + `Merge.parts`
		await seedReadingWithKnowledge(t, {
			lemma: makeLemma("vergessen", "VERB", { hasSepPrefix: null }),
			emoji: "🧠",
			knowledge: {
				translations: { en: [[{ kind: "Text", text: "to forget" }]] },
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
						{
							letters: "en",
							target: {
								language: "de",
								family: "Morpheme",
								kind: "Ending",
								canonicalForm: "-en",
							},
						},
					],
				},
			},
		});

		// 2. Parasynthetic verb `verarzten` (`ver- + Arzt + en`) must NEVER mark `Arzt` as headRole: "head"
		const arzt = makeLemma("Arzt", "NOUN", { gender: "Masc" });
		await seedReadingWithKnowledge(t, {
			lemma: arzt,
			emoji: "🩺",
			knowledge: {
				translations: { en: [[{ kind: "Text", text: "doctor" }]] },
			},
		});
		await seedReadingWithKnowledge(t, {
			lemma: makeLemma("verarzten", "VERB", { hasSepPrefix: null }),
			emoji: "🩹",
			knowledge: {
				translations: { en: [[{ kind: "Text", text: "to patch up" }]] },
				breakdown: {
					constituents: [
						{
							letters: "ver",
							target: {
								language: "de",
								family: "Morpheme",
								kind: "Prefix",
								canonicalForm: "ver-",
							},
						},
						{ letters: "arzt", target: arzt },
						{ letters: "en" },
					],
				},
			},
		});

		// 3. Dual-prefix verb pair: separable `umfahren` vs inseparable `umfahren`
		await seedReadingWithKnowledge(t, {
			lemma: makeLemma("umfahren", "VERB", { hasSepPrefix: "um" }),
			emoji: "💥",
			knowledge: {
				translations: { en: [[{ kind: "Text", text: "to run over" }]] },
				breakdown: {
					constituents: [
						{
							letters: "um",
							target: {
								language: "de",
								family: "Morpheme",
								kind: "Prefix",
								canonicalForm: "um-",
							},
						},
						{
							letters: "fahren",
							target: {
								language: "de",
								family: "Lexeme",
								kind: "VERB",
								canonicalForm: "fahren",
							},
						},
					],
				},
			},
		});
		await seedReadingWithKnowledge(t, {
			lemma: makeLemma("umfahren", "VERB", { hasSepPrefix: null }),
			emoji: "🔄",
			knowledge: {
				translations: {
					en: [[{ kind: "Text", text: "to drive around" }]],
				},
				breakdown: {
					constituents: [
						{
							letters: "um",
							target: {
								language: "de",
								family: "Morpheme",
								kind: "Prefix",
								canonicalForm: "um-",
							},
						},
						{
							letters: "fahren",
							target: {
								language: "de",
								family: "Lexeme",
								kind: "VERB",
								canonicalForm: "fahren",
							},
						},
					],
				},
			},
		});

		const [gessFormations, verFormations, arztFormations, umFormations] =
			await t.run(async (ctx) =>
				Promise.all([
					loadFormations(ctx, {
						language: "de",
						family: "Morpheme",
						kind: "Root",
						canonicalForm: "gess",
					}),
					loadFormations(ctx, {
						language: "de",
						family: "Morpheme",
						kind: "Prefix",
						canonicalForm: "ver-",
					}),
					loadFormations(ctx, {
						language: "de",
						family: "Lexeme",
						kind: "NOUN",
						canonicalForm: "Arzt",
					}),
					loadFormations(ctx, {
						language: "de",
						family: "Morpheme",
						kind: "Prefix",
						canonicalForm: "um-",
					}),
				]),
			);

		// Root `gess` inside `Merge.parts` surfaces `vergessen` under Prefixed!
		expect(
			gessFormations.flatMap((g) =>
				g.formations.map((f) => f.canonicalForm),
			),
		).toEqual(["vergessen"]);
		// Prefix `ver-` surfaces both `vergessen` (via morphemes.*) and `verarzten` (via constituents.*)
		expect(
			verFormations
				.flatMap((g) => g.formations.map((f) => f.canonicalForm))
				.sort(),
		).toEqual(["verarzten", "vergessen"]);
		// `verarzten` on `Arzt` is Prefixed with NO `headRole`
		const verarztenItem = arztFormations
			.flatMap((g) => g.formations)
			.find((f) => f.canonicalForm === "verarzten");
		expect(verarztenItem).toBeDefined();
		expect(verarztenItem?.headRole).toBeUndefined();
		// Dual-prefix `um-` exposes both `"separable"` and `"inseparable"` verb formations
		const umItems = umFormations.flatMap((g) => g.formations);
		expect(umItems.map((i) => i.separabilityGroup).sort()).toEqual([
			"inseparable",
			"separable",
		]);
	});

	test("bounded 3-hop Root BFS separates bare-simplex Base Lexemes and walks spann -> spannen -> entspannen -> Entspannung", async () => {
		const t = createTestConvex();

		const spannen = makeLemma("spannen", "VERB", { hasSepPrefix: null });
		const entspannen = makeLemma("entspannen", "VERB", {
			hasSepPrefix: null,
		});
		const entspannung = makeLemma("Entspannung", "NOUN", { gender: "Fem" });

		await seedReadingWithKnowledge(t, {
			lemma: spannen,
			emoji: "🏹",
			knowledge: {
				translations: { en: [[{ kind: "Text", text: "to stretch" }]] },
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
						{
							letters: "en",
							target: {
								language: "de",
								family: "Morpheme",
								kind: "Ending",
								canonicalForm: "-en",
							},
						},
					],
				},
			},
		});
		await seedReadingWithKnowledge(t, {
			lemma: entspannen,
			emoji: "🧘",
			knowledge: {
				translations: { en: [[{ kind: "Text", text: "to relax" }]] },
				breakdown: {
					constituents: [
						{
							letters: "ent",
							target: {
								language: "de",
								family: "Morpheme",
								kind: "Prefix",
								canonicalForm: "ent-",
							},
						},
						{ letters: "spannen", target: spannen },
					],
				},
			},
		});
		await seedReadingWithKnowledge(t, {
			lemma: entspannung,
			emoji: "🌿",
			knowledge: {
				translations: { en: [[{ kind: "Text", text: "relaxation" }]] },
				breakdown: {
					constituents: [
						{ letters: "Entspann", target: entspannen },
						{
							letters: "ung",
							target: {
								language: "de",
								family: "Morpheme",
								kind: "Suffix",
								canonicalForm: "-ung",
							},
						},
					],
				},
			},
		});

		const family = await t.run((ctx) =>
			loadRootFamilyFormations(ctx, {
				language: "de",
				canonicalForm: "spann",
			}),
		);

		expect(family.rootShadowId).not.toBeNull();
		expect(family.baseLexemes.map((b) => b.canonicalForm)).toEqual([
			"spannen",
		]);
		const allDerived = family.formations.flatMap((g) => g.formations);
		const hop2 = allDerived.find((f) => f.canonicalForm === "entspannen");
		const hop3 = allDerived.find((f) => f.canonicalForm === "Entspannung");
		expect(hop2?.hopDepth).toBe(2);
		expect(hop2?.viaCanonicalForm).toBe("spannen");
		expect(hop3?.hopDepth).toBe(3);
		expect(hop3?.viaCanonicalForm).toBe("entspannen");
	});
});
