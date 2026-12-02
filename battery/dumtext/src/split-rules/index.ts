import { germanSplitRules } from "./de.js";
import { englishSplitRules } from "./en.js";
import { frenchSplitRules } from "./fr.js";
import { dutchSplitRules } from "./nl.js";
import type { SplitLanguageRules } from "./types.js";

/**
 * Every language's sentence-splitting rules, composed into one
 * language-neutral splitter. Hebrew marks its abbreviations with gershayim,
 * not periods, so it adds no period-abbreviation rule.
 */
const splitLanguageRules: readonly SplitLanguageRules[] = [
	germanSplitRules,
	englishSplitRules,
	frenchSplitRules,
	dutchSplitRules,
];

const neverMatches = /$^/u;

function abbreviationPattern(abbreviation: string): string {
	return abbreviation
		.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")
		.replace(/\\\.(?=\p{L})/gu, "\\.\\s?");
}

const abbreviationAlternation = [
	"\\p{Script=Latin}",
	...new Set(
		splitLanguageRules.flatMap((rules) =>
			rules.sentenceInternalAbbreviations.map(abbreviationPattern),
		),
	),
].join("|");

/**
 * A piece ending in an abbreviation that never closes a Sentence (a title,
 * a reference, a sentence-internal connector) or in a single Latin letter
 * (an initial, French `M.`, German `z. B.`) continues into the next piece.
 * Leading apostrophes stay out of the boundary class so possessives and
 * contractions (`John's.`, `'t.`) are never mistaken for single-letter
 * abbreviations.
 */
export const sentenceInternalEnding = new RegExp(
	`(?:^|[\\s"„“‚‘»«›‹([])(?:${abbreviationAlternation})\\.$`,
	"u",
);

/**
 * Words that open a Sentence rather than following a German-style numeric
 * ordinal (`3.`): after one of them the number closed its Sentence.
 */
export const sentenceOpeningWords: ReadonlySet<string> = new Set(
	splitLanguageRules.flatMap((rules) => rules.sentenceOpeningWords),
);

const procliticSources = splitLanguageRules.flatMap(
	(rules) => rules.procliticOpenings ?? [],
);

/** A lowercase proclitic that validly opens a Sentence (`'s Morgens`). */
export const procliticOpening =
	procliticSources.length === 0
		? neverMatches
		: new RegExp(`^["'’„“‚‘»«›‹([]*(?:${procliticSources.join("|")})`, "u");

/**
 * Splits a single ICU piece where UAX #29 rule SB8 suppressed a break
 * between sentence-final punctuation and a proclitic opening (`'s`, `’t`).
 * Keeping the split before `continuesInto` lets abbreviations like
 * `o.a. 's Morgens` rejoin normally while real Sentence boundaries split.
 */
const procliticBoundary =
	procliticSources.length === 0
		? undefined
		: new RegExp(
				`([.!?…]["'“”‘’»«›‹)\\]]*\\s+)(?=["'’„“‚‘»«›‹([]*(?:${procliticSources.join("|")}))`,
				"gu",
			);

/** Splits an ICU piece at any SB8-suppressed proclitic Sentence boundary. */
export function splitAtProcliticBoundaries(piece: string): string[] {
	if (procliticBoundary === undefined) return [piece];
	const parts: string[] = [];
	let start = 0;
	for (const match of piece.matchAll(procliticBoundary)) {
		const splitAt = match.index + (match[1]?.length ?? 0);
		if (splitAt > start) {
			parts.push(piece.slice(start, splitAt));
			start = splitAt;
		}
	}
	if (start === 0) return [piece];
	if (start < piece.length) parts.push(piece.slice(start));
	return parts;
}
