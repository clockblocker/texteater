import { foldCase } from "dumling";
import type * as Dumling from "dumling/types";
import type { RootMatcherRule } from "./languages/pack.js";
import { dumrelLanguagePacks } from "./languages/registry.js";

export type FoldFn = (text: string) => string;

export type FoldedText = {
	readonly text: string;
	readonly starts: readonly number[];
	readonly ends: readonly number[];
};

export function packMorphology(language: Dumling.Language) {
	const pack = dumrelLanguagePacks[language];
	return "morphology" in pack ? pack.morphology : undefined;
}

export function resolveFold(
	language: Dumling.Language,
	override?: FoldFn,
): FoldFn {
	if (override) return override;
	const packFold = packMorphology(language)?.fold;
	if (packFold) return packFold;
	return (text) => foldCase(text, language);
}

export function resolveRootMatcher(
	language: Dumling.Language,
	override?: RootMatcherRule,
): RootMatcherRule | undefined {
	return override ?? packMorphology(language)?.rootMatcher;
}

export function resolveMatchRoot(
	language: Dumling.Language,
	override?: (
		rootLetters: string,
		shown: string,
	) => { readonly start: number; readonly end: number } | undefined,
) {
	return override ?? packMorphology(language)?.matchRoot;
}

export function resolveAllowPostfixAfterEnding(
	language: Dumling.Language,
	override?: boolean,
): boolean {
	return (
		override ?? packMorphology(language)?.allowPostfixAfterEnding ?? false
	);
}

/**
 * Folds `original` while tracking each folded code unit back to its source
 * code-unit span so multi-character expansions (such as Dutch `Ĳ`/`ĳ` → `ij`)
 * and stripped combining marks never corrupt slices of `original`.
 */
export function foldWithOffsets(original: string, foldFn: FoldFn): FoldedText {
	let text = "";
	const starts: number[] = [];
	const ends: number[] = [];
	for (let index = 0; index < original.length; ) {
		const codePoint = original.codePointAt(index);
		if (codePoint === undefined) break;
		const raw = String.fromCodePoint(codePoint);
		const next = index + raw.length;
		const folded = foldFn(raw);
		if (folded.length === 0) {
			if (ends.length > 0) ends[ends.length - 1] = next;
		} else {
			text += folded;
			for (let offset = 0; offset < folded.length; offset++) {
				starts.push(index);
				ends.push(next);
			}
		}
		index = next;
	}
	return { text, starts, ends };
}

/** Whether `boundary` cuts inside one expanded source character (e.g. `Ĳ` → `ij`). */
export function splitsExpandedChar(
	folded: FoldedText,
	boundary: number,
): boolean {
	return (
		boundary > 0 &&
		boundary < folded.text.length &&
		folded.starts[boundary] === folded.starts[boundary - 1]
	);
}

const escapeRegex = (value: string) =>
	value.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");

function buildVowelAtom(rule: RootMatcherRule, optional = false): string {
	const digraphs = rule.vowelDigraphs ?? [];
	const vowelUnits = [
		...digraphs.map(escapeRegex),
		...(rule.vowels.length > 0
			? [`[${rule.vowels.replace(/[\\\]^-]/gu, "\\$&")}]`]
			: []),
	];
	const quantifier = optional ? "*" : "+";
	return vowelUnits.length > 0
		? `(?:${vowelUnits.join("|")})${quantifier}`
		: "";
}

function consonantToken(
	folded: string,
	index: number,
	letter: string,
	rule: RootMatcherRule,
	afterVowel: boolean,
): { readonly part: string; readonly nextIndex: number } {
	const alternation = rule.consonantAlternations?.[letter];
	let nextIndex = index + letter.length;
	const geminate = Boolean(rule.collapseGeminateConsonants && afterVowel);
	if (geminate) {
		// Collapse consecutive identical post-vocalic consonants (`pakk` -> `k{1,2}`).
		while (folded.startsWith(letter, nextIndex)) nextIndex += letter.length;
	}
	if (alternation !== undefined) {
		const branches = alternation.split("|").map(escapeRegex);
		const part = geminate
			? `(?:${branches.map((branch) => `${branch}{1,2}`).join("|")})`
			: `(?:${branches.join("|")})`;
		return { part, nextIndex };
	}
	const atom = escapeRegex(letter);
	return { part: geminate ? `${atom}{1,2}` : atom, nextIndex };
}

/**
 * Builds a regex source matching a Root's consonant skeleton while allowing
 * consecutive vowel runs (single vowels or multi-letter digraphs such as Dutch
 * `ij`) to alternate symmetrically, fleeting vowels to elide optionally, and
 * any consonant alternation group (including non-partition maps like Russian
 * `ч → ч|к|т|ц`) to stay wrapped in `(?:...)`.
 */
export function buildRootPattern(
	rootLetters: string,
	language: Dumling.Language,
	rule?: RootMatcherRule,
	foldFn: FoldFn = resolveFold(language),
): string {
	const activeRule = rule ?? resolveRootMatcher(language) ?? { vowels: "" };
	const digraphs = activeRule.vowelDigraphs ?? [];
	const fleeting = activeRule.fleetingVowels ?? "";
	const vowelAtom = buildVowelAtom(activeRule, false);
	const optionalVowelAtom = buildVowelAtom(activeRule, true);
	const folded = foldFn(rootLetters);
	const parts: string[] = [];
	let inVowelRun = false;
	let seenVowel = false;
	for (let index = 0; index < folded.length; ) {
		const digraph = digraphs.find((unit) => folded.startsWith(unit, index));
		if (digraph !== undefined) {
			if (!inVowelRun && vowelAtom.length > 0) parts.push(vowelAtom);
			inVowelRun = true;
			seenVowel = true;
			index += digraph.length;
			continue;
		}
		const codePoint = folded.codePointAt(index);
		if (codePoint === undefined) break;
		const letter = String.fromCodePoint(codePoint);
		if (activeRule.vowels.includes(letter)) {
			if (!inVowelRun && vowelAtom.length > 0) {
				parts.push(
					fleeting.includes(letter) ? optionalVowelAtom : vowelAtom,
				);
			}
			inVowelRun = true;
			seenVowel = true;
			index += letter.length;
		} else {
			inVowelRun = false;
			const step = consonantToken(
				folded,
				index,
				letter,
				activeRule,
				seenVowel,
			);
			parts.push(step.part);
			index = step.nextIndex;
		}
	}
	return parts.join("");
}
