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
	youtubeAcceptLanguage: "de-DE,de;q=0.9,en;q=0.8",
	youtubeCountryCode: "DE",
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
});
