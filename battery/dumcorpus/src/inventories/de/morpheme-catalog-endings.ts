import { zeroEndingCanonicalForm } from "dumling";
import {
	type MorphemeCatalogEntry,
	singleSenseMorpheme,
} from "../morpheme-catalog-types.js";

/**
 * Curated German citation endings covering 100% of `germanCitationEndings`
 * and `germanMorphemePolicy` (`-en` with `-n`, `-e`, and `∅`). `showFormations`
 * is `false` so Ending hubs explain grammar without listing every verb/noun
 * in the dictionary (ADR 0051, ADR 0059).
 */
export const germanEndingMorphemeCatalog: readonly MorphemeCatalogEntry[] = [
	singleSenseMorpheme({
		language: "de",
		canonicalForm: "-en",
		kind: "Ending",
		showFormations: false,
		derivedPos: "VERB",
		allomorphs: ["-n"],
		gloss: {
			en: "infinitive verb ending (-en / -n)",
			ru: "окончание инфинитива глагола (-en / -n)",
		},
		coreFunction: {
			en: "Marks the German verb dictionary (infinitive) form; shortens to -n after -el/-er stems (lächeln, wandern) and in tun/sein.",
			ru: "Словарное окончание немецкого инфинитива; сокращается до -n после основ на -el/-er (lächeln, wandern) и в tun/sein.",
		},
		examples: ["spannen", "lernen", "lächeln", "wandern"],
		seeGuideId: "de/tense-praesens",
	}),
	{
		language: "de",
		canonicalForm: "-e",
		kind: "Ending",
		catalogTier: "core",
		showFormations: false,
		gloss: {
			en: "noun or adjective citation ending (-e)",
			ru: "словарное окончание существительного/прилагательного (-e)",
		},
		coreFunction: {
			en: "Overt stem-final citation ending on many nouns (Sprache, Geselle) and adjectives (müde, leise) that drops or changes in inflection and derivation.",
			ru: "Окончание начальной формы многих существительных (Sprache, Geselle) и прилагательных (müde, leise).",
		},
		senses: [
			{
				label: {
					en: "Noun citation -e",
					ru: "Окончание существительного -e",
				},
				derivedPos: "NOUN",
				gloss: {
					en: "noun citation ending (-e; often die)",
					ru: "словарное окончание существительного (-e; часто die)",
				},
				coreFunction: {
					en: "Appears on feminine nouns (Sprache, Lampe) and masculine weak nouns (Geselle, Junge); replaced by -en in plural or inflection.",
					ru: "Встречается у существительных жен. рода (Sprache) и муж. слабого склонения (Geselle, Junge).",
				},
				examples: ["Sprache", "Lampe", "Geselle", "Junge"],
			},
			{
				label: {
					en: "Adjective citation -e",
					ru: "Окончание прилагательного -e",
				},
				derivedPos: "ADJ",
				gloss: {
					en: "base-form adjective ending (-e)",
					ru: "окончание начальной формы прилагательного (-e)",
				},
				coreFunction: {
					en: "Appears on the bare dictionary form of adjectives like müde and leise; merges with declension endings (müder, leisen).",
					ru: "Присутствует в словарной форме прилагательных вроде müde, leise и сливается с падежными окончаниями.",
				},
				examples: ["müde", "leise", "böse", "weise"],
			},
		],
		examples: ["Sprache", "Geselle", "müde", "leise"],
	},
	singleSenseMorpheme({
		language: "de",
		canonicalForm: zeroEndingCanonicalForm,
		kind: "Ending",
		showFormations: false,
		gloss: {
			en: "zero citation ending (uninflected base stem)",
			ru: "нулевое окончание начальной формы",
		},
		coreFunction: {
			en: "Marks the empty inflectional slot at the end of a declinable noun or adjective's dictionary form (Haus, Tag, alt), where case, plural, or agreement endings attach in a sentence.",
			ru: "Обозначает пустую позицию окончания у склоняемого слова в начальной форме (Haus, Tag, alt), куда присоединяются окончания падежа и числа.",
		},
		examples: ["Haus", "Tag", "alt", "groß"],
		seeGuideId: "de/plural",
	}),
];
