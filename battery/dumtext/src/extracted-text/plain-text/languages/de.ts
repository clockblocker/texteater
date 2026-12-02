import { indexIn, type PlainTextLanguageRules } from "./types.js";

const germanCardinals = [
	"eins",
	"zwei",
	"drei",
	"vier",
	"fünf",
	"sechs",
	"sieben",
	"acht",
	"neun",
	"zehn",
	"elf",
	"zwölf",
	"dreizehn",
	"vierzehn",
	"fünfzehn",
	"sechzehn",
	"siebzehn",
	"achtzehn",
	"neunzehn",
	"zwanzig",
];

/** German ordinal stems, before the ending `-e`, `-es`, `-er`, `-en`. */
const germanOrdinals = [
	"erst",
	"zweit",
	"dritt",
	"viert",
	"fünft",
	"sechst",
	"siebent",
	"acht",
	"neunt",
	"zehnt",
	"elft",
	"zwölft",
	"dreizehnt",
	"vierzehnt",
	"fünfzehnt",
	"sechzehnt",
	"siebzehnt",
	"achtzehnt",
	"neunzehnt",
];

const germanUnits = ["ein", ...germanCardinals.slice(1, 9)];
const germanTens = [
	"zwanzig",
	"dreißig",
	"vierzig",
	"fünfzig",
	"sechzig",
	"siebzig",
	"achtzig",
	"neunzig",
];

const germanTensPattern = new RegExp(
	`^(?:(\\p{L}+?)und)?(${germanTens.join("|")})ste[snrm]?$`,
	"u",
);

/** `zweiundzwanzigste`, `dreißigstes`: German ordinals from 20 up. */
function germanTensOrdinal(token: string): number | undefined {
	const match = germanTensPattern.exec(token);
	if (match === null) return undefined;
	const tens = (germanTens.indexOf(match[2] ?? "") + 2) * 10;
	if (match[1] === undefined) return tens;
	const unit = germanUnits.indexOf(match[1]);
	return unit < 0 ? undefined : tens + unit + 1;
}

function parseGermanNumber(token: string): number | undefined {
	const ordinalStem = /^(\p{L}+?)(?:e|es|er|en|em)$/u.exec(token)?.[1];
	return (
		indexIn(germanCardinals, token) ??
		(ordinalStem === "siebt" ? 7 : undefined) ??
		indexIn(germanOrdinals, ordinalStem ?? "") ??
		germanTensOrdinal(token)
	);
}

export const germanPlainTextRules: PlainTextLanguageRules = {
	headingLevels: {
		kapitel: "Chapter",
		teil: "Part",
		buch: "Part",
		band: "Part",
	},
	ordinalArticles: ["das", "der", "die"],
	ordinalWordPatterns: ["\\p{L}+te[snrm]?", "letzte[snrm]?"],
	parseNumber: parseGermanNumber,
};
