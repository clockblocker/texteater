import { describe, expect, test } from "bun:test";
import {
	authoredComponent,
	germanArticleCell,
	germanFusions,
} from "dumcorpus/inventories";
import type * as Dumling from "dumling/types";
import { internal } from "../convex/_generated/api";
import { convexAuthoredCatalogPort } from "../convex/model/authoredCatalog";
import { inMemoryAuthoredCatalogPort } from "../server/inMemoryAuthoredCatalog";
import { createTestConvex } from "./support/convex";

const deErLemma: Dumling.Lemma<"de", "Lexeme", "PRON"> = {
	unitKind: "Lemma",
	language: "de",
	family: "Lexeme",
	kind: "PRON",
	canonicalForm: "er",
	coreFeatures: {
		case: "Nom",
		gender: "Masc",
		number: "Sing",
		person: "3",
		polite: null,
		poss: null,
		pronType: "Prs",
	},
};

const schweizSurface: Dumling.Surface<"de", "Lexeme", "PROPN"> = {
	unitKind: "Surface",
	language: "de",
	lemma: {
		unitKind: "Lemma",
		language: "de",
		family: "Lexeme",
		kind: "PROPN",
		canonicalForm: "Schweiz",
		coreFeatures: {
			article: "Definite",
			gender: "Fem",
		},
	},
	normalizedSurface: "Schweiz",
	spelling: { kind: "Canonical" },
	surfaceFeatures: null,
	inflectionalFeatures: { case: "Dat", gender: "Fem", number: "Sing" },
};

describe("AuthoredCatalogPort & idempotent Convex sync (#1385)", () => {
	test("syncAuthoredCatalog is idempotent by content hash and supports force re-sync", async () => {
		const t = createTestConvex();
		const first = await t.action(
			internal.authoredCatalogSync.syncAuthoredCatalog,
			{},
		);
		expect(first.synced).toBe(true);
		expect(first.counts.readings).toBeGreaterThan(500);
		expect(first.counts.fusions).toBeGreaterThan(30);
		expect(first.counts.shorthands).toBeGreaterThan(30);
		expect(first.counts.components).toBeGreaterThan(10);
		expect(first.counts.alternatives).toBeGreaterThan(30);

		const second = await t.action(
			internal.authoredCatalogSync.syncAuthoredCatalog,
			{},
		);
		expect(second.synced).toBe(false);
		expect(second.contentHash).toBe(first.contentHash);

		const forced = await t.action(
			internal.authoredCatalogSync.syncAuthoredCatalog,
			{ force: true },
		);
		expect(forced.synced).toBe(true);
		expect(forced.contentHash).toBe(first.contentHash);
	});

	test("convexAuthoredCatalogPort matches inMemoryAuthoredCatalogPort across all port methods", async () => {
		const t = createTestConvex();
		await t.action(internal.authoredCatalogSync.syncAuthoredCatalog, {});
		const mem = inMemoryAuthoredCatalogPort();

		const derCell = germanArticleCell(
			{ attested: "der", orthography: "Standard" },
			{ case: "Nom", number: "Sing", gender: "Masc" },
		);
		if (!derCell) throw new Error("Expected reviewed der cell");
		const derComponent = authoredComponent(derCell);

		const imFusion = {
			spelling: "im",
			components: [
				{ span: "i", surface: "in" },
				{ span: "m", surface: "dem" },
			],
		};
		const nlFusion = {
			spelling: "zo'n",
			components: [
				{ span: "zo", surface: "zo" },
				{ span: "'n", surface: "een" },
			],
		};

		const [
			dbHasReading,
			memHasReading,
			dbReading,
			memReading,
			dbArticle,
			memArticle,
			dbDeFusion,
			memDeFusion,
			dbNlFusion,
			memNlFusion,
			dbClosedDet,
			memClosedDet,
			dbOpenNoun,
			memOpenNoun,
			dbComponent,
			memComponent,
			dbAlts,
			memAlts,
			dbAltSummaries,
			memAltSummaries,
		] = await t.run(async (ctx) => {
			const db = convexAuthoredCatalogPort(ctx);
			return Promise.all([
				db.hasAuthoredReading(derComponent.reading),
				mem.hasAuthoredReading(derComponent.reading),
				db.authoredReading(derComponent.reading),
				mem.authoredReading(derComponent.reading),
				db.selectAuthoredArticle(derComponent.reading),
				mem.selectAuthoredArticle(derComponent.reading),
				db.fusionOneLiner("de", imFusion),
				mem.fusionOneLiner("de", imFusion),
				db.fusionOneLiner("nl", nlFusion),
				mem.fusionOneLiner("nl", nlFusion),
				db.closedRoute({
					language: "de",
					family: "Lexeme",
					kind: "DET",
				}),
				mem.closedRoute({
					language: "de",
					family: "Lexeme",
					kind: "DET",
				}),
				db.closedRoute({
					language: "de",
					family: "Lexeme",
					kind: "NOUN",
				}),
				mem.closedRoute({
					language: "de",
					family: "Lexeme",
					kind: "NOUN",
				}),
				db.deriveGrammaticalComponent(schweizSurface),
				mem.deriveGrammaticalComponent(schweizSurface),
				db.reviewedAlternatives(deErLemma),
				mem.reviewedAlternatives(deErLemma),
				db.reviewedAlternativeSummaries(deErLemma),
				mem.reviewedAlternativeSummaries(deErLemma),
			]);
		});

		expect(dbHasReading).toBe(true);
		expect(dbHasReading).toBe(memHasReading);
		expect(dbReading).toEqual(memReading);
		expect(dbArticle).toEqual(memArticle);
		expect(dbDeFusion).toBe(memDeFusion);
		expect(dbDeFusion).toBe(
			germanFusions.find((f) => f.form === "im")?.oneLiner ?? "",
		);
		expect(dbNlFusion).toBe(memNlFusion);
		expect(dbNlFusion).toContain("zo + een");
		expect(dbClosedDet).toBe(memClosedDet);
		expect(dbClosedDet).toBe(true);
		expect(dbOpenNoun).toBe(memOpenNoun);
		expect(dbOpenNoun).toBe(false);
		expect(dbComponent).toEqual(memComponent);
		expect(dbAlts).toEqual(memAlts);
		expect(dbAlts.length).toBeGreaterThan(0);
		expect(dbAltSummaries).toEqual(memAltSummaries);
		expect(dbAltSummaries.length).toBe(dbAlts.length);

		const shorthandChecks = [
			["de", "'ne", "'ne = eine"],
			["de", "’ne", "'ne = eine"],
			["de", "'s", "'s = es / das"],
			["de", "z.B.", "z.B. = zum Beispiel"],
			["de", "bzw.", "bzw. = beziehungsweise"],
			["nl", "'t", "'t = het"],
		] as const;
		await t.run(async (ctx) => {
			const db = convexAuthoredCatalogPort(ctx);
			for (const [lang, text, expectedFormula] of shorthandChecks) {
				const [dbRes, memRes] = await Promise.all([
					db.shorthandExpansion(lang, text),
					mem.shorthandExpansion(lang, text),
				]);
				expect(dbRes).toEqual(memRes);
				expect(dbRes?.formula).toBe(expectedFormula);
			}
			expect(await db.shorthandExpansion("de", "unbekannt")).toBeNull();
			expect(await mem.shorthandExpansion("de", "unbekannt")).toBeNull();

			// Morpheme catalog parity: DE + NL counts, kind-scoped non-collision, allomorphs, multi-sense, parts.
			const [
				dbDeMorphemes,
				memDeMorphemes,
				dbNlMorphemes,
				memNlMorphemes,
			] = await Promise.all([
				db.morphemesForLanguage("de"),
				mem.morphemesForLanguage("de"),
				db.morphemesForLanguage("nl"),
				mem.morphemesForLanguage("nl"),
			]);
			expect(dbDeMorphemes.length).toBeGreaterThanOrEqual(200);
			expect(dbDeMorphemes).toEqual(memDeMorphemes);
			expect(dbNlMorphemes.length).toBe(52);
			expect(dbNlMorphemes).toEqual(memNlMorphemes);

			const morphemeLookups = [
				["de", "Prefix", "er-", "de:Prefix:er-"],
				["de", "Suffix", "-er", "de:Suffix:-er"],
				["de", "Interfix", "-er-", "de:Interfix:-er-"],
				["de", "Prefix", "e-", "de:Prefix:e-"],
				["de", "Ending", "-e", "de:Ending:-e"],
				["de", "Interfix", "-e-", "de:Interfix:-e-"],
				["de", "Ending", "-en", "de:Ending:-en"],
				["de", "Interfix", "-en-", "de:Interfix:-en-"],
				["de", "Suffix", "-s", "de:Suffix:-s"],
				["de", "Interfix", "-s-", "de:Interfix:-s-"],
				["de", "Ending", "∅", "de:Ending:∅"],
				// Allomorph lookups resolve to canonical entry within the same kind
				["de", "Suffix", "-keit", "de:Suffix:-heit"],
				["de", "Suffix", "-igkeit", "de:Suffix:-heit"],
				["de", "Ending", "-n", "de:Ending:-en"],
				["nl", "Suffix", "-tje", "nl:Suffix:-je"],
				["nl", "Suffix", "-etje", "nl:Suffix:-je"],
				["nl", "Suffix", "-pje", "nl:Suffix:-je"],
				["nl", "Suffix", "-kje", "nl:Suffix:-je"],
				["nl", "Ending", "-n", "nl:Ending:-en"],
			] as const;

			for (const [lang, kind, form, expectedKey] of morphemeLookups) {
				const [dbRes, memRes] = await Promise.all([
					db.morphemeByKindAndForm(lang, kind, form),
					mem.morphemeByKindAndForm(lang, kind, form),
				]);
				expect(dbRes, `${lang}:${kind}:${form}`).toEqual(memRes);
				expect(dbRes?.morphemeKey, `${lang}:${kind}:${form}`).toBe(
					expectedKey,
				);
			}

			// Multi-sense, parts, and showFormations metadata round-trip cleanly.
			const deErSuffix = await db.morphemeByKindAndForm(
				"de",
				"Suffix",
				"-er",
			);
			expect(deErSuffix?.senses.length).toBe(2);
			const deHinaus = await db.morphemeByKindAndForm(
				"de",
				"Prefix",
				"hinaus-",
			);
			expect(deHinaus?.parts).toEqual([
				{ kind: "Prefix", canonicalForm: "hin-" },
				{ kind: "Prefix", canonicalForm: "aus-" },
			]);
			const deEndingEn = await db.morphemeByKindAndForm(
				"de",
				"Ending",
				"-en",
			);
			expect(deEndingEn?.showFormations).toBe(false);
			const deInterfixEn = await db.morphemeByKindAndForm(
				"de",
				"Interfix",
				"-en-",
			);
			expect(deInterfixEn?.showFormations).toBe(true);
			// Wrong kind never leaks across boundaries.
			expect(
				await db.morphemeByKindAndForm("de", "Prefix", "-er-"),
			).toBeNull();
			expect(
				await mem.morphemeByKindAndForm("de", "Prefix", "-er-"),
			).toBeNull();

			// Guide Morpheme Bands parity (ADR 0061).
			for (const guideId of [
				"de/gender",
				"de/separable-verbs",
				"de/participles",
				"de/n-deklination",
				"nl/gender",
				"nl/separable-verbs",
				"nl/voltooid-deelwoord",
			]) {
				const [dbBands, memBands] = await Promise.all([
					db.guideMorphemeBandsForGuide(guideId),
					mem.guideMorphemeBandsForGuide(guideId),
				]);
				expect(dbBands.length, guideId).toBeGreaterThan(0);
				expect(dbBands, guideId).toEqual(memBands);
			}
		});
	});
});
