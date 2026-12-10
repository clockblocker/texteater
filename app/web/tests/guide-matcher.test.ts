import { describe, expect, test } from "bun:test";
import { inMemoryAuthoredCatalogPort } from "../server/inMemoryAuthoredCatalog";
import { matchGuides, resolveGuideCopy } from "../shared/guide-matcher";
import { extractGuideTriggerKeys } from "../shared/guide-triggers";
import type { GuideCandidateInput } from "../shared/guide-types";

const catalog = inMemoryAuthoredCatalogPort();

async function runMatch(input: GuideCandidateInput) {
	const keys = extractGuideTriggerKeys(input);
	const triggers = (
		await Promise.all(keys.map((key) => catalog.guideTriggersByKey(key)))
	).flat();
	const ids = [...new Set(triggers.map((t) => t.guideId))];
	const guides = await Promise.all(ids.map((id) => catalog.guideById(id)));
	const byId = new Map(
		guides
			.filter((g): g is NonNullable<typeof g> => g !== null)
			.map((g) => [g.id, g] as const),
	);
	return matchGuides(input, triggers, byId);
}

describe("Isolate-safe Authored Guide matcher & 5 Click-1 invariants (#1417)", () => {
	test("Click-1 Invariant #1 & #4: 'es gab' matches de/es-gibt via active Deck Surface at t=0.4s and supersedes de/subject-expletive-es", async () => {
		const matched = await runMatch({
			noteScope: "Reading",
			language: "de",
			explanationLanguage: "en",
			reading: { emojiDescription: "🌍" },
			lemma: {
				family: "Lexeme",
				kind: "VERB",
				canonicalForm: "geben",
				coreFeatures: { hasSepPrefix: null },
			},
			// Active Deck Surface carries expletive: "Subject", while Knowledge valency is still absent!
			surface: {
				normalizedSurface: "es gab",
				spelling: { kind: "Canonical" },
				inflectionalFeatures: {
					verbForm: "Fin",
					mood: "Ind",
					tense: "Past",
					person: "3",
					number: "Sing",
					expletive: "Subject",
				},
			},
			valency: undefined,
		});

		expect(matched.map((m) => m.guide.id)).toEqual(["de/es-gibt"]);
		const first = matched[0];
		expect(first?.surfaceOnFront).toBe(true);
		if (!first) return;
		const enCopy = resolveGuideCopy(first.guide, "en");
		expect(enCopy.locale).toBe("en");
		expect(enCopy.copy.title).toContain("es gibt");
		const ruCopy = resolveGuideCopy(first.guide, "ru");
		expect(ruCopy.locale).toBe("ru");
		expect(ruCopy.copy.oneLiner).toContain("Akkusativ");
	});

	test("Click-1 Invariant #3 (3-valued lacksComplement): personal 'geben' with empty/absent valency NEVER false-triggers de/es-gibt", async () => {
		const matched = await runMatch({
			noteScope: "Reading",
			language: "de",
			explanationLanguage: "en",
			reading: { emojiDescription: "🎁" },
			lemma: {
				family: "Lexeme",
				kind: "VERB",
				canonicalForm: "geben",
				coreFeatures: { hasSepPrefix: null },
			},
			valency: [],
		});
		expect(matched).toEqual([]);
	});

	test("Click-1 Invariant #2: valencyEvidence triggers de/es-geht-um and de/sich-lassen before Knowledge loads", async () => {
		const esGehtUm = await runMatch({
			noteScope: "Reading",
			language: "de",
			explanationLanguage: "en",
			lemma: {
				family: "Lexeme",
				kind: "VERB",
				canonicalForm: "gehen",
				coreFeatures: { hasSepPrefix: null },
			},
			surface: {
				normalizedSurface: "es geht",
				inflectionalFeatures: { expletive: "Subject", verbForm: "Fin" },
			},
			attestation: {
				valencyEvidence: [
					{
						complement: {
							kind: "Preposition",
							governedCase: "Acc",
							preposition: { canonicalForm: "um" },
						},
						realizedCase: "Acc",
					},
				],
			},
		});
		expect(esGehtUm.map((m) => m.guide.id)).toEqual(["de/es-geht-um"]);

		const sichLassen = await runMatch({
			noteScope: "Reading",
			language: "de",
			explanationLanguage: "ru",
			lemma: {
				family: "Lexeme",
				kind: "VERB",
				canonicalForm: "lassen",
				coreFeatures: { hasSepPrefix: null },
			},
			attestation: {
				valencyEvidence: [{ complement: { kind: "Reflexive" } }],
			},
		});
		expect(sichLassen.map((m) => m.guide.id)).toEqual(["de/sich-lassen"]);
	});

	test("German auxiliaryEvidence and extraGuideTriggers match würde, haben/sein zu, sein am, Ersatzinfinitiv, two-way ADP, fusions, and historical spelling", async () => {
		const wuerde = await runMatch({
			noteScope: "Surface",
			language: "de",
			explanationLanguage: "en",
			lemma: { family: "Lexeme", kind: "VERB", canonicalForm: "kommen" },
			attestation: {
				auxiliaryEvidence: [
					{ canonicalForm: "werden", emojiDescription: "💭" },
				],
			},
		});
		expect(wuerde.map((m) => m.guide.id)).toEqual(["de/wuerde-konjunktiv"]);

		const habenZu = await runMatch({
			noteScope: "Surface",
			language: "de",
			explanationLanguage: "en",
			lemma: {
				family: "Lexeme",
				kind: "VERB",
				canonicalForm: "arbeiten",
			},
			attestation: {
				auxiliaryEvidence: [
					{ canonicalForm: "haben", emojiDescription: "📌" },
				],
			},
		});
		expect(habenZu.map((m) => m.guide.id)).toEqual(["de/haben-sein-zu"]);

		const seinAm = await runMatch({
			noteScope: "Surface",
			language: "de",
			explanationLanguage: "en",
			lemma: {
				family: "Lexeme",
				kind: "VERB",
				canonicalForm: "arbeiten",
			},
			attestation: {
				auxiliaryEvidence: [
					{ canonicalForm: "sein", emojiDescription: "⏳" },
				],
			},
		});
		expect(seinAm.map((m) => m.guide.id)).toEqual(["de/sein-am"]);

		const ersatz = await runMatch({
			noteScope: "Surface",
			language: "de",
			explanationLanguage: "en",
			lemma: { family: "Lexeme", kind: "VERB", canonicalForm: "können" },
			surface: {
				normalizedSurface: "habe kommen können",
				inflectionalFeatures: { perfect: "Yes", verbForm: "Fin" },
			},
		});
		expect(ersatz.map((m) => m.guide.id)).toEqual(["de/ersatzinfinitiv"]);

		const auf = await runMatch({
			noteScope: "Lemma",
			language: "de",
			explanationLanguage: "en",
			lemma: { family: "Lexeme", kind: "ADP", canonicalForm: "auf" },
		});
		expect(auf.map((m) => m.guide.id)).toEqual([
			"de/wechselpraepositionen",
		]);

		const haste = await runMatch({
			noteScope: "Attestation",
			language: "de",
			explanationLanguage: "en",
			lemma: { family: "Lexeme", kind: "VERB", canonicalForm: "haben" },
			attestation: {
				fusions: [
					{
						spelling: "haste",
						components: [
							{ span: "hast", surface: "hast" },
							{ span: "e", surface: "du" },
						],
					},
				],
			},
		});
		expect(haste.map((m) => m.guide.id)).toEqual(["de/du-fusions"]);

		const historical = await runMatch({
			noteScope: "Surface",
			language: "de",
			explanationLanguage: "en",
			lemma: { family: "Lexeme", kind: "SCONJ", canonicalForm: "dass" },
			surface: {
				normalizedSurface: "daß",
				spelling: { kind: "Variant", variantTags: ["Historical"] },
			},
		});
		expect(historical.map((m) => m.guide.id)).toEqual([
			"de/historical-spelling-ss",
		]);
	});

	test("de/correlates triggers on es 👉 and correlated Clause valency, stays silent on bare darauf, and ranks High (en) vs Low (ru)", async () => {
		const esCorrelate = await runMatch({
			noteScope: "Reading",
			language: "de",
			explanationLanguage: "en",
			reading: { emojiDescription: "👉" },
			lemma: {
				family: "Lexeme",
				kind: "PRON",
				canonicalForm: "es",
				coreFeatures: { pronType: "Prs" },
			},
		});
		expect(esCorrelate.map((m) => m.guide.id)).toEqual(["de/correlates"]);
		expect(esCorrelate[0]?.surfaceOnFront).toBe(true);
		expect(esCorrelate[0]?.guide.priorityByL1).toEqual({
			en: "High",
			ru: "Low",
		});

		const correlatedVerb = await runMatch({
			noteScope: "Reading",
			language: "de",
			explanationLanguage: "en",
			reading: { emojiDescription: "🪞⚠" },
			lemma: {
				family: "Locution",
				kind: "VERB",
				canonicalForm: "gefasst machen",
			},
			valency: [
				[
					{ kind: "Case", governedCase: "Nom" },
					{ kind: "Reflexive", governedCase: "Acc" },
					{
						kind: "Clause",
						preposition: { canonicalForm: "auf" },
					},
				],
			],
		});
		expect(correlatedVerb.map((m) => m.guide.id)).toContain(
			"de/correlates",
		);
		expect(
			correlatedVerb.find((m) => m.guide.id === "de/correlates")
				?.surfaceOnFront,
		).toBe(true);

		// Bare `darauf` (ADV 🔝) must NEVER proactively banner de/correlates.
		const bareDarauf = await runMatch({
			noteScope: "Reading",
			language: "de",
			explanationLanguage: "en",
			reading: { emojiDescription: "🔝" },
			lemma: {
				family: "Lexeme",
				kind: "ADV",
				canonicalForm: "darauf",
				coreFeatures: { comparable: null },
			},
		});
		expect(bareDarauf).toEqual([]);

		// L1 priority ranking: de/correlates (High en, Low ru) vs de/lexical-reflexive-sich (Normal en/ru).
		const rankedEn = await runMatch({
			noteScope: "Reading",
			language: "de",
			explanationLanguage: "en",
			reading: { emojiDescription: "🪞😊" },
			lemma: {
				family: "Lexeme",
				kind: "VERB",
				canonicalForm: "freuen",
			},
			valency: [
				[
					{ kind: "Case", governedCase: "Nom" },
					{ kind: "Reflexive", governedCase: "Acc" },
					{
						kind: "Clause",
						preposition: { canonicalForm: "auf" },
					},
				],
			],
		});
		const rankedRu = await runMatch({
			noteScope: "Reading",
			language: "de",
			explanationLanguage: "ru",
			reading: { emojiDescription: "🪞😊" },
			lemma: {
				family: "Lexeme",
				kind: "VERB",
				canonicalForm: "freuen",
			},
			valency: [
				[
					{ kind: "Case", governedCase: "Nom" },
					{ kind: "Reflexive", governedCase: "Acc" },
					{
						kind: "Clause",
						preposition: { canonicalForm: "auf" },
					},
				],
			],
		});
		expect(rankedEn[0]?.guide.id).toBe("de/correlates");
		expect(rankedRu.map((m) => m.guide.id)).toContain("de/correlates");
		expect(rankedRu.at(-1)?.guide.id).toBe("de/correlates");
	});
});
