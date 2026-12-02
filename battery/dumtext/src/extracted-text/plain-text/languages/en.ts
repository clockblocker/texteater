import { indexIn, type PlainTextLanguageRules } from "./types.js";

const englishCardinals = [
	"one",
	"two",
	"three",
	"four",
	"five",
	"six",
	"seven",
	"eight",
	"nine",
	"ten",
	"eleven",
	"twelve",
	"thirteen",
	"fourteen",
	"fifteen",
	"sixteen",
	"seventeen",
	"eighteen",
	"nineteen",
	"twenty",
];

const englishOrdinals = [
	"first",
	"second",
	"third",
	"fourth",
	"fifth",
	"sixth",
	"seventh",
	"eighth",
	"ninth",
	"tenth",
	"eleventh",
	"twelfth",
	"thirteenth",
	"fourteenth",
	"fifteenth",
	"sixteenth",
	"seventeenth",
	"eighteenth",
	"nineteenth",
	"twentieth",
];

function parseEnglishNumber(token: string): number | undefined {
	return indexIn(englishCardinals, token) ?? indexIn(englishOrdinals, token);
}

export const englishPlainTextRules: PlainTextLanguageRules = {
	headingLevels: {
		chapter: "Chapter",
		part: "Part",
		book: "Part",
		volume: "Part",
	},
	headingAliases: {
		"chap.": "chapter",
	},
	headingPreArticles: ["the"],
	ordinalArticles: ["the"],
	ordinalWordPatterns: ["\\p{L}+(?:st|nd|rd|th)", "last", "final"],
	illustrationMarkers: ["Illustration"],
	parseNumber: parseEnglishNumber,
};
