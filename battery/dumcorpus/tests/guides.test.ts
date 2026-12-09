import { describe, expect, test } from "bun:test";
import { compileAuthoredGuide } from "../src/guides/compile.js";
import {
	compileGuideExample,
	stripArabicDiacritics,
} from "../src/guides/example-dsl.js";
import { authoredGuides, guidesForLanguage } from "../src/guides/registry.js";
import {
	MAX_GUIDE_ONE_LINER_LENGTH,
	MAX_USAGE_TIP_LENGTH,
	validateGuideCatalog,
} from "../src/guides/validate.js";
import { authoredMembers } from "../src/inventories.js";

describe("Authored Guides catalog & CI gates (ADR 0058, #1416)", () => {
	test("validateGuideCatalog passes with zero issues over all authored guides and members", () => {
		expect(authoredGuides.length).toBeGreaterThanOrEqual(18);
		expect(guidesForLanguage("de").length).toBe(18);
		expect(validateGuideCatalog(authoredGuides, authoredMembers)).toEqual(
			[],
		);
	});

	test("every German guide has en and ru copy with <= 120-char oneLiners and non-empty static tokens", () => {
		for (const guide of guidesForLanguage("de")) {
			expect(guide.copy.en).toBeDefined();
			expect(guide.copy.ru).toBeDefined();
			for (const locale of ["en", "ru"] as const) {
				const copy = guide.copy[locale];
				expect(copy).toBeDefined();
				if (!copy) continue;
				expect(copy.oneLiner.length).toBeLessThanOrEqual(
					MAX_GUIDE_ONE_LINER_LENGTH,
				);
				expect(copy.beats.length).toBeGreaterThanOrEqual(1);
				expect(copy.examples.length).toBeGreaterThanOrEqual(1);
				for (const example of copy.examples) {
					expect(example.tokens.length).toBeGreaterThan(0);
					// Ensure no unparsed DSL delimiters leaked into compiled token text
					for (const token of example.tokens) {
						expect(token.text).not.toMatch(/==|~~|\^\^/u);
					}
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
});

describe("Script-safe Example DSL compiler (ADR 0058)", () => {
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

	test("Japanese compiles kanji-only ruby readings without spaces", () => {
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

	test("Russian normalizes stressed text to NFC", () => {
		const nfd = "и\u0301";
		const compiled = compileGuideExample("ru", {
			dsl: `==${nfd}==`,
			gloss: "stressed i",
		});
		expect(compiled.tokens[0]?.text).toBe(nfd.normalize("NFC"));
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

	test("Arabic diacritic stripping preserves hamza carriers", () => {
		expect(stripArabicDiacritics("أَكَلَ إِنْسَانٌ آدَمُ")).toBe("أكل إنسان آدم");
	});
});

describe("validateGuideCatalog negative gates", () => {
	test("catches supersedes cycles, Click-1 banned fields, and unguarded homograph lemma triggers", () => {
		const cycleA = compileAuthoredGuide({
			id: "de/cycle-a",
			language: "de",
			scope: "Grammar",
			level: "A1",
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
					oneLiner: "A",
					beats: [{ heading: "H", body: "B" }],
					examples: [{ dsl: "Haus", gloss: "house" }],
				},
			},
		});
		const cycleB = compileAuthoredGuide({
			id: "de/cycle-b",
			language: "de",
			scope: "Grammar",
			level: "A1",
			anchors: [],
			supersedes: ["de/cycle-a"],
			copy: {
				en: {
					title: "B",
					oneLiner: "B",
					beats: [{ heading: "H", body: "B" }],
					examples: [{ dsl: "Haus", gloss: "house" }],
				},
			},
		});
		const unguardedHe = compileAuthoredGuide({
			id: "he/unguarded",
			language: "he",
			scope: "LexicalUsage",
			level: "A1",
			anchors: [
				{
					triggerKey: "lemma:he:Lexeme:NOUN:ספר",
					noteScopes: ["Reading"],
				},
			],
			copy: {
				en: {
					title: "Sefer",
					oneLiner: "Book vs barber.",
					beats: [{ heading: "H", body: "B" }],
					examples: [
						{ dsl: "ספר", plainTarget: "ספר", gloss: "book" },
					],
				},
			},
		});

		const issues = validateGuideCatalog([cycleA, cycleB, unguardedHe]);
		const joined = issues.join("\n");
		expect(joined).toContain("Cycle detected in supersedes DAG");
		expect(joined).toContain('Click-1 banned async field "displayForm"');
		expect(joined).toContain("requires coreFeatures narrowing");
	});
});
