import { indexIn, type PlainTextLanguageRules } from "./types.js";

const hebrewOrdinals = [
	"ראשון",
	"שני",
	"שלישי",
	"רביעי",
	"חמישי",
	"שישי",
	"שביעי",
	"שמיני",
	"תשיעי",
	"עשירי",
];

const hebrewFeminineOrdinals = [
	"ראשונה",
	"שנייה",
	"שלישית",
	"רביעית",
	"חמישית",
	"שישית",
	"שביעית",
	"שמינית",
	"תשיעית",
	"עשירית",
];

const hebrewLetterValues: Readonly<Record<string, number>> = {
	...Object.fromEntries(
		Array.from("אבגדהוזחט", (letter, index) => [letter, index + 1]),
	),
	...Object.fromEntries(
		Array.from("יכלמנסעפצ", (letter, index) => [letter, (index + 1) * 10]),
	),
	...Object.fromEntries(
		Array.from("קרשת", (letter, index) => [letter, (index + 1) * 100]),
	),
	ך: 20,
	ם: 40,
	ן: 50,
	ף: 80,
	ץ: 90,
};

/**
 * A Hebrew letter numeral: letters worth less and less, as in `קכ״ג` or
 * `ט״ו`. A word such as `אחד` does not read as one.
 */
function hebrewLetterNumber(token: string): number | undefined {
	const letters = token.replace(/[׳״'"]/gu, "");
	if (!/^[א-ת]{1,4}$/u.test(letters)) return undefined;
	const values = Array.from(
		letters,
		(letter) => hebrewLetterValues[letter] ?? 0,
	);
	const ordered = values.every(
		(value, index) => index === 0 || value <= (values[index - 1] ?? 0),
	);
	if (!ordered) return undefined;
	return values.reduce((total, value) => total + value, 0);
}

function parseHebrewNumber(token: string): number | undefined {
	return (
		indexIn(hebrewOrdinals, token) ??
		indexIn(hebrewFeminineOrdinals, token) ??
		hebrewLetterNumber(token)
	);
}

export const hebrewPlainTextRules: PlainTextLanguageRules = {
	headingLevels: {
		פרק: "Chapter",
		חלק: "Part",
		ספר: "Part",
	},
	parseNumber: parseHebrewNumber,
};
