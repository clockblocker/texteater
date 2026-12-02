import { indexIn, type PlainTextLanguageRules } from "./types.js";

const dutchCardinals = [
	"een",
	"twee",
	"drie",
	"vier",
	"vijf",
	"zes",
	"zeven",
	"acht",
	"negen",
	"tien",
	"elf",
	"twaalf",
	"dertien",
	"veertien",
	"vijftien",
	"zestien",
	"zeventien",
	"achttien",
	"negentien",
	"twintig",
];

const dutchOrdinals = [
	"eerste",
	"tweede",
	"derde",
	"vierde",
	"vijfde",
	"zesde",
	"zevende",
	"achtste",
	"negende",
	"tiende",
	"elfde",
	"twaalfde",
	"dertiende",
	"veertiende",
	"vijftiende",
	"zestiende",
	"zeventiende",
	"achttiende",
	"negentiende",
];

const dutchUnits = dutchCardinals.slice(0, 9);
const dutchTens = [
	"twintig",
	"dertig",
	"veertig",
	"vijftig",
	"zestig",
	"zeventig",
	"tachtig",
	"negentig",
];

const dutchTensPattern = new RegExp(
	`^(?:(één|${dutchUnits.join("|")})[eë]n)?(${dutchTens.join("|")})(?:ste)?$`,
	"u",
);

/** `eenentwintig`, `tweeëntwintigste`, `dertigste`: Dutch 20–99 cardinals and ordinals. */
function dutchTensNumber(token: string): number | undefined {
	const match = dutchTensPattern.exec(token);
	if (match === null) return undefined;
	const tens = (dutchTens.indexOf(match[2] ?? "") + 2) * 10;
	if (match[1] === undefined) return tens;
	const unitWord = match[1] === "één" ? "een" : match[1];
	const unit = dutchUnits.indexOf(unitWord);
	return unit < 0 ? undefined : tens + unit + 1;
}

function parseDutchNumber(token: string): number | undefined {
	if (token === "één") return 1;
	return (
		indexIn(dutchCardinals, token) ??
		indexIn(dutchOrdinals, token) ??
		dutchTensNumber(token)
	);
}

export const dutchPlainTextRules: PlainTextLanguageRules = {
	headingLevels: {
		hoofdstuk: "Chapter",
		deel: "Part",
		boek: "Part",
		afdeling: "Part",
	},
	headingAliases: {
		"hfst.": "hoofdstuk",
	},
	ordinalArticles: ["het", "de"],
	ordinalWordPatterns: [
		"\\p{L}+ste",
		"(?:twee|der|vier|vijf|zes|zeven|negen|tien|elf|twaalf|dertien|veertien|vijftien|zestien|zeventien|achttien|negentien)de",
		"laatste",
	],
	illustrationMarkers: ["Illustratie"],
	parseNumber: parseDutchNumber,
};
