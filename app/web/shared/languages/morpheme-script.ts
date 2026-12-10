/**
 * Isolate-safe per-language presentation flags for Breakdown & Morphemes UI
 * (ADR 0050, ADR 0051, Multilingual Council 6–0 consensus).
 *
 * Covers both currently active target languages (`de`, `nl`) and future
 * typologically diverse languages (`ru`, `ja`, `fi`, `ar`, `he`, `en`) so
 * every script's line-height, mark rail position, zero-ending policy,
 * headedness, and Arabic cursive tatweel joinery stay single-sourced.
 */

export type MorphemeRailPosition = "above" | "below";
export type MorphemeScriptClass =
	| "latin"
	| "cyrillic"
	| "japanese"
	| "hebrew"
	| "arabic";
export type HeadednessDirection = "rightmost" | "leftmost" | "mixed";

const NON_CONNECTING_ARABIC_LETTERS = /[اأإآءدذرزوؤةى]/u;
const ARABIC_DIACRITICS = /\p{Mn}/gu;
const ARABIC_LETTER = /\p{Script=Arabic}/u;

/** Whether a morphological zero ending (`∅` / `⬚`) should render visually. Only `ru` shows it. */
export function showZeroEndingFor(language: string): boolean {
	return language === "ru";
}

/** Where school marks sit relative to the word's glyphs (`below` for Japanese kanji+ruby safety). */
export function morphemeRailPositionFor(
	language: string,
): MorphemeRailPosition {
	return language === "ja" ? "below" : "above";
}

/** Default compound headedness for positional compound labels (`…Haus` / `Haus…`). */
export function defaultHeadednessForLanguage(
	language: string,
): HeadednessDirection {
	switch (language) {
		case "ar":
		case "he":
			return "leftmost";
		case "ru":
			return "mixed";
		default:
			return "rightmost";
	}
}

/** Script metric class driving per-script line-height, rail gap, and letter-spacing CSS tokens. */
export function morphemeScriptClassFor(language: string): MorphemeScriptClass {
	switch (language) {
		case "ru":
		case "uk":
		case "bg":
		case "sr":
			return "cyrillic";
		case "ja":
			return "japanese";
		case "he":
			return "hebrew";
		case "ar":
		case "fa":
		case "ur":
			return "arabic";
		default:
			return "latin";
	}
}

/** Returns the last base (non-diacritic) character of `text`, or null if empty. */
function lastBaseChar(text: string): string | null {
	const stripped = text.replace(ARABIC_DIACRITICS, "").trim();
	if (stripped.length === 0) return null;
	const chars = [...stripped];
	return chars.at(-1) ?? null;
}

/** Returns the first base (non-diacritic) character of `text`, or null if empty. */
function firstBaseChar(text: string): string | null {
	const stripped = text.replace(ARABIC_DIACRITICS, "").trim();
	if (stripped.length === 0) return null;
	const chars = [...stripped];
	return chars[0] ?? null;
}

function endsWithConnectingArabicLetter(text: string): boolean {
	const last = lastBaseChar(text);
	if (!last) return false;
	return (
		ARABIC_LETTER.test(last) && !NON_CONNECTING_ARABIC_LETTERS.test(last)
	);
}

function startsWithArabicLetter(text: string): boolean {
	const first = firstBaseChar(text);
	return first !== null && ARABIC_LETTER.test(first);
}

/**
 * Formats an Arabic morpheme segment inside a separated flex `<button>` using
 * conditional `tatweel` (`ـ`, U+0640) rather than illegal cross-button ZWJ:
 * - Prepends `ـ` ONLY when the preceding piece ends in a connecting Arabic letter
 *   (NOT in `[اأإآءدذرزوؤةى]`).
 * - Appends `ـ` ONLY when this piece ends in a connecting Arabic letter AND the
 *   following piece starts with an Arabic letter.
 */
export function formatMorphemeDisplayLetters(
	language: string,
	pieces: readonly { readonly letters: string }[],
	index: number,
): string {
	const current = pieces[index]?.letters ?? "";
	if (language !== "ar" || current.length === 0) return current;
	const prev = index > 0 ? (pieces[index - 1]?.letters ?? "") : "";
	const next =
		index + 1 < pieces.length ? (pieces[index + 1]?.letters ?? "") : "";
	const lead =
		prev.length > 0 &&
		startsWithArabicLetter(current) &&
		endsWithConnectingArabicLetter(prev)
			? "ـ"
			: "";
	const trail =
		next.length > 0 &&
		endsWithConnectingArabicLetter(current) &&
		startsWithArabicLetter(next)
			? "ـ"
			: "";
	return `${lead}${current}${trail}`;
}
