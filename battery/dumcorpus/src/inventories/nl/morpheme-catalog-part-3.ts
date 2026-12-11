import { zeroEndingCanonicalForm } from "dumling";
import {
	type MorphemeCatalogEntry,
	singleSenseMorpheme,
} from "../morpheme-catalog-types.js";

export const dutchMorphemeCatalogPart3: readonly MorphemeCatalogEntry[] = [
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "-loos",
		kind: "Suffix",
		derivedPos: "ADJ",
		gloss: {
			en: "-less / without",
			ru: "отсутствие признака («без-»)",
		},
		coreFunction: {
			en: "Derives privative adjectives from nouns expressing the absence of the base quality.",
			ru: "Образует от существительных прилагательные со значением отсутствия признака.",
		},
		examples: ["werkloos", "zinloos", "eindeloos", "hulpeloos"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "-zaam",
		kind: "Suffix",
		derivedPos: "ADJ",
		gloss: {
			en: "inclined to / characterized by (-some)",
			ru: "склонный к, обладающий качеством",
		},
		coreFunction: {
			en: "Derives qualitative adjectives of tendency, disposition, or characteristic manner.",
			ru: "Образует качественные прилагательные склонности или способа действия.",
		},
		examples: ["langzaam", "spaarzaam", "werkzaam", "opmerkzaam"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "-nis",
		kind: "Suffix",
		derivedPos: "NOUN",
		derivedGender: "Com",
		gloss: {
			en: "event, result, or state noun",
			ru: "событие, результат или состояние",
		},
		coreFunction: {
			en: "Derives nouns of event, result, or knowledge from verbs and adjectives; usually common-gender with occasional neuter exceptions.",
			ru: "Образует существительные события, результата или знания; обычно общего рода (de) с редкими исключениями среднего рода.",
		},
		formalCues: [
			{
				guideId: "nl/gender",
				bandId: "common",
				certainty: "usually",
				formationFilter: { pos: "NOUN" },
			},
		],
		examples: ["gebeurtenis", "kennis", "betekenis", "geschiedenis"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "-ster",
		kind: "Suffix",
		derivedPos: "NOUN",
		derivedGender: "Com",
		gloss: {
			en: "female agent or performer noun",
			ru: "женское лицо-деятель",
		},
		coreFunction: {
			en: "Derives feminine person and occupation nouns from verbal stems.",
			ru: "Образует существительные женского рода со значением деятеля от глагольных основ.",
		},
		formalCues: [
			{
				guideId: "nl/gender",
				bandId: "common",
				certainty: "always",
				formationFilter: { pos: "NOUN" },
			},
		],
		examples: ["schrijfster", "speelster", "werkster", "verkoopster"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "-ig",
		kind: "Suffix",
		derivedPos: "ADJ",
		gloss: {
			en: "-y / having or marked by",
			ru: "обладающий признаком («-истый/-ный»)",
		},
		coreFunction: {
			en: "Derives adjectives expressing possession of or characterization by a noun's trait.",
			ru: "Образует прилагательные со значением обладания признаком основы.",
		},
		examples: ["rustig", "zonnig", "nodig", "handig"],
	}),

	// ── Dutch compound interfixes (`tussenklank`, `dutchInterfixes`) ──
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "-s-",
		kind: "Interfix",
		showFormations: true,
		gloss: {
			en: "compound linking sound (tussen-s)",
			ru: "соединительный звук сложного слова (-s-)",
		},
		coreFunction: {
			en: "Frequent Dutch compound linker heard between two compound elements; adds no standalone meaning.",
			ru: "Частый соединительный элемент нидерландских сложных слов; отдельного значения не несёт.",
		},
		examples: ["stadspark", "verkeerslicht", "bedrijfsleven"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "-en-",
		kind: "Interfix",
		showFormations: true,
		gloss: {
			en: "compound linking element (tussen-n / -en-)",
			ru: "соединительный элемент сложного слова (-en-)",
		},
		coreFunction: {
			en: "Written -en- linking compounds whose first noun takes an -en plural.",
			ru: "Соединительный элемент -en- после существительных с множественным числом на -en.",
		},
		examples: ["bloemenpot", "pannenkoek", "boekenkast"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "-e-",
		kind: "Interfix",
		showFormations: true,
		gloss: {
			en: "compound linking element (tussen-e)",
			ru: "соединительный элемент сложного слова (-e-)",
		},
		coreFunction: {
			en: "Links compounds where the first element has no -en plural, is unique, or is a verbal or adjectival stem.",
			ru: "Соединительный элемент в сложных словах без мн. ч. на -en либо после глагольных и адъективных основ.",
		},
		examples: ["zonneschijn", "hoogtepunt", "liefdesbrief"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "-er-",
		kind: "Interfix",
		showFormations: true,
		gloss: {
			en: "compound linking element (-er-)",
			ru: "соединительный элемент сложного слова (-er-)",
		},
		coreFunction: {
			en: "Links compounds after nouns taking an -eren plural.",
			ru: "Соединительный элемент после существительных с множественным числом на -eren.",
		},
		examples: ["eierdoos", "kinderkamer", "bladerdak"],
	}),

	// ── Dutch citation endings (`dutchMorphemePolicy`) ──
	singleSenseMorpheme({
		language: "nl",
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
			en: "Marks the Dutch verb infinitive; shortens to -n in monosyllabic vowel-stem verbs.",
			ru: "Окончание нидерландского инфинитива; сокращается до -n у односложных глаголов с основой на гласный.",
		},
		examples: ["werken", "lopen", "zien", "doen"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: zeroEndingCanonicalForm,
		kind: "Ending",
		showFormations: false,
		gloss: {
			en: "zero citation ending (uninflected base stem)",
			ru: "нулевое окончание начальной формы",
		},
		coreFunction: {
			en: "Marks the empty inflectional slot on a bare Dutch noun or adjective base form, where plural -en/-s or attributive -e attach.",
			ru: "Обозначает пустую позицию окончания у начальной формы существительного или прилагательного, куда присоединяются -en/-s или -e.",
		},
		examples: ["huis", "boek", "groot", "mooi"],
	}),
];
