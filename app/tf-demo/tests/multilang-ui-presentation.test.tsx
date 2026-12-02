import { describe, expect, test } from "bun:test";
import {
	Ipa,
	LinkButton,
	NoteTranslationList,
	NoteTranslationRow,
	Quote,
	ReaderSegment,
} from "lego";
import { renderToStaticMarkup } from "react-dom/server";

import { formFeatures, surfaceSaysSomething } from "../shared/click-story";
import { coreGender, coreGenders } from "../shared/grammatical-gender";
import { isSupportedTargetLanguage } from "../shared/supported-target-language";
import { dirOf } from "../shared/text-direction";
import {
	citationFor,
	registeredBlockMap,
} from "../src/notes/renderer-registry";
import { bareCitation } from "../src/notes/universal/blocks/citation";
import { renderDefaultAttestationFusion } from "../src/notes/universal/blocks/renderers/attestation/fusion/default";
import { GENDER_TONES } from "../src/notes/universal/blocks/renderers/common/feature-values";
import { SourceQuote } from "../src/notes/universal/blocks/renderers/common/source-quote";
import { renderDefaultReadingBreakdown } from "../src/notes/universal/blocks/renderers/reading/breakdown/default";
import { captionLanguages } from "../src/notes/universal/caption/heading-caption";
import { formatLemmaMetadata } from "../src/notes/universal/caption/metadata";
import { fixtureNoteKey } from "../src/playground/entries/playground-note";
import { isWorkspaceSubject } from "../src/workspace/workspace-subject";

describe("multi-language UI, Com gender, and RTL/BiDi presentation", () => {
	test("lego supports Com gender tone, logical quote radius, LTR IPA, and RTL translation rows", () => {
		const segmentMarkup = renderToStaticMarkup(
			<ReaderSegment tone="known" gender="Com" interaction="idle">
				fiets
			</ReaderSegment>,
		);
		expect(segmentMarkup).toContain('data-gender="Com"');
		expect(segmentMarkup).toContain("[--link:var(--gender-common)]");

		const buttonMarkup = renderToStaticMarkup(
			<LinkButton tone="common">fiets</LinkButton>,
		);
		expect(buttonMarkup).toContain("[--link:var(--gender-common)]");

		const quoteMarkup = renderToStaticMarkup(
			<Quote lang="he" dir="rtl" onFollow={() => {}}>
				<span>בבית</span>
			</Quote>,
		);
		expect(quoteMarkup).toContain("rounded-e-md");
		expect(quoteMarkup).not.toContain("rounded-r-md");
		expect(quoteMarkup).toContain('dir="rtl"');

		const ipaMarkup = renderToStaticMarkup(<Ipa transcription="bajit" />);
		expect(ipaMarkup).toContain('dir="ltr"');

		const translationMarkup = renderToStaticMarkup(
			<NoteTranslationList>
				<NoteTranslationRow language="he">בית</NoteTranslationRow>
				<NoteTranslationRow language="HE-IL">הבית</NoteTranslationRow>
				<NoteTranslationRow language="en">house</NoteTranslationRow>
			</NoteTranslationList>,
		);
		expect(translationMarkup).toContain('<dd lang="he" dir="rtl">בית</dd>');
		expect(translationMarkup).toContain(
			'<dd lang="HE-IL" dir="rtl">הבית</dd>',
		);
		expect(translationMarkup).toContain(
			'<dd lang="en" dir="ltr">house</dd>',
		);
	});

	test("grammatical gender supports Com and plain-array gender sets (Hebrew)", () => {
		const dutchCommon = {
			family: "Lexeme",
			kind: "NOUN",
			coreFeatures: { gender: "Com" },
		};
		expect(coreGenders(dutchCommon)).toEqual(["Com"]);
		expect(coreGender(dutchCommon)).toBe("Com");
		expect(GENDER_TONES.Com).toBe("common");

		const hebrewDualGender = {
			family: "Lexeme",
			kind: "NOUN",
			coreFeatures: { gender: ["Fem", "Masc"] },
		};
		expect(coreGenders(hebrewDualGender)).toEqual(["Fem", "Masc"]);
		expect(coreGender(hebrewDualGender)).toBeUndefined();
	});

	test("dirOf maps RTL and LTR languages", () => {
		expect(dirOf("he")).toBe("rtl");
		expect(dirOf("he-IL")).toBe("rtl");
		expect(dirOf("ar")).toBe("rtl");
		expect(dirOf("de")).toBe("ltr");
		expect(dirOf("nl")).toBe("ltr");
		expect(dirOf("en")).toBe("ltr");
		expect(dirOf(undefined)).toBe("ltr");
	});

	test("click-story keeps plural gender outside German and scopes expletive es to German", () => {
		const dePluralAdj = formFeatures({
			language: "de",
			grundform: false,
			normalizedSurface: "gute",
			inflectionalFeatures: { number: "Plur", gender: "Fem" },
			lemma: {
				language: "de",
				family: "Lexeme",
				kind: "ADJ",
				canonicalForm: "gut",
				coreFeatures: {},
			},
		});
		expect(dePluralAdj.gender).toBeUndefined();
		expect(dePluralAdj.plural).toBe(true);

		const hePluralAdj = formFeatures({
			language: "he",
			grundform: false,
			normalizedSurface: "טובות",
			inflectionalFeatures: { number: "Plur", gender: "Fem" },
			lemma: {
				language: "he",
				family: "Lexeme",
				kind: "ADJ",
				canonicalForm: "טוב",
				coreFeatures: {},
			},
		});
		expect(hePluralAdj.gender).toEqual(["Fem"]);
		expect(hePluralAdj.plural).toBe(true);

		const nlCommonAdj = formFeatures({
			language: "nl",
			grundform: false,
			normalizedSurface: "grote",
			inflectionalFeatures: { number: "Sing", gender: "Com" },
			lemma: {
				language: "nl",
				family: "Lexeme",
				kind: "ADJ",
				canonicalForm: "groot",
				coreFeatures: {},
			},
		});
		expect(nlCommonAdj.gender).toEqual(["Com"]);

		const nonDeExpletive = formFeatures({
			language: "nl",
			grundform: false,
			normalizedSurface: "es regent",
			inflectionalFeatures: {
				tense: "Pres",
				person: "3",
				number: "Sing",
				expletive: "Subject",
			},
			lemma: {
				language: "nl",
				family: "Lexeme",
				kind: "VERB",
				canonicalForm: "regenen",
				coreFeatures: {},
			},
		});
		expect(nonDeExpletive.person).toEqual({
			kind: "Cell",
			person: "3",
			number: "Sing",
			imperative: false,
		});

		expect(
			surfaceSaysSomething({
				language: "he",
				grundform: false,
				spelling: { kind: "Canonical" },
				normalizedSurface: "טובות",
				inflectionalFeatures: { number: "Plur", gender: "Fem" },
				lemma: {
					language: "he",
					family: "Lexeme",
					kind: "ADJ",
					canonicalForm: "טוב",
					coreFeatures: {},
				},
			}),
		).toBe(true);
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
		).toEqual(["Noun", "common"]);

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

	test("registry, captionLanguages, workspace guards, and fixtureNoteKey dispatch via supported languages", () => {
		expect(isSupportedTargetLanguage("de")).toBe(true);
		expect(isSupportedTargetLanguage("he")).toBe(false);
		expect(citationFor("he")).toBe(bareCitation);
		expect(
			registeredBlockMap({
				language: "he",
				noteKind: "Reading",
				family: "Lexeme",
				kind: "NOUN",
			}),
		).toBeNull();
		expect(captionLanguages("de")).toEqual({ ui: "en", target: "de" });
		expect(captionLanguages("he")).toBeNull();
		expect(
			fixtureNoteKey({
				kind: "Surface",
				language: "de",
				normalizedSurface: "Bank",
			}),
		).toBe("Surface:de:Bank");
		expect(
			isWorkspaceSubject({
				kind: "Note",
				target: {
					kind: "Surface",
					language: "de",
					normalizedSurface: "Bank",
				},
			}),
		).toBe(true);
		expect(
			isWorkspaceSubject({
				kind: "Note",
				target: {
					kind: "Surface",
					language: "he",
					normalizedSurface: "בית",
				},
			}),
		).toBe(false);
	});
});
