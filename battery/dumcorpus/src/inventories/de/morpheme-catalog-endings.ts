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
			en: "Marks the German verb dictionary (infinitive) form; shortens to -n after -el and -er stems and in a few irregular monosyllables.",
			ru: "Словарное окончание немецкого инфинитива; сокращается до -n после основ на -el и -er и у нескольких односложных глаголов.",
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
			en: "Overt stem-final citation ending on many nouns and adjectives that drops or merges with endings in inflection and derivation.",
			ru: "Окончание начальной формы многих существительных и прилагательных, выпадающее или сливающееся при склонении и словообразовании.",
		},
		senses: [
			{
				label: {
					en: "Noun citation -e",
					ru: "Окончание существительного -e",
				},
				derivedPos: "NOUN",
				gloss: {
					en: "noun citation ending (-e)",
					ru: "словарное окончание существительного (-e)",
				},
				coreFunction: {
					en: "Appears on most feminine -e nouns and masculine weak nouns; typically replaced by -en in plural or oblique inflection.",
					ru: "Встречается у большинства существительных жен. рода на -e и мужских слабых существительных; в косвенных формах и мн. ч. обычно сменяется на -en.",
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
					en: "Appears on the bare dictionary form of stem-final -e adjectives and merges with declension endings when inflected.",
					ru: "Присутствует в словарной форме прилагательных с конечным -e и сливается с падежными окончаниями при склонении.",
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
			en: "Marks the empty inflectional slot at the end of a declinable noun or adjective's dictionary form, where case, plural, or agreement endings attach in a sentence.",
			ru: "Обозначает пустую позицию окончания у склоняемого слова в начальной форме, куда в предложении присоединяются окончания падежа, числа и согласования.",
		},
		examples: ["Haus", "Tag", "alt", "groß"],
		seeGuideId: "de/plural",
	}),
];
