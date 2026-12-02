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

	test("workspace guards and fixtureNoteKey dispatch via supported languages", () => {
		expect(isSupportedTargetLanguage("de")).toBe(true);
		expect(isSupportedTargetLanguage("he")).toBe(false);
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
