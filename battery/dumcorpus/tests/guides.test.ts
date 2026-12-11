import { describe, expect, test } from "bun:test";
import { compileAuthoredGuide } from "../src/guides/compile.js";
import {
	compileGuideExample,
	compileTargetTokens,
	stripArabicDiacritics,
} from "../src/guides/example-dsl.js";
import { authoredGuides, guidesForLanguage } from "../src/guides/registry.js";
import {
	checkRussianTokens,
	MAX_GUIDE_CHIP_LABEL_LENGTH,
	MAX_GUIDE_ONE_LINER_LENGTH,
	MAX_REFERENCE_TABLE_COLUMNS,
	MAX_USAGE_TIP_LENGTH,
	validateGuideCatalog,
} from "../src/guides/validate.js";
import {
	allMorphemeCatalogEntries,
	authoredMembers,
} from "../src/inventories.js";

describe("Authored Guides catalog & CI gates (ADR 0058 + ADR 0060)", () => {
	test("validateGuideCatalog passes with zero issues over all authored guides and members", () => {
		const deGuides = guidesForLanguage("de");
		expect(deGuides.length).toBeGreaterThanOrEqual(48);
		const categories = deGuides.filter(
			(guide) => guide.taxonomy?.role === "category",
		);
		expect(categories.length).toBe(7);
		const taxonomyNodes = deGuides.filter(
			(guide) => guide.taxonomy !== undefined,
		);
		expect(taxonomyNodes.length).toBeGreaterThanOrEqual(44);
		expect(
			validateGuideCatalog(
				authoredGuides,
				authoredMembers,
				allMorphemeCatalogEntries,
			),
		).toEqual([]);
	});

	test("every German guide has en and ru copy with <= 120-char oneLiners and clean compiled tokens", () => {
		const assertCleanTokens = (
			tokens: readonly { readonly text: string }[],
		) => {
			for (const token of tokens) {
				expect(token.text).not.toMatch(/==|~~|\^\^|\{[mfnc]:|\}/u);
			}
		};
		const assertLocalizedCopy = (
			hasAnchors: boolean,
			copy: (typeof authoredGuides)[number]["copy"]["en"] | undefined,
		) => {
			expect(copy).toBeDefined();
			if (!copy) return;
			expect(copy.oneLiner.length).toBeLessThanOrEqual(
				MAX_GUIDE_ONE_LINER_LENGTH,
			);
			if (hasAnchors) {
				expect(copy.beats.length).toBeGreaterThanOrEqual(1);
				expect(copy.examples.length).toBeGreaterThanOrEqual(1);
			}
			for (const example of copy.examples) {
				expect(example.tokens.length).toBeGreaterThan(0);
				assertCleanTokens(example.tokens);
			}
			for (const table of copy.tables ?? []) {
				expect(table.columns.length).toBeLessThanOrEqual(
					MAX_REFERENCE_TABLE_COLUMNS,
				);
				for (const cell of table.rows.flatMap((row) => row.cells)) {
					assertCleanTokens(cell.target?.tokens ?? []);
				}
			}
		};
		for (const guide of guidesForLanguage("de")) {
			const hasAnchors = guide.anchors.length > 0;
			assertLocalizedCopy(hasAnchors, guide.copy.en);
			assertLocalizedCopy(hasAnchors, guide.copy.ru);
			if (guide.taxonomy?.role === "feature") {
				for (const locale of ["en", "ru"] as const) {
					const chipLabel = guide.copy[locale]?.chipLabel;
					expect(chipLabel).toBeDefined();
					expect(chipLabel?.length ?? 0).toBeGreaterThan(0);
					expect(chipLabel?.length ?? 0).toBeLessThanOrEqual(
						MAX_GUIDE_CHIP_LABEL_LENGTH,
					);
				}
			}
		}
	});

	test("closed-class German AUX, es ⚪, sich 🪞, mal 🤏, and modal particles carry valid usageTips", () => {
		const tipped = authoredMembers.filter(
			(member) =>
				member.lemma.language === "de" && member.usageTip !== undefined,
		);
		expect(tipped.length).toBeGreaterThanOrEqual(58);
		for (const member of tipped) {
			expect(member.usageTip?.en.length).toBeLessThanOrEqual(
				MAX_USAGE_TIP_LENGTH,
			);
			expect(member.usageTip?.ru.length).toBeLessThanOrEqual(
				MAX_USAGE_TIP_LENGTH,
			);
		}
	});

	test("de/correlates guide and da(r)- / es 👉 usageTips pass catalog invariants while keeping da(r)- markerless", () => {
		const correlates = guidesForLanguage("de").find(
			(guide) => guide.id === "de/correlates",
		);
		expect(correlates).toBeDefined();
		expect(correlates?.priorityByL1).toEqual({ en: "High", ru: "Low" });
		expect(correlates?.anchors.map((anchor) => anchor.triggerKey)).toEqual([
			"reading:de:Lexeme:PRON:es:👉",
			"tag:de:valency:correlated-clause",
		]);
		expect(correlates?.encounterFacets).toEqual(["de:syntax:correlate"]);

		const daAdverbs = authoredMembers.filter(
			(member) =>
				member.lemma.language === "de" &&
				member.functionalFacets?.kind === "pronominalAdverb" &&
				member.functionalFacets.series === "da",
		);
		expect(daAdverbs.length).toBeGreaterThanOrEqual(15);
		for (const adverb of daAdverbs) {
			expect(adverb.seeGuideId).toBe("de/correlates");
			expect(adverb.usageTip?.en.length).toBeLessThanOrEqual(
				MAX_USAGE_TIP_LENGTH,
			);
			expect(adverb.usageTip?.ru.length).toBeLessThanOrEqual(
				MAX_USAGE_TIP_LENGTH,
			);
		}
		const darauf = daAdverbs.find(
			(member) => member.lemma.canonicalForm === "darauf",
		);
		expect(darauf?.reading.emojiDescription).toBe("🔝");

		const esCorrelates = authoredMembers.filter(
			(member) =>
				member.lemma.language === "de" &&
				member.lemma.kind === "PRON" &&
				member.lemma.canonicalForm === "es" &&
				member.reading.emojiDescription === "👉",
		);
		expect(esCorrelates).toHaveLength(2);
		for (const es of esCorrelates) {
			expect(es.seeGuideId).toBe("de/correlates");
			expect(es.usageTip).toBeDefined();
		}
	});

	test("de/gender declares masculine/feminine/neuter accumulatorBands and compiles gender highlight roles in EN and RU", () => {
		const gender = guidesForLanguage("de").find(
			(guide) => guide.id === "de/gender",
		);
		expect(gender).toBeDefined();
		expect(gender?.accumulatorBands?.map((band) => band.tone)).toEqual([
			"masculine",
			"feminine",
			"neuter",
		]);
		expect(gender?.copy.en.tables).toBeUndefined();
		for (const locale of ["en", "ru"] as const) {
			const copy = gender?.copy[locale];
			const roles = copy?.examples.flatMap((example) =>
				example.tokens.flatMap((token) => [
					...(token.role ? [token.role] : []),
					...(token.segments ?? []).flatMap((segment) =>
						segment.role ? [segment.role] : [],
					),
				]),
			);
			expect(roles).toContain("masculine");
			expect(roles).toContain("feminine");
			expect(roles).toContain("neuter");
			expect(roles).not.toContain("trigger");
		}
	});

	test("Dutch starter guides pass catalog invariants and declare accumulatorBands", () => {
		const nlGuides = guidesForLanguage("nl");
		expect(nlGuides.map((g) => g.id).sort()).toEqual([
			"nl/gender",
			"nl/separable-verbs",
			"nl/voltooid-deelwoord",
		]);
		for (const guide of nlGuides) {
			expect(guide.accumulatorBands?.length ?? 0).toBeGreaterThan(0);
			expect(guide.copy.en).toBeDefined();
			expect(guide.copy.ru).toBeDefined();
		}
	});
});

describe("Script-safe Example & ReferenceTable DSL compiler (ADR 0058 + ADR 0060)", () => {
	test("German compiles whole-word highlights and sub-word inflectional segments", () => {
		const compiled = compileGuideExample("de", {
			dsl: "==Es== ~~gibt~~ ein~~en~~ guten Grund.",
			gloss: "There is a good reason.",
		});
		expect(compiled.tokens[0]).toEqual({ text: "Es", role: "trigger" });
		expect(compiled.tokens[1]).toEqual({ text: "gibt", role: "effect" });
		expect(compiled.tokens[2]).toEqual({
			text: "einen",
			segments: [{ text: "ein" }, { text: "en", role: "effect" }],
		});
	});

	test("gloss-free compileTargetTokens handles dash placeholders and inline highlights", () => {
		expect(compileTargetTokens("de", "—").tokens).toEqual([{ text: "—" }]);
		expect(compileTargetTokens("de", "d==en== +~~n~~").tokens).toEqual([
			{
				text: "den",
				segments: [{ text: "d" }, { text: "en", role: "trigger" }],
			},
			{
				text: "+n",
				segments: [{ text: "+" }, { text: "n", role: "effect" }],
			},
		]);
	});

	test("Japanese fixes greedy-ruby on leading kana, supports | explicit base, and parses readingMark", () => {
		const leadingKana = compileTargetTokens("ja", "お水[みず]");
		expect(leadingKana.tokens).toEqual([
			{
				text: "お水",
				segments: [{ text: "お" }, { text: "水", reading: "みず" }],
			},
		]);

		const explicitBase = compileTargetTokens("ja", "お|兄さん[にいさん]");
		expect(explicitBase.tokens).toEqual([
			{
				text: "お兄さん",
				segments: [
					{ text: "お" },
					{ text: "兄さん", reading: "にいさん" },
				],
			},
		]);

		const rendaku = compileTargetTokens("ja", "三[さん]本[==ぼ==ん]");
		expect(rendaku.tokens).toEqual([
			{
				text: "三本",
				segments: [
					{ text: "三", reading: "さん" },
					{
						text: "本",
						reading: "ぼん",
						readingMark: { start: 0, end: 1, role: "trigger" },
					},
				],
			},
		]);

		const compiled = compileGuideExample("ja", {
			dsl: "食[た]べる ==こと== ができる",
			gloss: "can eat",
		});
		expect(compiled.tokens[0]).toEqual({
			text: "食べる",
			segments: [{ text: "食", reading: "た" }, { text: "べる" }],
		});
		expect(compiled.tokens[1]).toEqual({ text: "こと", role: "trigger" });
	});

	test("Russian normalizes stressed text to NFC and rejects combining mark starting a segment or ё́", () => {
		const nfd = "и\u0301";
		const compiled = compileGuideExample("ru", {
			dsl: `==${nfd}==`,
			gloss: "stressed i",
		});
		expect(compiled.tokens[0]?.text).toBe(nfd.normalize("NFC"));

		expect(() => compileTargetTokens("ru", "до==\u0301==м")).toThrow(
			/combining mark/u,
		);

		const issues: string[] = [];
		checkRussianTokens("ru/test", [{ text: "ё\u0301лка" }], issues);
		expect(issues.join("\n")).toContain("redundant stress accent on ё");
	});

	test("Hebrew rejects sub-word segments, rejects middle-dot, and requires ktiv male plainTarget", () => {
		expect(() =>
			compileGuideExample("he", {
				dsl: "ב==בית==",
				plainTarget: "בבית",
				gloss: "in the house",
			}),
		).toThrow(/Sub-word segments are forbidden/u);

		const missingPlainTarget = compileAuthoredGuide({
			id: "he/test-plain-target",
			language: "he",
			scope: "Grammar",
			level: "A1",
			anchors: [],
			copy: {
				en: {
					title: "Test",
					oneLiner: "Short one-liner.",
					beats: [{ heading: "H", body: "B" }],
					examples: [
						{
							dsl: "==בַּבַּיִת==",
							gloss: "in the house",
						},
					],
				},
			},
		});
		expect(validateGuideCatalog([missingPlainTarget]).join("\n")).toContain(
			"ktiv male plainTarget",
		);
	});

	test("grammatical gender DSL ({m:}, {f:}, {n:}, {c:}) compiles whole-word and sub-word spans, stays safe with Japanese ruby, rejects ar/he splits, and rejects unclosed/empty braces", () => {
		const deFem = compileGuideExample("de", {
			dsl: "{f:die} Mein{f:ung}, {f:die} Frei{f:heit}, {f:die} Na{f:tion}",
			gloss: "opinion, freedom, nation.",
		});
		expect(deFem.tokens).toEqual([
			{ text: "die", role: "feminine" },
			{
				text: "Meinung,",
				segments: [
					{ text: "Mein" },
					{ text: "ung", role: "feminine" },
					{ text: "," },
				],
			},
			{ text: "die", role: "feminine" },
			{
				text: "Freiheit,",
				segments: [
					{ text: "Frei" },
					{ text: "heit", role: "feminine" },
					{ text: "," },
				],
			},
			{ text: "die", role: "feminine" },
			{
				text: "Nation",
				segments: [{ text: "Na" }, { text: "tion", role: "feminine" }],
			},
		]);

		const deMixed = compileGuideExample("de", {
			dsl: "{n:das} Mäd{n:chen}, {n:das} Schreib{n:en}, {m:der} Früh{m:ling}",
			gloss: "the girl, writing, spring.",
		});
		expect(deMixed.tokens).toEqual([
			{ text: "das", role: "neuter" },
			{
				text: "Mädchen,",
				segments: [
					{ text: "Mäd" },
					{ text: "chen", role: "neuter" },
					{ text: "," },
				],
			},
			{ text: "das", role: "neuter" },
			{
				text: "Schreiben,",
				segments: [
					{ text: "Schreib" },
					{ text: "en", role: "neuter" },
					{ text: "," },
				],
			},
			{ text: "der", role: "masculine" },
			{
				text: "Frühling",
				segments: [
					{ text: "Früh" },
					{ text: "ling", role: "masculine" },
				],
			},
		]);

		const nlCommon = compileTargetTokens(
			"nl",
			"{c:de} tafel, {n:het} huis",
		);
		expect(nlCommon.tokens).toEqual([
			{ text: "de", role: "common" },
			{ text: "tafel," },
			{ text: "het", role: "neuter" },
			{ text: "huis" },
		]);

		// Whole-word gender highlights are script-safe on Arabic & Hebrew (plain strips diacritics and braces).
		const arWhole = compileTargetTokens("ar", "{m:كِتَابٌ}");
		expect(arWhole).toEqual({
			tokens: [{ text: "كِتَابٌ", role: "masculine" }],
			plain: "كتاب",
		});
		const heWhole = compileTargetTokens("he", "{f:יֶלֶד}", {
			plain: "ילד",
		});
		expect(heWhole).toEqual({
			tokens: [{ text: "יֶלֶד", role: "feminine" }],
			plain: "ילד",
		});

		// Sub-word gender splits remain CI-banned on Arabic and Hebrew (ADR 0058).
		expect(() => compileTargetTokens("ar", "ال{m:كِتَابُ}")).toThrow(
			/Sub-word segments are forbidden/u,
		);
		expect(() => compileTargetTokens("he", "ב{f:בַּיִת}")).toThrow(
			/Sub-word segments are forbidden/u,
		);

		// Japanese [...] furigana stays intact alongside gender braces.
		const jaSafe = compileTargetTokens("ja", "{m:本[==ぼ==ん]}");
		expect(jaSafe.tokens).toEqual([
			{
				text: "本",
				segments: [
					{
						text: "本",
						reading: "ぼん",
						readingMark: { start: 0, end: 1, role: "trigger" },
						role: "masculine",
					},
				],
			},
		]);

		// Unclosed, empty, or nested gender braces fail compilation loudly.
		expect(() => compileTargetTokens("de", "{m:der")).toThrow(
			/Unclosed gender highlight/u,
		);
		expect(() => compileTargetTokens("de", "Früh{m:ling")).toThrow(
			/Unclosed gender highlight/u,
		);
		expect(() => compileTargetTokens("de", "{m:}")).toThrow(
			/Empty gender highlight/u,
		);
		expect(() => compileTargetTokens("de", "Mein{f:}")).toThrow(
			/Empty gender highlight/u,
		);
		expect(() => compileTargetTokens("de", "{m:a{f:b}}")).toThrow(
			/Unclosed or nested gender highlight/u,
		);
	});

	test("Arabic diacritic stripping preserves hamza carriers and auto-populates ReferenceTable plain", () => {
		expect(stripArabicDiacritics("أَكَلَ إِنْسَانٌ آدَمُ")).toBe("أكل إنسان آدم");
		const span = compileTargetTokens("ar", "كِتَابٌ");
		expect(span.plain).toBe("كتاب");
	});
});

describe("validateGuideCatalog negative gates (ADR 0058 + ADR 0060)", () => {
	test("catches supersedes cycles, taxonomy cycles, Click-1 bans, ja homograph guard, >5 table cols, bad colSpan, and canoo.net", () => {
		const cycleA = compileAuthoredGuide({
			id: "de/cycle-a",
			language: "de",
			scope: "Grammar",
			level: "A1",
			taxonomy: {
				role: "feature",
				parentId: "de/cycle-b",
				order: 1,
			},
			externalLinks: [
				{
					label: "Dead link",
					url: "https://canoo.net/foo",
					source: "canoo",
				},
			],
			anchors: [
				{
					triggerKey: "feature:de:Lexeme:VERB:displayForm=foo",
					noteScopes: ["Reading"],
				},
			],
			supersedes: ["de/cycle-b"],
			copy: {
				en: {
					title: "A",
					chipLabel: "This chip label exceeds twenty-four chars",
					oneLiner: "A",
					beats: [{ heading: "H", body: "B" }],
					tables: [
						{
							id: "too-wide",
							columns: [
								{ label: "1" },
								{ label: "2" },
								{ label: "3" },
								{ label: "4" },
								{ label: "5" },
								{ label: "6" },
							],
							rows: [
								{
									cells: [{ text: "only-one" }],
								},
							],
						},
					],
					examples: [{ dsl: "Haus", gloss: "house" }],
				},
			},
		});
		const cycleB = compileAuthoredGuide({
			id: "de/cycle-b",
			language: "de",
			scope: "Grammar",
			level: "A1",
			taxonomy: {
				role: "feature",
				parentId: "de/cycle-a",
				order: 2,
			},
			anchors: [],
			supersedes: ["de/cycle-a"],
			copy: {
				en: {
					title: "B",
					oneLiner: "B",
					beats: [],
					examples: [],
				},
			},
		});
		const unguardedJa = compileAuthoredGuide({
			id: "ja/unguarded",
			language: "ja",
			scope: "LexicalUsage",
			level: "A1",
			anchors: [
				{
					triggerKey: "lemma:ja:Lexeme:NOUN:橋",
					noteScopes: ["Reading"],
				},
			],
			copy: {
				en: {
					title: "Hashi",
					oneLiner: "Bridge vs chopsticks.",
					beats: [{ heading: "H", body: "B" }],
					examples: [{ dsl: "橋[はし]", gloss: "bridge" }],
				},
			},
		});

		const issues = validateGuideCatalog([cycleA, cycleB, unguardedJa]);
		const joined = issues.join("\n");
		expect(joined).toContain("Cycle detected in supersedes DAG");
		expect(joined).toContain("Cycle detected in taxonomy.parentId tree");
		expect(joined).toContain('Click-1 banned async field "displayForm"');
		expect(joined).toContain("requires coreFeatures narrowing");
		expect(joined).toContain("ReferenceTable must have 1..5 columns");
		expect(joined).toContain("cell colSpan sum 1 does not match 6 columns");
		expect(joined).toContain("retired canoo.net domain");
		expect(joined).toContain("chipLabel length");
		expect(joined).toContain("feature guide requires localized chipLabel");
	});
});
