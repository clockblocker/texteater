import { describe, expect, test } from "bun:test";
import { operations } from "dumgen";
import * as Effect from "effect/Effect";
import { api, internal } from "../convex/_generated/api";
import { insertSection } from "../convex/model/codex";
import {
	createDumdictTransaction,
	readingEntryContextArgs,
} from "../convex/model/dumdictTransaction";
import { nextFolioWindow } from "../convex/model/folios";
import {
	presentAttestation,
	presentLemma,
} from "../convex/model/presentedDumling";
import { storedReflexiveSlot } from "../convex/modules/notes/readingReflexive";
import {
	findAnalyzedSubmission,
	persistSubmittedScroll,
} from "../convex/modules/scroll/submission";
import { withoutCitedReflexive } from "../server/citedReflexive";
import { processFolio } from "../server/folioIntake";
import { inMemoryAuthoredCatalogPort } from "../server/inMemoryAuthoredCatalog";
import { analyzeParagraphs, type IntakeDumgen } from "../server/intakeAnalysis";
import {
	parseSupportedLemma,
	parseSupportedReading,
} from "../server/operationalParsing";
import { explanationRequest } from "../server/pronounExplanation";
import {
	DEFAULT_READING_LANGUAGE_LAYOUTS,
	reconcileReadingBlockLayout,
} from "../shared/reading-block-layout";
import { supportsLexicalReflexive } from "../shared/reflexive-slot";
import {
	isPlainSentence,
	isScrollLanguage,
	isSupportedTargetLanguage,
	SCROLL_TARGET_LANGUAGE,
} from "../shared/supported-target-language";
import { createTestConvex } from "./support/convex";
import { fakeJev } from "./support/jev";
import { intakeDumgen } from "./support/providers";

describe("multi-language Scroll ownership, dumdictStorage, and backend dispatch", () => {
	test("shared language guards and isPlainSentence compare against Scroll language without coercing unsupported languages to German", () => {
		expect(isScrollLanguage("de")).toBe(true);
		expect(isScrollLanguage("en")).toBe(true);
		expect(isScrollLanguage("he")).toBe(true);
		expect(isScrollLanguage("fr")).toBe(false);
		expect(isSupportedTargetLanguage("de")).toBe(true);
		expect(isSupportedTargetLanguage("he")).toBe(false);

		expect(isPlainSentence("de", "de")).toBe(false);
		expect(isPlainSentence("en", "de")).toBe(true);
		expect(isPlainSentence(undefined, "de")).toBe(true);
		expect(isPlainSentence("de")).toBe(false);
		expect(isPlainSentence("he")).toBe(true);

		// A Scroll stored in an unsupported language leaves every Sentence plain,
		// including embedded German quotes, instead of coercing the Scroll to "de".
		expect(isPlainSentence("de", "he")).toBe(true);
		expect(isPlainSentence("he", "he")).toBe(true);
		expect(isPlainSentence("de", "en")).toBe(true);
	});

	test("scrolls and sections persist language, preserve unsupported Scroll language on read, and fall back on legacy documents", async () => {
		const t = createTestConvex();

		const { sectionId, scrollId, legacyScrollId, hebrewScrollId } =
			await t.run(async (ctx) => {
				const sectionId = await insertSection(ctx, {
					title: "Kapitel 1",
					language: "de",
				});
				const { scrollId } = await persistSubmittedScroll(ctx, {
					language: "de",
					submissionKey: "multilang:de:1",
					sourceText: "Hallo.",
					sentences: [
						{
							segmentedSentenceId: "multilang:de:1#0",
							position: 0,
							paragraph: 0,
							language: "de",
							stitchedText: "Hallo.",
							segments: [
								{ kind: "ResolvableText", text: "Hallo" },
								{ kind: "Punctuation", text: "." },
							],
							units: [{ segments: [0], route: "Unresolved" }],
						},
					],
				});
				const legacyScrollId = await ctx.db.insert("scrolls", {
					submissionKey: "multilang:legacy:1",
					sourceText: "Alt.",
				});
				const hebrewScrollId = await ctx.db.insert("scrolls", {
					language: "he",
					submissionKey: "multilang:he:1",
					sourceText: "Hallo.",
				});
				await ctx.db.insert("sentences", {
					scrollId: hebrewScrollId,
					segmentedSentenceId: "multilang:he:1#0",
					position: 0,
					paragraph: 0,
					language: "de",
					stitchedText: "Hallo.",
					units: [],
				});
				return { sectionId, scrollId, legacyScrollId, hebrewScrollId };
			});

		const stored = await t.run(async (ctx) => ({
			section: await ctx.db.get(sectionId),
			scroll: await ctx.db.get(scrollId),
		}));
		expect(stored.section?.language).toBe("de");
		expect(stored.scroll?.language).toBe("de");

		const view = await t.query(api.scrollViews.get, {
			scrollId,
			visitorId: "visitor-1",
		});
		expect(view?.language).toBe("de");
		expect(view?.sentences[0]?.plain).toBeUndefined();

		const legacyView = await t.query(api.scrollViews.get, {
			scrollId: legacyScrollId,
			visitorId: "visitor-1",
		});
		expect(legacyView?.language).toBe(SCROLL_TARGET_LANGUAGE);

		// A Hebrew Scroll with an embedded German quote keeps language: "he"
		// and projects the German sentence as plain rather than clickable.
		const hebrewView = await t.query(api.scrollViews.get, {
			scrollId: hebrewScrollId,
			visitorId: "visitor-1",
		});
		expect(hebrewView?.language).toBe("he");
		expect(hebrewView?.sentences[0]?.plain).toBe(true);
	});

	test("submission deduplication and resume check language and backfill legacy Scrolls", async () => {
		const t = createTestConvex();

		const { scrollId, legacyScrollId } = await t.run(async (ctx) => {
			const { scrollId } = await persistSubmittedScroll(ctx, {
				language: "de",
				submissionKey: "dedupe:de:1",
				sourceText: "Hallo.",
				sentences: [
					{
						segmentedSentenceId: "dedupe:de:1#0",
						position: 0,
						paragraph: 0,
						language: "de",
						stitchedText: "Hallo.",
						segments: [
							{ kind: "ResolvableText", text: "Hallo" },
							{ kind: "Punctuation", text: "." },
						],
						units: [{ segments: [0], route: "Unresolved" }],
					},
				],
			});
			const legacyScrollId = await ctx.db.insert("scrolls", {
				submissionKey: "dedupe:legacy:1",
				sourceText: "Alt.",
			});
			await ctx.db.insert("sentences", {
				scrollId: legacyScrollId,
				segmentedSentenceId: "dedupe:legacy:1#0",
				position: 0,
				paragraph: 0,
				language: "de",
				stitchedText: "Alt.",
			});
			return { scrollId, legacyScrollId };
		});

		const sameLang = await t.run((ctx) =>
			findAnalyzedSubmission(ctx, {
				submissionKey: "dedupe:de:1",
				sourceText: "Hallo.",
				language: "de",
			}),
		);
		expect(sameLang).toBe(scrollId);

		const differentLang = await t.run((ctx) =>
			findAnalyzedSubmission(ctx, {
				submissionKey: "dedupe:de:1",
				sourceText: "Hallo.",
				language: "he",
			}),
		);
		expect(differentLang).toBeNull();

		// Resuming a stripped legacy Scroll backfills its missing language.
		await t.run((ctx) =>
			persistSubmittedScroll(ctx, {
				language: "de",
				submissionKey: "dedupe:legacy:1",
				sourceText: "Alt.",
				sentences: [
					{
						segmentedSentenceId: "dedupe:legacy:1#0",
						position: 0,
						paragraph: 0,
						language: "de",
						stitchedText: "Alt.",
						segments: [
							{ kind: "ResolvableText", text: "Alt" },
							{ kind: "Punctuation", text: "." },
						],
						units: [{ segments: [0], route: "Unresolved" }],
					},
				],
			}),
		);
		const patchedLegacy = await t.run((ctx) => ctx.db.get(legacyScrollId));
		expect(patchedLegacy?.language).toBe("de");

		// Stored file deduplication also checks language.
		const storageId = await t.run((ctx) =>
			ctx.storage.store(new Blob(["Kapitel 1\n\nHallo."])),
		);
		const [sectionId] = await t.mutation(internal.textFiles.writeSections, {
			submissionKey: "file:v1:abc",
			originalId: storageId,
			language: "de",
			sections: [{ title: "Buch", parent: null, order: 0 }],
		});
		if (!sectionId) throw new Error("Expected sectionId.");
		await t.run((ctx) => ctx.db.patch(sectionId, { scrollCount: 1 }));
		expect(
			await t.query(internal.textFiles.storedSubmission, {
				submissionKey: "file:v1:abc",
				scrollCount: 1,
				language: "de",
			}),
		).toEqual({ sectionId, title: "Buch" });
		expect(
			await t.query(internal.textFiles.storedSubmission, {
				submissionKey: "file:v1:abc",
				scrollCount: 1,
				language: "he",
			}),
		).toBeNull();
	});

	test("intakeAnalysis and folio processing forward Scroll language and refuse unsupported Folio languages", async () => {
		const seenLanguages: string[] = [];
		const fakeDumgen: IntakeDumgen = {
			language: {
				detect: (input) =>
					Effect.succeed({
						paragraphs: input.paragraphs.map((paragraph) => ({
							sentences: paragraph.sentences.map((text) => ({
								text,
								language: "de" as const,
							})),
						})),
					}),
			},
			segment: {
				...operations.segment,
				inUnits: (input) => {
					seenLanguages.push(input.language);
					return Effect.succeed({
						language: input.language,
						paragraphs: input.paragraphs.map((paragraph) => ({
							sentences: paragraph.sentences.map((text) => ({
								text,
								segments: [
									{
										kind: "ResolvableText" as const,
										text: "Hallo",
									},
									{ kind: "Punctuation" as const, text: "." },
								],
								units: [
									{
										segments: [0],
										route: "Unresolved" as const,
									},
								],
							})),
						})),
					});
				},
			},
		};

		await Effect.runPromise(
			analyzeParagraphs(
				fakeDumgen,
				[{ sentences: ["Hallo."] }],
				"de",
			).pipe(Effect.provide(intakeDumgen(fakeJev()))),
		);
		expect(seenLanguages).toEqual(["de"]);

		const storedLanguages: string[] = [];
		const windows = [
			{
				language: "de" as const,
				sentences: [
					{ sentenceId: "s1", paragraph: 0, stitchedText: "Hallo." },
				],
			},
		];
		const end = await Effect.runPromise(
			processFolio({
				dumgen: fakeDumgen,
				hasTime: () => true,
				port: {
					nextWindow: async () => windows.shift() ?? null,
					storeWindow: async (_sentences, language) => {
						storedLanguages.push(language);
					},
					failed: async () => {},
				},
			}).pipe(Effect.provide(intakeDumgen(fakeJev()))),
		);
		expect(end).toEqual({ kind: "Done" });
		expect(storedLanguages).toEqual(["de"]);

		// nextFolioWindow fails explicitly when a stored book Scroll has an
		// unsupported language rather than silently processing it as German.
		const t = createTestConvex();
		const folioId = await t.run(async (ctx) => {
			const scrollId = await ctx.db.insert("scrolls", {
				language: "he",
				submissionKey: "folio:he:1",
				sourceText: "שלום.",
			});
			await ctx.db.insert("sentences", {
				scrollId,
				segmentedSentenceId: "folio:he:1#0",
				position: 0,
				paragraph: 0,
				stitchedText: "שלום.",
			});
			return ctx.db.insert("folios", {
				scrollId,
				start: 0,
				end: 1,
				state: "Processing",
				run: 1,
			});
		});
		await expect(
			t.run((ctx) => nextFolioWindow(ctx, folioId, 1)),
		).rejects.toThrow('Folio processing is not enabled for language "he".');
	});

	test("createDumdictTransaction and readingEntryContextArgs carry explicit language (de and nl)", async () => {
		const lemma = {
			unitKind: "Lemma",
			language: "de",
			family: "Lexeme",
			kind: "NOUN",
			canonicalForm: "Haus",
			coreFeatures: { gender: "Neut" },
		} as const;
		const reading = {
			unitKind: "Reading",
			lemma,
			emojiDescription: "🏠",
		} as const;
		const parsedDe = parseSupportedReading(reading);
		const contextArgs = readingEntryContextArgs({
			intent: "ensureReadingEntry",
			reading: parsedDe,
		});
		expect(contextArgs.intent).toBe("ensureReadingEntry");
		if (contextArgs.intent === "ensureReadingEntry") {
			expect(contextArgs.language).toBe("de");
		}

		const t = createTestConvex();
		const outcome = await t.run((ctx) =>
			createDumdictTransaction(ctx, {
				language: "de",
			}).ensureReadingEntry({
				entry: {
					reading,
					notes: "",
					attestedTranslations: [],
					attestationLinks: [],
				},
			}),
		);
		expect(outcome.status).toBe("committed");

		const nlReading = {
			unitKind: "Reading",
			lemma: {
				unitKind: "Lemma",
				language: "nl",
				family: "Lexeme",
				kind: "NOUN",
				canonicalForm: "huis",
				coreFeatures: { gender: "Neut" },
			},
			emojiDescription: "🏠",
		} as const;
		const parsedNl = parseSupportedReading(nlReading);
		const nlContextArgs = readingEntryContextArgs({
			intent: "ensureReadingEntry",
			reading: parsedNl,
		});
		expect(nlContextArgs.intent).toBe("ensureReadingEntry");
		if (nlContextArgs.intent === "ensureReadingEntry") {
			expect(nlContextArgs.language).toBe("nl");
		}
		const nlOutcome = await t.run((ctx) =>
			createDumdictTransaction(ctx, {
				language: "nl",
			}).ensureReadingEntry({
				entry: {
					reading: nlReading,
					notes: "",
					attestedTranslations: [],
					attestationLinks: [],
				},
			}),
		);
		expect(nlOutcome.status).toBe("committed");
	});

	test("language-dispatched helpers scope German-only behavior, support non-German presentation, and respect per-language layout order", async () => {
		expect(withoutCitedReflexive("sich erinnern", "de")).toBe("erinnern");
		expect(withoutCitedReflexive("sich erinnern", "he")).toBe(
			"sich erinnern",
		);
		expect(withoutCitedReflexive("zich herinneren", "nl")).toBe(
			"herinneren",
		);
		expect(withoutCitedReflexive("op zich nemen", "nl")).toBe("op nemen");
		expect(withoutCitedReflexive("het zich gemakkelijk maken", "nl")).toBe(
			"het gemakkelijk maken",
		);
		const catalog = inMemoryAuthoredCatalogPort();
		const nlFusionAttestation = await presentAttestation(
			{
				unitKind: "Attestation",
				surface: {
					unitKind: "Surface",
					language: "nl",
					lemma: {
						unitKind: "Lemma",
						language: "nl",
						family: "Lexeme",
						kind: "NOUN",
						canonicalForm: "hondje",
						coreFeatures: { gender: "Neut" },
					},
					normalizedSurface: "hondje",
					spelling: { kind: "Canonical" },
					surfaceFeatures: null,
					inflectionalFeatures: { number: "Sing" },
				},
				members: [
					{
						attested: "'n",
						orthography: "Fused",
						fusion: {
							spelling: "zo'n",
							components: [
								{ span: "zo", surface: "zo" },
								{ span: "'n", surface: "een" },
							],
						},
						component: 1,
					},
					{ attested: "hondje", orthography: "Standard" },
				],
				realizationCoverage: "Full",
				articleEvidence: { kind: "Owned", member: 0 },
				valencyEvidence: [],
			},
			catalog,
		);
		expect(nlFusionAttestation.fusions[0]?.oneLiner).toContain("zo + een");

		expect(supportsLexicalReflexive("de")).toBe(true);
		expect(supportsLexicalReflexive("en")).toBe(true);
		expect(supportsLexicalReflexive("he")).toBe(false);
		const reflexiveKnowledge = {
			valency: [[{ kind: "Reflexive", governedCase: "Acc" }]],
		};
		expect(storedReflexiveSlot(reflexiveKnowledge, "de", "🪞🧠")).toEqual({
			status: "Required",
			governedCase: "Acc",
			preposition: null,
		});
		expect(
			storedReflexiveSlot(reflexiveKnowledge, "he", "🪞🧠"),
		).toBeNull();

		expect(() =>
			parseSupportedLemma({
				unitKind: "Lemma",
				language: "he",
				family: "Lexeme",
				kind: "NOUN",
				canonicalForm: "בית",
				coreFeatures: { abbr: null, gender: "Masc" },
			}),
		).toThrow("supported target language");

		// presentLemma and presentAttestation accept English & Hebrew units cleanly.
		const enPresented = presentLemma({
			unitKind: "Lemma",
			language: "en",
			family: "Lexeme",
			kind: "NOUN",
			canonicalForm: "house",
			coreFeatures: {
				abbr: null,
				extPos: null,
				numForm: null,
				numType: null,
			},
		});
		expect(enPresented.language).toBe("en");
		const hebrewFusion = {
			spelling: "בבית",
			components: [
				{ span: "ב", surface: "ב" },
				{ span: "בית", surface: "בית" },
			],
		};
		const heAttestation = await presentAttestation(
			{
				unitKind: "Attestation",
				surface: {
					unitKind: "Surface",
					language: "he",
					lemma: {
						unitKind: "Lemma",
						language: "he",
						family: "Lexeme",
						kind: "NOUN",
						canonicalForm: "בית",
						coreFeatures: { abbr: null, gender: "Masc" },
					},
					normalizedSurface: "בית",
					spelling: { kind: "Canonical" },
					surfaceFeatures: null,
					inflectionalFeatures: {
						number: "Sing",
						definite: "Ind",
					},
				},
				members: [
					{
						attested: "בית",
						orthography: "Fused",
						fusion: hebrewFusion,
						component: 1,
					},
				],
				realizationCoverage: "Full",
				articleEvidence: null,
			},
			catalog,
		);
		expect(heAttestation.fusions[0]?.oneLiner).toBeNull();

		expect(
			DEFAULT_READING_LANGUAGE_LAYOUTS.de.order.length,
		).toBeGreaterThan(0);
		expect(
			DEFAULT_READING_LANGUAGE_LAYOUTS.nl.order.length,
		).toBeGreaterThan(0);
		const customOrder = [
			"Definition",
			"Translations",
			"Breakdown",
		] as const;
		const reconciled = reconcileReadingBlockLayout(
			{ order: ["Translations"], hidden: [] },
			customOrder,
			customOrder,
		);
		expect(reconciled.order).toEqual([
			"Translations",
			"Definition",
			"Breakdown",
		]);

		const req = explanationRequest({
			language: "de",
			sentence: {
				sentenceId: "s1",
				stitchedText: "Er geht.",
				segments: [
					{ index: 0, kind: "ResolvableText", text: "Er" },
					{ index: 1, kind: "Whitespace", text: " " },
					{ index: 2, kind: "ResolvableText", text: "geht" },
					{ index: 3, kind: "Punctuation", text: "." },
				],
				units: [],
			},
			pronoun: [0],
			preceding: [],
		});
		expect(req.input.language).toBe("de");
	});
});
