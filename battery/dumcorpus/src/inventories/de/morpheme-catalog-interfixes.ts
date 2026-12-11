import {
	type MorphemeCatalogEntry,
	singleSenseMorpheme,
} from "../morpheme-catalog-types.js";

/**
 * Curated German compound interfixes (`Fugenelemente`) covering 100% of
 * `germanInterfixes` (`interfixes.ts`). Kept strictly distinct from suffixes
 * (`-er`, `-s`) and citation endings (`-e`, `-en`) via `kind: "Interfix"`
 * (ADR 0051, ADR 0054, ADR 0059).
 */
export const germanInterfixMorphemeCatalog: readonly MorphemeCatalogEntry[] = [
	singleSenseMorpheme({
		language: "de",
		canonicalForm: "-s-",
		kind: "Interfix",
		showFormations: true,
		gloss: {
			en: "compound linking element (Fugen-s)",
			ru: "соединительный элемент сложного слова (-s-)",
		},
		coreFunction: {
			en: "The most frequent German compound linker: required after suffixes like -ung, -heit, -keit, -schaft, -tät, -ion, and -tum, and common on masculine and neuter stems.",
			ru: "Самый частый соединительный элемент в немецких сложных словах: обязателен после -ung, -heit, -schaft, -ion, -tum и часто появляется у основ м. и ср. рода.",
		},
		examples: [
			"Arbeitsamt",
			"Geburtstag",
			"Zeitungsartikel",
			"Lebensmittel",
		],
	}),
	singleSenseMorpheme({
		language: "de",
		canonicalForm: "-es-",
		kind: "Interfix",
		showFormations: true,
		gloss: {
			en: "compound linking element (-es-)",
			ru: "соединительный элемент сложного слова (-es-)",
		},
		coreFunction: {
			en: "Links compounds historically derived from the masculine or neuter genitive singular ending -es; adds no standalone meaning.",
			ru: "Соединительный элемент, восходящий к родительному падежу ед. ч. на -es; отдельного значения не несёт.",
		},
		examples: ["Tageszeitung", "Landesgrenze", "Bundesland", "Jahreszeit"],
	}),
	singleSenseMorpheme({
		language: "de",
		canonicalForm: "-en-",
		kind: "Interfix",
		showFormations: true,
		gloss: {
			en: "compound linking element (-en-)",
			ru: "соединительный элемент сложного слова (-en-)",
		},
		coreFunction: {
			en: "Joins compounds after weak nouns, feminine nouns, and plural-shaped stems. Adds no standalone meaning.",
			ru: "Соединяет основы сложных слов после слабых существительных, существительных жен. рода и основ во мн. ч. Отдельного значения не несёт.",
		},
		examples: [
			"Meteoritenhagel",
			"Menschenrecht",
			"Frauenarzt",
			"Studentenwohnheim",
		],
	}),
	singleSenseMorpheme({
		language: "de",
		canonicalForm: "-n-",
		kind: "Interfix",
		showFormations: true,
		gloss: {
			en: "compound linking element (-n-)",
			ru: "соединительный элемент сложного слова (-n-)",
		},
		coreFunction: {
			en: "Frequent compound linker after feminine nouns ending in -e; adds no standalone meaning.",
			ru: "Частый соединительный элемент после существительных женского рода на -e; отдельного значения не несёт.",
		},
		examples: ["Sonnenblume", "Straßenbahn", "Blumenstrauß", "Wochenende"],
	}),
	singleSenseMorpheme({
		language: "de",
		canonicalForm: "-e-",
		kind: "Interfix",
		showFormations: true,
		gloss: {
			en: "compound linking element (-e-)",
			ru: "соединительный элемент сложного слова (-e-)",
		},
		coreFunction: {
			en: "Links compounds on plural-e nominal stems or bare verbal stems.",
			ru: "Соединяет основы существительных с множественным числом на -e или глагольные основы.",
		},
		examples: ["Tagebuch", "Gästehaus", "Hundehütte", "Haltestelle"],
	}),
	singleSenseMorpheme({
		language: "de",
		canonicalForm: "-er-",
		kind: "Interfix",
		showFormations: true,
		gloss: {
			en: "compound linking element (-er-)",
			ru: "соединительный элемент сложного слова (-er-)",
		},
		coreFunction: {
			en: "Links compounds whose first noun takes an -er plural, often accompanied by stem umlaut.",
			ru: "Соединительный элемент у существительных с множественным числом на -er, часто сопровождающийся умлаутом основы.",
		},
		examples: ["Kindergarten", "Bücherregal", "Wörterbuch", "Ländername"],
	}),
	singleSenseMorpheme({
		language: "de",
		canonicalForm: "-ens-",
		kind: "Interfix",
		showFormations: true,
		gloss: {
			en: "compound linking element (-ens-)",
			ru: "соединительный элемент сложного слова (-ens-)",
		},
		coreFunction: {
			en: "Links compounds after a small group of nouns with a historical -ens genitive singular.",
			ru: "Соединительный элемент у небольшой группы существительных с историческим родительным падежом на -ens.",
		},
		examples: [
			"Herzenswunsch",
			"Schmerzensgeld",
			"Friedensvertrag",
			"Namensschild",
		],
	}),
];
