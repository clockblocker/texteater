import { describe, expect, test } from "bun:test";
import type * as Dumling from "dumling/types";
import * as Effect from "effect/Effect";
import { germanLanguage } from "../src/de/language.js";
import {
	languageModuleOf,
	unsupportedLanguageMessage,
} from "../src/language-module.js";
import { Languages, languageModules } from "../src/languages.js";
import { dutchLanguage } from "../src/nl/language.js";
import { operations } from "../src/operations.js";
import { Questionnaire } from "../src/resolve/questions.js";
import { markTargetSegments } from "../src/resolve/reading-helpers.js";
import { validateUnitSegments } from "../src/resolve/target.js";
import { germanInventory } from "../src/segment/de/inventory.js";
import {
	isSegmentLanguage,
	segmentLanguages,
} from "../src/segment/segmented-sentence.js";
import { liveOver } from "./live-over.js";
import { fakeJev, fakeLuna, sentenceOf, unitOf } from "./resolve/support.js";

const verbLemma: Dumling.Lemma<"de"> = {
	unitKind: "Lemma",
	language: "de",
	family: "Lexeme",
	kind: "VERB",
	coreFeatures: { hasSepPrefix: null },
	canonicalForm: "erinnern",
};

const verbSurface: Dumling.Surface<"de"> = {
	unitKind: "Surface",
	language: "de",
	lemma: verbLemma,
	inflectionalFeatures: {
		verbForm: "Fin",
		mood: "Ind",
		tense: "Pres",
		person: "3",
		number: "Sing",
		expletive: null,
		perfect: null,
		future: null,
		voice: null,
		passive: null,
	},
	surfaceFeatures: null,
	spelling: { kind: "Canonical" },
	normalizedSurface: "erinnert",
};

const moduleWithoutReflexivePolicy = () => {
	const base = germanLanguage({});
	return {
		...base,
		reading: {
			judgePolicy: base.reading.judgePolicy,
			judgeQuestion: base.reading.judgeQuestion,
			generationPrompt: base.reading.generationPrompt,
			emojiDescriptionSchemaDescription:
				base.reading.emojiDescriptionSchemaDescription,
		},
	};
};

describe("language seam and lifted helpers", () => {
	test("isSegmentLanguage and unsupportedLanguageMessage reflect registered modules", () => {
		const modules = languageModules({});
		expect([...segmentLanguages]).toEqual(["de", "nl", "he"]);
		expect(isSegmentLanguage("de")).toBe(true);
		expect(isSegmentLanguage("nl")).toBe(true);
		expect(isSegmentLanguage("he")).toBe(true);
		expect(languageModuleOf(modules, "de")).toBeDefined();
		expect(languageModuleOf(modules, "nl")).toBeDefined();
		expect(languageModuleOf(modules, "he")).toBeDefined();
		expect(
			unsupportedLanguageMessage("resolve.reading", modules, "en"),
		).toBe('resolve.reading supports "de", "nl", "he" only, not "en"');
	});

	test("languageModules forwards per-language inventories overrides", () => {
		const custom = germanInventory({
			auxiliaryLemmas: new Set(["haben", "sein", "werden"]),
		});
		const modules = languageModules({ inventories: { de: custom } });
		expect(modules.de).toBeDefined();
		expect(modules.de.lunaAheadStages).toContain("emojiDescription");
	});

	test("markTargetSegments wraps runs and honors an optional language override", () => {
		const segments = [
			{ kind: "ResolvableText" as const, text: "ב" },
			{ kind: "ResolvableText" as const, text: "בית" },
		];
		expect(markTargetSegments(segments, [1])).toBe("ב<TARGET>בית</TARGET>");
		expect(
			markTargetSegments(segments, [0, 1], (_, _marked, index) =>
				index === 0 ? "ב־" : undefined,
			),
		).toBe("<TARGET>ב־בית</TARGET>");
	});

	test("validateUnitSegments validates ascending ResolvableText indices", () => {
		const sentence = sentenceOf("Das Schloss klemmt.");
		expect(
			validateUnitSegments(sentence, unitOf([2], "Lexeme/NOUN")),
		).toEqual([{ position: 0, segment: 2, text: "Schloss" }]);
		expect(() =>
			validateUnitSegments(sentence, {
				segments: [],
				route: { language: "de", family: "Lexeme", kind: "NOUN" },
			}),
		).toThrow("A unit has a Segment");
	});

	test("Questionnaire builds policy blocks from any language policy table", () => {
		const q = new Questionnaire({
			policy: { base: "Base rule", extra: "Extra rule" },
			unresolved: "Cannot tell",
			defaultPolicies: ["base"],
		});
		q.choice("q1", "Pick", { A: "a" }, ["extra"]);
		expect(q.policyBlock()).toEqual({
			base: "Base rule",
			extra: "Extra rule",
		});
	});

	test("resolve.reading skips reflexive marker filtering and stripping when a language omits reflexivePolicy", async () => {
		const sentence = sentenceOf("Er erinnert sich.");
		const unit = unitOf([2, 4], "Lexeme/VERB");
		const reflexiveAttestation: Dumling.Attestation<"de"> = {
			unitKind: "Attestation",
			surface: verbSurface,
			members: [
				{ attested: "erinnert", orthography: "Standard" },
				{ attested: "sich", orthography: "Standard" },
			],
			realizationCoverage: "Full",
			valencyEvidence: [
				{
					complement: { kind: "Reflexive" },
					member: 1,
				},
			],
			expletiveEvidence: null,
		};

		const customModule = moduleWithoutReflexivePolicy();
		const jev = fakeJev({ reading: "c0" });
		const luna = fakeLuna(() => "🧠");
		const layer = liveOver({ jev: jev.ask, luna: luna.ask });
		const reflexiveResult = await Effect.runPromise(
			operations.resolve
				.reading({
					attestation: reflexiveAttestation,
					sentence,
					unit,
					candidates: ["🧠", "💭"],
				})
				.pipe(
					Effect.provideService(Languages, {
						...languageModules({}),
						de: customModule,
						nl: dutchLanguage(),
					}),
					Effect.provide(layer),
				),
		);
		expect(reflexiveResult).toEqual({
			_tag: "Reuse",
			emojiDescription: "🧠",
		});
		expect(jev.sent).toHaveLength(1);
		expect(luna.sent).toHaveLength(0);

		// Non-reflexive click: omitting reflexivePolicy neither filters out nor strips 🪞.
		const plainSentence = sentenceOf("Er erinnert sie.");
		const plainUnit = unitOf([2], "Lexeme/VERB");
		const plainAttestation: Dumling.Attestation<"de"> = {
			unitKind: "Attestation",
			surface: verbSurface,
			members: [{ attested: "erinnert", orthography: "Standard" }],
			realizationCoverage: "Full",
			valencyEvidence: [],
			expletiveEvidence: null,
		};
		const plainJev = fakeJev({ reading: "NoMatch" });
		const plainLuna = fakeLuna(() => "🪞💭");
		const plainLayer = liveOver({ jev: plainJev.ask, luna: plainLuna.ask });
		const plainResult = await Effect.runPromise(
			operations.resolve
				.reading({
					attestation: plainAttestation,
					sentence: plainSentence,
					unit: plainUnit,
					candidates: ["🪞🧠"],
				})
				.pipe(
					Effect.provideService(Languages, {
						...languageModules({}),
						de: customModule,
						nl: dutchLanguage(),
					}),
					Effect.provide(plainLayer),
				),
		);
		// Candidate 🪞🧠 was offered (not filtered out) and Luna's 🪞💭 was not stripped.
		expect(plainJev.sent).toHaveLength(1);
		expect(plainResult).toEqual({ _tag: "New", emojiDescription: "🪞💭" });
	});
});
