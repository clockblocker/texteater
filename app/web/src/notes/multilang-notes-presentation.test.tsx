import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";

import { citationFor, registeredBlockMap } from "./renderer-registry";
import { bareCitation } from "./universal/blocks/citation";
import { renderDefaultAttestationFusion } from "./universal/blocks/renderers/attestation/fusion/default";
import { GENDER_TONES } from "./universal/blocks/renderers/common/feature-values";
import { SourceQuote } from "./universal/blocks/renderers/common/source-quote";
import { renderDefaultReadingBreakdown } from "./universal/blocks/renderers/reading/breakdown/default";
import { captionLanguages } from "./universal/caption/heading-caption";
import { formatLemmaMetadata } from "./universal/caption/metadata";

describe("multi-language Notes presentation, Com gender, and RTL/BiDi", () => {
	test("GENDER_TONES maps Com to common tone", () => {
		expect(GENDER_TONES.Com).toBe("common");
	});

	test("metadata formats Transfix, Hebrew binyan/existential, Com gender, and capitalized Yes flags", () => {
		expect(
			formatLemmaMetadata({
				language: "he",
				family: "Morpheme",
				kind: "Transfix",
				coreFeatures: {},
			}),
		).toEqual(["Transfix"]);

		expect(
			formatLemmaMetadata({
				language: "he",
				family: "Lexeme",
				kind: "VERB",
				coreFeatures: {
					hebBinyan: "HITPAEL",
					hebExistential: "Yes",
				},
			}),
		).toEqual(["Verb", "hitpa'el", "existential"]);

		expect(
			formatLemmaMetadata({
				language: "en",
				family: "Lexeme",
				kind: "NOUN",
				coreFeatures: { abbr: "Yes" },
			}),
		).toEqual(["Noun", "abbr"]);

		expect(
			formatLemmaMetadata({
				language: "nl",
				family: "Lexeme",
				kind: "NOUN",
				coreFeatures: { gender: "Com" },
			}),
		).toEqual(["Noun", "common (de)"]);

		// Unmapped gender article in German wording falls back cleanly to UI gender name.
		expect(
			formatLemmaMetadata({
				language: "de",
				family: "Lexeme",
				kind: "NOUN",
				coreFeatures: { gender: "Com" },
			}),
		).toEqual(["Noun", "common"]);
	});

	test("RTL Breakdown and Fusion set dir=rtl on target lines while keeping English SourceLine LTR", () => {
		const breakdownMarkup = renderToStaticMarkup(
			renderDefaultReadingBreakdown({
				RouteKey: {
					language: "de",
					noteKind: "Reading",
					family: "Lexeme",
					kind: "VERB",
				},
				Citation: bareCitation,
				noteData: {
					reading: {
						readingId: "readings-he-1",
						lemma: {
							language: "he",
							family: "Lexeme",
							kind: "VERB",
						},
					},
					breakdown: {
						constituents: [
							{
								letters: "כתב",
								target: null,
							},
						],
						morphemes: [
							{
								kind: "Root",
								letters: "כ-ת-ב",
								target: null,
							},
						],
					},
					sourceLinks: [
						{
							relation: "Conversion",
							target: {
								kind: "Lemma",
								lemmaId: "lemmas-he-1",
								canonicalForm: "כתב",
							},
						},
					],
				} as never,
				PresentationCapabilities: {
					follow: () => {},
				} as never,
			}),
		);
		expect(breakdownMarkup).toContain(
			'data-breakdown-line="constituents" lang="he" dir="rtl"',
		);
		expect(breakdownMarkup).toContain(
			'data-breakdown-line="morphemes" lang="he" dir="rtl"',
		);
		// SourceLine's English prose stays outside any RTL wrapper.
		expect(breakdownMarkup).not.toMatch(
			/data-slot="note-list"[^>]*dir="rtl"/,
		);

		const fusionMarkup = renderToStaticMarkup(
			renderDefaultAttestationFusion({
				RouteKey: {
					language: "de",
					noteKind: "Attestation",
					family: "Lexeme",
					kind: "NOUN",
				},
				Citation: bareCitation,
				noteData: {
					presented: {
						surface: { language: "he" },
						fusions: [
							{
								spelling: "בבית",
								components: [
									{ span: "ב", surface: "ב" },
									{ span: "בית", surface: "בית" },
								],
								realized: [0],
								oneLiner: null,
							},
						],
					},
				} as never,
				PresentationCapabilities: {} as never,
			}),
		);
		expect(fusionMarkup).toContain(
			'data-fusion-breakdown="" lang="he" dir="rtl"',
		);
	});

	test("SourceQuote propagates RTL direction and Com gender tone", () => {
		const heMarkup = renderToStaticMarkup(
			<SourceQuote
				segments={[{ kind: "ResolvableText", text: "בית" }]}
				memberSegmentIndices={[0]}
				language="he"
				origin={{ kind: "Scroll" }}
				follow={() => {}}
			/>,
		);
		expect(heMarkup).toContain('lang="he"');
		expect(heMarkup).toContain('dir="rtl"');

		const nlMarkup = renderToStaticMarkup(
			<SourceQuote
				segments={[
					{ kind: "ResolvableText", text: "fiets", gender: "Com" },
				]}
				memberSegmentIndices={[0]}
				language="nl"
				origin={{ kind: "Scroll" }}
				follow={() => {}}
			/>,
		);
		expect(nlMarkup).toContain("[--link:var(--gender-common)]");
	});

	test("registry and captionLanguages dispatch via supported languages", () => {
		expect(citationFor("he")).toBe(bareCitation);
		expect(
			registeredBlockMap({
				language: "he",
				noteKind: "Reading",
				family: "Lexeme",
				kind: "NOUN",
			}),
		).not.toBeNull();
		expect(captionLanguages("de")).toEqual({ ui: "en", target: "de" });
		expect(captionLanguages("he")).toEqual({ ui: "en", target: "he" });
	});
});
