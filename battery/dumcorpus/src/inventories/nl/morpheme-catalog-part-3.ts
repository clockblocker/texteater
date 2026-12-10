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
			en: "Derives privative adjectives meaning 'without X' (werkloos, zinloos, eindeloos, hulpeloos).",
			ru: "Образует прилагательные отсутствия признака (werkloos, zinloos, eindeloos).",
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
			en: "Derives qualitative adjectives of tendency or manner (langzaam, spaarzaam, werkzaam, opmerkzaam).",
			ru: "Образует прилагательные склонности или способа (langzaam, spaarzaam, werkzaam).",
		},
		examples: ["langzaam", "spaarzaam", "werkzaam", "opmerkzaam"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "-nis",
		kind: "Suffix",
		derivedPos: "NOUN",
		gloss: {
			en: "event, result, or state noun (mostly de)",
			ru: "событие, результат или состояние (чаще de)",
		},
		coreFunction: {
			en: "Derives nouns of event, result, or knowledge from verbs and adjectives (de gebeurtenis, de kennis, de betekenis; neuter: het vonnis).",
			ru: "Образует существительные события/знания (de gebeurtenis, de kennis, de betekenis).",
		},
		examples: ["gebeurtenis", "kennis", "betekenis", "geschiedenis"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "-ster",
		kind: "Suffix",
		derivedPos: "NOUN",
		derivedGender: "Com",
		gloss: {
			en: "female agent or performer noun (always de)",
			ru: "женское лицо-деятель (всегда de)",
		},
		coreFunction: {
			en: "Derives feminine person/occupation nouns from verbs (schrijven → schrijfster, zingen → zangeres/spelen → speelster).",
			ru: "Образует существительные женского рода со значением деятеля (schrijfster, werkster, speelster).",
		},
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
			en: "Derives adjectives meaning 'having X' from nouns (rust → rustig, zon → zonnig, haast → haastig).",
			ru: "Образует прилагательные «имеющий X» (rustig, zonnig, nodig, handig).",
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
			en: "Frequent Dutch compound linker heard between two compound elements (stadspark, bedrijfsleven, verkeerslicht).",
			ru: "Частый соединительный элемент нидерландских сложных слов (stadspark, verkeerslicht).",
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
			en: "Written -en- linking compounds whose first noun takes an -en plural (bloemenpot, pannenkoek, boekenkast).",
			ru: "Соединительный элемент -en- после существительных с мн. ч. на -en (bloemenpot, pannenkoek, boekenkast).",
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
			en: "Links compounds where the first element has no -en plural or is unique/verbal (zonneschijn, koninginnedag, rijstebrij).",
			ru: "Соединительный элемент -e- в сложных словах без мн. ч. на -en (zonneschijn, hoogtepunt).",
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
			en: "Links compounds after nouns with an -eren plural (eierdoos, kinderkamer, bladerdak).",
			ru: "Соединительный элемент после существительных с мн. ч. на -eren (eierdoos, kinderkamer).",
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
			en: "Marks the Dutch verb infinitive (werken, lopen); shortens to -n in monosyllabic verbs (zien, doen, gaan, staan, slaan).",
			ru: "Окончание нидерландского инфинитива (werken, lopen); сокращается до -n в односложных глаголах (zien, doen, gaan).",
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
			en: "Marks the empty inflectional slot on a bare Dutch noun or adjective base form (huis, groot), where plural -en/-s or adjective -e attach.",
			ru: "Обозначает нулевое окончание начальной формы существительного или прилагательного (huis, groot).",
		},
		examples: ["huis", "boek", "groot", "mooi"],
	}),
];
