import type * as Dumling from "dumling/types";
import { defineSharedLanguageAdapter } from "./types";

export const SUBJECT_EXPLETIVE_ES_COMPONENT_KEY =
	"de:pron:subject-expletive-es";

export function definiteArticleComponentKey(cell: {
	readonly case: string;
	readonly number: string;
	readonly gender: string | null;
}): string {
	return `de:det:${cell.case}|${cell.number}|${cell.gender ?? ""}`;
}

function inflectionalBagOf(
	surface: Dumling.Surface,
): Readonly<Record<string, unknown>> | null {
	if (!("inflectionalFeatures" in surface) || !surface.inflectionalFeatures)
		return null;
	return surface.inflectionalFeatures as Readonly<Record<string, unknown>>;
}

export const germanSharedLanguageAdapter = defineSharedLanguageAdapter({
	language: "de",
	wordSeparation: "whitespace",
	showZeroEnding: false,
	morphemeRailPosition: "above",
	foldWord: (word) => word.toLocaleLowerCase("de"),
	expletivePronoun: "es",
	reflexivePronoun: "sich",
	neutralizesGenderInPlural: true,
	nounArticleByGender: {
		Masc: "der",
		Fem: "die",
		Neut: "das",
	},
	leadingArticlePattern: /^(?:der|die|das)(?:\/(?:der|die|das))?\s+/i,
	youglishLanguageName: "german",
	youglishLeadingPrefix:
		/^(?:(?:der|die|das)(?:\/(?:der|die|das))?|\(sich\)|sich)\s+/i,
	normalizeFusionForm: (spelling) => spelling.toLocaleLowerCase("de"),
	formatFusionFallback: (spelling, componentsJoined) =>
		`„${spelling}“ ist „${componentsJoined}“.`,
	grammaticalComponentKey(surface) {
		if (surface.lemma.family !== "Lexeme") return null;
		const bag = inflectionalBagOf(surface);
		if (surface.lemma.kind === "PROPN") {
			const core: Readonly<Record<string, unknown>> =
				surface.lemma.coreFeatures;
			if (core.article !== "Definite" || !bag?.case) return null;
			if (typeof bag.case !== "string")
				throw new Error("An article needs its name's one case.");
			if (typeof bag.number !== "string")
				throw new Error("An article needs its name's number.");
			return definiteArticleComponentKey({
				case: bag.case,
				number: bag.number,
				gender:
					bag.number === "Plur"
						? null
						: typeof core.gender === "string"
							? core.gender
							: null,
			});
		}
		return bag?.expletive === "Subject"
			? SUBJECT_EXPLETIVE_ES_COMPONENT_KEY
			: null;
	},
	auxiliaryDrillDownLemma: (canonicalForm) => ({
		unitKind: "Lemma",
		language: "de",
		family: "Lexeme",
		kind: "AUX",
		canonicalForm,
		coreFeatures: {},
	}),
	reflexiveDrillDownLemma: {
		unitKind: "Lemma",
		language: "de",
		family: "Lexeme",
		kind: "PRON",
		canonicalForm: "sich",
		coreFeatures: {
			person: null,
			polite: null,
			poss: null,
			pronType: "Prs",
			case: null,
			number: null,
			gender: null,
		},
	},
	selectionPhraseRules: [
		{
			guideId: "de/es-gibt",
			pattern:
				/\b(?:es\s+(?:gibt|gab|gäbe)|(?:gibt|gab|gäbe)\s+(?:es|'s)|es\s+hat\b.*\bgegeben)\b/iu,
		},
		{
			guideId: "de/es-geht-um",
			pattern:
				/\b(?:es\s+(?:geht|ging)\s+um|(?:geht|ging)\s+es\s+um)\b/iu,
		},
		{
			guideId: "de/sich-lassen",
			pattern:
				/\b(?:(?:lässt|läßt|ließ|liess|lassen)\s+sich|sich\s+(?:lässt|läßt|ließ|liess|lassen))\b/iu,
		},
		{
			guideId: "de/wuerde-konjunktiv",
			pattern: /\b(?:würde|würdest|würden|würdet)\b/iu,
		},
		{
			guideId: "de/preposition-article-fusions",
			pattern:
				/^(?:am|im|zum|zur|vom|beim|ins|ans|aufs|fürs|durchs|ums|überm|unterm|vorm|hinterm)$/iu,
		},
		{
			guideId: "de/modal-particles",
			pattern: /^(?:mal|doch|halt|eben|schon|wohl|ja|denn)$/iu,
		},
	],
});
