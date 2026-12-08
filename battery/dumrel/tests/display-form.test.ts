import { describe, expect, test } from "bun:test";
import { parseUnit } from "dumling";
import { applyKnowledgeChange, parseReadingKnowledge } from "../src/index.js";

const hebrewBook = (() => {
	const parsed = parseUnit({
		unitKind: "Reading",
		lemma: {
			unitKind: "Lemma",
			language: "he",
			family: "Lexeme",
			kind: "NOUN",
			canonicalForm: "ספר",
			coreFeatures: { abbr: null, gender: "Masc" },
		},
		emojiDescription: "📖",
	});
	if (!parsed.success || parsed.chain.unitKind !== "Reading") {
		throw new Error("Expected a valid Hebrew NOUN Reading");
	}
	return parsed.chain.value;
})();

describe("ReadingKnowledge.displayForm (#1393)", () => {
	test("parses, contributes, corrects, and retracts displayForm independently from transcription", () => {
		const initial = parseReadingKnowledge({
			source: hebrewBook,
			knowledge: {
				displayForm: "סֵפֶר",
				transcription: "ˈsefeʁ",
			},
		});
		expect(initial.success).toBe(true);
		if (!initial.success) return;
		expect(initial.value.displayForm).toBe("סֵפֶר");
		expect(initial.value.transcription).toBe("ˈsefeʁ");

		const contributed = applyKnowledgeChange({
			source: hebrewBook,
			knowledge: {},
			change: {
				kind: "Contribute",
				aspect: "displayForm",
				value: "סֵפֶר",
			},
		});
		expect(contributed.success).toBe(true);
		if (!contributed.success) return;
		expect(contributed.value.displayForm).toBe("סֵפֶר");

		const conflict = applyKnowledgeChange({
			source: hebrewBook,
			knowledge: contributed.value,
			change: {
				kind: "Contribute",
				aspect: "displayForm",
				value: "סַפָּר",
			},
		});
		expect(conflict.success).toBe(false);

		const corrected = applyKnowledgeChange({
			source: hebrewBook,
			knowledge: contributed.value,
			change: {
				kind: "Correct",
				aspect: "displayForm",
				value: "סַפָּר",
			},
		});
		expect(corrected.success).toBe(true);
		if (!corrected.success) return;
		expect(corrected.value.displayForm).toBe("סַפָּר");

		const retracted = applyKnowledgeChange({
			source: hebrewBook,
			knowledge: corrected.value,
			change: {
				kind: "Retract",
				aspect: "displayForm",
			},
		});
		expect(retracted.success).toBe(true);
		if (!retracted.success) return;
		expect(retracted.value.displayForm).toBeUndefined();
	});
});
