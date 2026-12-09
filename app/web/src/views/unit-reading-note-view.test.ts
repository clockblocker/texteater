import { describe, expect, test } from "bun:test";
import { missingEnabledTranslationLanguages } from "./unit-reading-note-view";

describe("missingEnabledTranslationLanguages", () => {
	test("returns only enabled translation languages whose stored list is missing or empty", () => {
		const house = [{ kind: "Text" as const, text: "house" }];
		expect(
			missingEnabledTranslationLanguages(
				{ en: [house], ru: [] },
				{ en: true, ru: true },
			),
		).toEqual(["ru"]);

		expect(
			missingEnabledTranslationLanguages(
				{ en: [house] },
				{ en: true, ru: false },
			),
		).toEqual([]);

		expect(
			missingEnabledTranslationLanguages(undefined, {
				en: true,
				ru: true,
			}),
		).toEqual(["en", "ru"]);
	});
});
