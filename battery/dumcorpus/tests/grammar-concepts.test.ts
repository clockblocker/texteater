import { describe, expect, test } from "bun:test";
import {
	extractEncounterFacets,
	isGuideExplainLinkable,
	MAX_ENCOUNTER_FACETS_PER_ENCOUNTER,
	projectSurfaceAnchorStrip,
	resolveGrammarConcepts,
} from "../src/grammar-concepts/index.js";
import { authoredGuides, guidesForLanguage } from "../src/guides/registry.js";

describe("Grammar Reference Graph runtime helpers (ADR 0060)", () => {
	const knownGuideIds = new Set(authoredGuides.map((g) => g.id));
	const knownFacets = new Set(
		authoredGuides.flatMap((g) => g.encounterFacets ?? []),
	);

	test("German declined adjective resolves case and ONE adj-declension chip (never Noun Plurals or faked Weak/Strong)", () => {
		const chips = resolveGrammarConcepts({
			language: "de",
			family: "Lexeme",
			kind: "ADJ",
			canonicalForm: "unterschiedlich",
			surface: { normalizedSurface: "unterschiedlichen" },
			inflectionalFeatures: { case: "Dat", number: "Plur" },
		});
		const ids = chips.map((c) => c.guideId);
		expect(ids).toContain("de/case-dat");
		expect(ids).not.toContain("de/plural");
		expect(ids).toContain("de/adj-declension");
		expect(ids.filter((id) => id.includes("adj-declension")).length).toBe(
			1,
		);
		for (const id of ids) expect(knownGuideIds.has(id)).toBe(true);

		const adjFacets = extractEncounterFacets({
			language: "de",
			family: "Lexeme",
			kind: "ADJ",
			canonicalForm: "unterschiedlich",
			surface: { normalizedSurface: "unterschiedlichen" },
			inflectionalFeatures: { case: "Dat", number: "Plur" },
		});
		expect(adjFacets.map((f) => f.facetKey)).not.toContain(
			"de:number:plur",
		);
	});

	test("German plural concept and facet fire only on NOUN, never on ADJ/DET/PRON", () => {
		const nounPlural = {
			language: "de",
			family: "Lexeme",
			kind: "NOUN",
			canonicalForm: "Buch",
			coreFeatures: { gender: "Neut" },
			surface: { normalizedSurface: "Bücher" },
			inflectionalFeatures: { case: "Nom", number: "Plur" },
		};
		expect(
			resolveGrammarConcepts(nounPlural).map((c) => c.guideId),
		).toContain("de/plural");
		expect(
			extractEncounterFacets(nounPlural).map((f) => f.facetKey),
		).toContain("de:number:plur");

		for (const kind of ["ADJ", "DET", "PRON"] as const) {
			const input = {
				language: "de",
				family: "Lexeme",
				kind,
				canonicalForm: "die",
				surface: { normalizedSurface: "die" },
				inflectionalFeatures: { case: "Nom", number: "Plur" },
			};
			expect(
				resolveGrammarConcepts(input).map((c) => c.guideId),
			).not.toContain("de/plural");
			expect(
				extractEncounterFacets(input).map((f) => f.facetKey),
			).not.toContain("de:number:plur");
		}
	});

	test("German semantic guards: ß/ss-only historical spelling, no disjunctive case explosion, and no valency case leak onto Surface/Attestation", () => {
		// Non-ß/ss historical spelling like Thür must NOT trigger de/historical-spelling-ss
		const thuer = {
			language: "de",
			family: "Lexeme",
			kind: "NOUN",
			canonicalForm: "Tür",
			surface: {
				normalizedSurface: "Thür",
				spelling: {
					kind: "Variant" as const,
					variantTags: ["Historical"],
				},
			},
		};
		expect(
			resolveGrammarConcepts(thuer).map((c) => c.guideId),
		).not.toContain("de/historical-spelling-ss");
		expect(
			extractEncounterFacets(thuer).map((f) => f.facetKey),
		).not.toContain("de:orthography:historical-ss");

		// Genuine ß/ss historical spelling like daß DOES trigger de/historical-spelling-ss
		const dass = {
			language: "de",
			family: "Lexeme",
			kind: "SCONJ",
			canonicalForm: "dass",
			surface: {
				normalizedSurface: "daß",
				spelling: {
					kind: "Variant" as const,
					variantTags: ["Historical"],
				},
			},
		};
		expect(resolveGrammarConcepts(dass).map((c) => c.guideId)).toContain(
			"de/historical-spelling-ss",
		);
		expect(extractEncounterFacets(dass).map((f) => f.facetKey)).toContain(
			"de:orthography:historical-ss",
		);

		// Disjunctive OR case array must NOT emit multiple simultaneous case chips
		const syncreticFem = resolveGrammarConcepts({
			language: "de",
			family: "Lexeme",
			kind: "NOUN",
			canonicalForm: "Frau",
			coreFeatures: { gender: "Fem" },
			surface: { normalizedSurface: "Frau" },
			inflectionalFeatures: {
				case: ["Nom", "Acc", "Dat", "Gen"],
				number: "Sing",
			},
		});
		expect(syncreticFem.some((c) => c.guideId.startsWith("de/case-"))).toBe(
			false,
		);

		// Verb valency cases must NOT leak onto Surface/Attestation chips (belong in Reading Valency block)
		const verbSurfaceChips = resolveGrammarConcepts({
			language: "de",
			family: "Lexeme",
			kind: "VERB",
			canonicalForm: "anrufen",
			coreFeatures: { hasSepPrefix: true },
			surface: { normalizedSurface: "rief" },
			inflectionalFeatures: { tense: "Past", mood: "Ind" },
			valency: [[{ kind: "NP", governedCase: "Acc" }]],
		});
		expect(verbSurfaceChips.map((c) => c.guideId)).not.toContain(
			"de/case-acc",
		);
		expect(verbSurfaceChips.map((c) => c.guideId)).toContain(
			"de/tense-praeteritum",
		);
	});

	test("German strong past verb ('ging') resolves Präteritum + strong-verbs and suppresses plain Fin/Ind defaults", () => {
		const pastChips = resolveGrammarConcepts({
			language: "de",
			family: "Lexeme",
			kind: "VERB",
			canonicalForm: "gehen",
			surface: { normalizedSurface: "ging" },
			inflectionalFeatures: {
				verbForm: "Fin",
				mood: "Ind",
				tense: "Past",
				person: "3",
				number: "Sing",
			},
		});
		expect(pastChips.map((c) => c.guideId)).toEqual([
			"de/tense-praeteritum",
			"de/strong-verbs",
		]);

		// Plain present indicative finite verb should emit zero routine tense/mood chips
		const plainPres = resolveGrammarConcepts({
			language: "de",
			family: "Lexeme",
			kind: "VERB",
			canonicalForm: "machen",
			surface: { normalizedSurface: "macht" },
			inflectionalFeatures: {
				verbForm: "Fin",
				mood: "Ind",
				tense: "Pres",
				person: "3",
				number: "Sing",
			},
		});
		expect(plainPres).toEqual([]);
	});

	test("German verbal forms, fusions, n-Deklination, Reading metadata, and Valency resolve valid guide IDs", () => {
		const scenarios = [
			{
				language: "de",
				kind: "VERB",
				canonicalForm: "kommen",
				surface: { normalizedSurface: "käme" },
				inflectionalFeatures: { mood: "Sub", tense: "Past" },
				expectIds: ["de/konjunktiv-2", "de/strong-verbs"],
			},
			{
				language: "de",
				kind: "VERB",
				canonicalForm: "sein",
				surface: { normalizedSurface: "sei" },
				inflectionalFeatures: { mood: "Sub", tense: "Pres" },
				expectIds: ["de/konjunktiv-1"],
			},
			{
				language: "de",
				kind: "VERB",
				canonicalForm: "anrufen",
				coreFeatures: { hasSepPrefix: true },
				valency: [[{ kind: "NP", governedCase: "Acc" }]],
				expectIds: ["de/separable-verbs", "de/case-acc"],
			},
			{
				language: "de",
				kind: "VERB",
				canonicalForm: "aufstehen",
				coreFeatures: { hasSepPrefix: "auf" },
				readingMeta: { hasParticipialAdjectives: true },
				expectIds: ["de/separable-verbs", "de/participles"],
			},
			{
				language: "de",
				kind: "NOUN",
				canonicalForm: "Mensch",
				coreFeatures: { gender: "Masc" },
				surface: { normalizedSurface: "Menschen" },
				inflectionalFeatures: { case: "Acc", number: "Sing" },
				expectIds: ["de/case-acc", "de/n-deklination", "de/gender"],
			},
			{
				language: "de",
				kind: "ADP",
				canonicalForm: "in",
				readingMeta: {
					isTwoWayAdp: true,
					adpAllowedCases: ["Acc", "Dat"],
				},
				attestation: {
					fusions: [
						{
							spelling: "im",
							components: [
								{ span: "i", surface: "in" },
								{ span: "m", surface: "dem" },
							],
						},
					],
				},
				expectIds: [
					"de/preposition-article-fusions",
					"de/wechselpraepositionen",
					"de/case-acc",
					"de/case-dat",
				],
			},
			{
				language: "de",
				kind: "ADV",
				canonicalForm: "worauf",
				expectIds: ["de/da-wo-compounds"],
			},
			{
				language: "de",
				kind: "PRON",
				canonicalForm: "der",
				coreFeatures: { pronType: "Rel" },
				inflectionalFeatures: { case: "Dat", number: "Plur" },
				expectIds: ["de/case-dat", "de/relative-pronouns"],
			},
		];

		for (const scenario of scenarios) {
			const chips = resolveGrammarConcepts(scenario);
			const ids = chips.map((c) => c.guideId);
			for (const expectedId of scenario.expectIds) {
				expect(ids).toContain(expectedId);
				expect(knownGuideIds.has(expectedId)).toBe(true);
			}
		}
	});

	test("extractEncounterFacets excludes ADR 0049 OR arrays & PRON.syncretic, marks salience, and caps <= 8", () => {
		// Disjunctive OR array excluded at write time
		const disjunctive = extractEncounterFacets({
			language: "de",
			kind: "NOUN",
			canonicalForm: "Frau",
			coreFeatures: { gender: "Fem" },
			surface: { normalizedSurface: "Frau" },
			inflectionalFeatures: {
				case: ["Nom", "Acc", "Dat", "Gen"],
				number: "Sing",
			},
		});
		expect(disjunctive.some((f) => f.facetKey.startsWith("de:case:"))).toBe(
			false,
		);

		// PRON.syncretic excluded at write time (both legacy core flag and ADR 0046 top-level list)
		const syncretic = extractEncounterFacets({
			language: "de",
			kind: "PRON",
			canonicalForm: "sie",
			coreFeatures: { pronType: "Prs", syncretic: true },
			surface: { normalizedSurface: "sie" },
			inflectionalFeatures: { case: "Acc", number: "Sing" },
		});
		expect(syncretic).toEqual([]);

		const lemmaSyncretism = extractEncounterFacets({
			language: "de",
			kind: "PRON",
			canonicalForm: "einem",
			syncretic: ["gender"],
			coreFeatures: {
				case: "Dat",
				number: "Sing",
				gender: null,
				pronType: "Ind",
			},
			surface: { normalizedSurface: "einem" },
			inflectionalFeatures: null,
		});
		expect(lemmaSyncretism).toEqual([]);

		const surfaceSyncretism = extractEncounterFacets({
			language: "de",
			kind: "PRON",
			canonicalForm: "jeder",
			coreFeatures: { pronType: "Tot" },
			surface: { normalizedSurface: "jedem", syncretic: ["gender"] },
			inflectionalFeatures: { case: "Dat", number: "Sing", gender: null },
		});
		expect(surfaceSyncretism).toEqual([]);

		// Salient masculine singular accusative vs non-salient neuter accusative
		const mascAcc = extractEncounterFacets({
			language: "de",
			kind: "DET",
			canonicalForm: "der",
			coreFeatures: { pronType: "Art" },
			surface: { normalizedSurface: "den" },
			inflectionalFeatures: {
				case: "Acc",
				gender: "Masc",
				number: "Sing",
			},
		});
		expect(mascAcc.find((f) => f.facetKey === "de:case:acc")?.salient).toBe(
			true,
		);

		const neutAcc = extractEncounterFacets({
			language: "de",
			kind: "DET",
			canonicalForm: "der",
			coreFeatures: { pronType: "Art" },
			surface: { normalizedSurface: "das" },
			inflectionalFeatures: {
				case: "Acc",
				gender: "Neut",
				number: "Sing",
			},
		});
		expect(neutAcc.find((f) => f.facetKey === "de:case:acc")?.salient).toBe(
			false,
		);

		// Every emitted facet maps to at least one guide's encounterFacets, and <= 8 cap holds
		const dense = extractEncounterFacets({
			language: "de",
			kind: "VERB",
			canonicalForm: "anrufen",
			coreFeatures: { hasSepPrefix: true },
			surface: {
				normalizedSurface: "rief",
				spelling: { kind: "Variant", variantTags: ["Historical"] },
			},
			inflectionalFeatures: {
				tense: "Past",
				mood: "Ind",
				passive: "Process",
				expletive: "Subject",
			},
			valency: [[{ kind: "Reflexive" }]],
		});
		expect(dense.length).toBeLessThanOrEqual(
			MAX_ENCOUNTER_FACETS_PER_ENCOUNTER,
		);
		for (const item of dense) {
			expect(knownFacets.has(item.facetKey)).toBe(true);
		}
	});

	test("projectSurfaceAnchorStrip produces suffix diff, stem change, and met siblings", () => {
		const adj = projectSurfaceAnchorStrip({
			language: "de",
			kind: "ADJ",
			canonicalForm: "unterschiedlich",
			normalizedSurface: "unterschiedlichen",
			siblingSurfaces: [
				{
					surfaceKey: "de:unterschiedliche",
					normalizedSurface: "unterschiedliche",
				},
				{
					surfaceKey: "de:unterschiedlichen",
					normalizedSurface: "unterschiedlichen",
				},
			],
		});
		expect(adj).toEqual({
			baseForm: "unterschiedlich",
			currentForm: "unterschiedlichen",
			stemDiff: { stem: "unterschiedlich", ending: "en" },
			siblingSurfaces: [
				{
					surfaceKey: "de:unterschiedliche",
					normalizedSurface: "unterschiedliche",
				},
			],
		});

		const strongVerb = projectSurfaceAnchorStrip({
			language: "de",
			kind: "VERB",
			canonicalForm: "gehen",
			normalizedSurface: "ging",
		});
		expect(strongVerb).toEqual({
			baseForm: "gehen",
			currentForm: "ging",
			isStemChange: true,
		});
	});

	test("isGuideExplainLinkable excludes Category hubs and 0-beat stubs while keeping full guides", () => {
		const deGuides = guidesForLanguage("de");
		const catCase = deGuides.find((g) => g.id === "de/cat-case");
		const caseAcc = deGuides.find((g) => g.id === "de/case-acc");
		expect(catCase).toBeDefined();
		expect(caseAcc).toBeDefined();
		if (catCase) expect(isGuideExplainLinkable(catCase)).toBe(false);
		if (caseAcc) expect(isGuideExplainLinkable(caseAcc)).toBe(true);
	});

	test("de/correlates chips and de:syntax:correlate facets fire on es 👉 and correlated Clause valency, never on bare darauf", () => {
		const esCorrelate = {
			language: "de",
			family: "Lexeme",
			kind: "PRON",
			canonicalForm: "es",
			coreFeatures: { pronType: "Prs", case: "Nom", number: "Sing" },
			readingMeta: { emojiDescription: "👉" },
		};
		const esChips = resolveGrammarConcepts(esCorrelate);
		expect(esChips).toContainEqual({
			guideId: "de/correlates",
			reason: "core",
			facetKey: "de:syntax:correlate",
		});
		expect(esChips.map((c) => c.guideId)).not.toContain(
			"de/personal-pronouns",
		);
		const esFacets = extractEncounterFacets(esCorrelate);
		expect(esFacets).toContainEqual({
			facetKey: "de:syntax:correlate",
			salient: true,
		});

		const correlatedVerb = {
			language: "de",
			family: "Locution",
			kind: "VERB",
			canonicalForm: "gefasst machen",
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
		};
		expect(resolveGrammarConcepts(correlatedVerb)).toContainEqual({
			guideId: "de/correlates",
			reason: "valency",
			facetKey: "de:syntax:correlate",
		});
		expect(extractEncounterFacets(correlatedVerb)).toContainEqual({
			facetKey: "de:syntax:correlate",
			salient: true,
		});

		const bareDarauf = {
			language: "de",
			family: "Lexeme",
			kind: "ADV",
			canonicalForm: "darauf",
			readingMeta: { emojiDescription: "🔝" },
		};
		expect(
			resolveGrammarConcepts(bareDarauf).map((c) => c.guideId),
		).toEqual(["de/da-wo-compounds"]);
		expect(
			extractEncounterFacets(bareDarauf).map((f) => f.facetKey),
		).not.toContain("de:syntax:correlate");
	});
});
