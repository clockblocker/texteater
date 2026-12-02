import { germanPlainTextRules } from "./de.js";
import { englishPlainTextRules } from "./en.js";
import { hebrewPlainTextRules } from "./he.js";
import { dutchPlainTextRules } from "./nl.js";
import type { HeadingLevel, PlainTextLanguageRules } from "./types.js";

export type { HeadingLevel };

const plainTextLanguages: readonly PlainTextLanguageRules[] = [
	englishPlainTextRules,
	germanPlainTextRules,
	hebrewPlainTextRules,
	dutchPlainTextRules,
];

const neverMatches = /$^/u;

function escapeRegex(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
}

export const headingLevels: Readonly<Record<string, HeadingLevel>> =
	Object.assign(
		{},
		...plainTextLanguages.map((rules) => rules.headingLevels),
	);

export const headingAliases: Readonly<Record<string, string>> = Object.assign(
	{},
	...plainTextLanguages.map((rules) => rules.headingAliases ?? {}),
);

const headingKeywords = [
	...new Set([...Object.keys(headingLevels), ...Object.keys(headingAliases)]),
];

export const headingKeywordPattern = `(${headingKeywords
	.map(escapeRegex)
	.join("|")})`;

const preArticles = [
	...new Set(
		plainTextLanguages.flatMap((rules) => rules.headingPreArticles ?? []),
	),
];

export const headingPreArticlePattern =
	preArticles.length > 0
		? `(?:(?:${preArticles.map(escapeRegex).join("|")})\\s+)?`
		: "";

const ordinalArticles = [
	...new Set(
		plainTextLanguages.flatMap((rules) => rules.ordinalArticles ?? []),
	),
];

export const ordinalArticlePattern =
	ordinalArticles.length > 0
		? `(?:(?:${ordinalArticles.map(escapeRegex).join("|")})\\s+)?`
		: "";

const ordinalWordPatterns = plainTextLanguages.flatMap(
	(rules) => rules.ordinalWordPatterns ?? [],
);

export const ordinalWord =
	ordinalWordPatterns.length === 0
		? neverMatches
		: new RegExp(`^(?:${ordinalWordPatterns.join("|")})$`, "iu");

const illustrationMarkers = [
	...new Set(
		plainTextLanguages.flatMap((rules) => rules.illustrationMarkers ?? []),
	),
];

export const illustrationMarker =
	illustrationMarkers.length === 0
		? neverMatches
		: new RegExp(
				`^\\[(?:${illustrationMarkers.map(escapeRegex).join("|")})(?:[:.][^\\]]*)?\\]$`,
				"iu",
			);

export function parseLanguageNumber(token: string): number | undefined {
	for (const rules of plainTextLanguages) {
		const parsed = rules.parseNumber?.(token);
		if (parsed !== undefined) return parsed;
	}
	return undefined;
}
