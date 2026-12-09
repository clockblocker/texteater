import { describe, expect, test } from "bun:test";
import { SUPPORTED_TARGET_LANGUAGE_VALUES } from "../../shared/supported-target-language";
import {
	LANGUAGE_RENDERER_OVERRIDES,
	registeredBlockMap,
} from "./renderer-registry";

describe("Note renderer overrides and capability-derived block maps (#1386)", () => {
	test("registers sparse RendererOverrides for every supported target language", () => {
		const expected = [...SUPPORTED_TARGET_LANGUAGE_VALUES].sort();
		expect(Object.keys(LANGUAGE_RENDERER_OVERRIDES).sort()).toEqual(
			expected,
		);
	});

	test("derives Note renderer block maps from Dumrel capabilities plus sparse language overrides", () => {
		const deVerb = registeredBlockMap({
			language: "de",
			noteKind: "Reading",
			family: "Lexeme",
			kind: "VERB",
		});
		expect(deVerb).not.toBeNull();
		expect(deVerb?.Heading).toBeDefined();
		expect(deVerb?.Relations).toBeDefined();
		expect(deVerb?.Valency).toBeDefined();

		const nlVerb = registeredBlockMap({
			language: "nl",
			noteKind: "Reading",
			family: "Lexeme",
			kind: "VERB",
		});
		expect(nlVerb?.Relations).toBeDefined();
		expect(nlVerb?.Valency).toBeDefined();

		const nlAdv = registeredBlockMap({
			language: "nl",
			noteKind: "Reading",
			family: "Lexeme",
			kind: "ADV",
		});
		expect(nlAdv?.Relations).toBeDefined();
		expect(nlAdv?.Valency).toBeUndefined();

		const dePunct = registeredBlockMap({
			language: "de",
			noteKind: "Reading",
			family: "Lexeme",
			kind: "PUNCT",
		});
		expect(dePunct?.Relations).toBeUndefined();
		expect(dePunct?.Valency).toBeUndefined();

		const nlRoot = registeredBlockMap({
			language: "nl",
			noteKind: "Reading",
			family: "Morpheme",
			kind: "Root",
		});
		expect(nlRoot?.Relations).toBeUndefined();
		expect(nlRoot?.Valency).toBeUndefined();

		// German ADP receives sparse ADP overrides; Dutch ADP has no Valency Block.
		const deAdp = registeredBlockMap({
			language: "de",
			noteKind: "Reading",
			family: "Lexeme",
			kind: "ADP",
		});
		expect(deAdp?.Valency).toBeDefined();
		const nlAdp = registeredBlockMap({
			language: "nl",
			noteKind: "Reading",
			family: "Lexeme",
			kind: "ADP",
		});
		expect(nlAdp?.Valency).toBeUndefined();
		expect(nlAdp?.Relations).toBeDefined();

		const heNoun = registeredBlockMap({
			language: "he",
			noteKind: "Reading",
			family: "Lexeme",
			kind: "NOUN",
		});
		expect(heNoun?.Heading).toBeDefined();
		expect(heNoun?.Paradigm).toBeDefined();
		expect(heNoun?.Relations).toBeUndefined();

		// Invalid routes still return null for supported languages.
		expect(
			registeredBlockMap({
				language: "de",
				noteKind: "Reading",
				family: "Foreign",
				kind: "Foreign",
			}),
		).toBeNull();
	});
});
