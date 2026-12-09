import { foldCase } from "dumling";

const HEBREW_NIQQUD_PATTERN = /[\u0591-\u05C7]/gu;
const ARABIC_DIACRITIC_PATTERN = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/gu;
const RUSSIAN_STRESS_MARK = /\u0301/gu;
const SEPARATION_MARKS = /[·|]/gu;

function normalizeWhitespace(text: string): string {
	return text.normalize("NFC").trim().replace(/\s+/gu, " ");
}

/**
 * German/Dutch/English display-form compatibility: ignores morphological
 * separation dots (`auf·machen` vs `aufmachen`), outer whitespace, and letter
 * case while preserving meaningful umlauts (`schon` ≠ `schön`).
 */
export function isLatinDisplayFormCompatible(
	language: "de" | "nl" | "en",
	hint: string,
	stored: string,
): boolean {
	const left = foldCase(
		normalizeWhitespace(hint).replace(SEPARATION_MARKS, ""),
		language,
	);
	const right = foldCase(
		normalizeWhitespace(stored).replace(SEPARATION_MARKS, ""),
		language,
	);
	return left === right;
}

function normalizeHebrewPointed5Vowel(text: string): string {
	return normalizeWhitespace(text)
		.replace(/[\u0591-\u05AF\u05BD\u05BF\u05C4\u05C5\u05C7]/gu, "")
		.replace(/[\u05B0\u05BC]/gu, "")
		.replace(/[\u05B2\u05B7\u05B8]/gu, "\u05B7")
		.replace(/[\u05B1\u05B5\u05B6]/gu, "\u05B6")
		.replace(/[\u05B3\u05B9\u05BA]/gu, "\u05B9")
		.replace(/\u05B4/gu, "\u05B4")
		.replace(/\u05BB/gu, "\u05BB");
}

function stripHebrewNiqqud(text: string): string {
	return normalizeWhitespace(text).replace(HEBREW_NIQQUD_PATTERN, "");
}

function hebrewConsonantalSkeleton(text: string): string {
	const unpointed = stripHebrewNiqqud(text);
	if (unpointed.length <= 2) return unpointed;
	return `${unpointed[0]}${unpointed.slice(1, -1).replace(/[וי]/gu, "")}${unpointed.at(-1)}`;
}

/**
 * Hebrew Step-2 display-form compatibility (ADR 0059):
 * - When either form is unpointed, strips niqqud and allows ktiv male/haser
 *   matres lectionis equivalence.
 * - When both forms carry niqqud, applies Modern Israeli 5-vowel folding.
 */
export function isHebrewDisplayFormCompatible(
	hint: string,
	stored: string,
): boolean {
	const leftNorm = normalizeWhitespace(hint);
	const rightNorm = normalizeWhitespace(stored);
	if (leftNorm === rightNorm) return true;
	const leftPointed = HEBREW_NIQQUD_PATTERN.test(leftNorm);
	HEBREW_NIQQUD_PATTERN.lastIndex = 0;
	const rightPointed = HEBREW_NIQQUD_PATTERN.test(rightNorm);
	HEBREW_NIQQUD_PATTERN.lastIndex = 0;
	if (!leftPointed || !rightPointed) {
		const leftPlain = stripHebrewNiqqud(leftNorm);
		const rightPlain = stripHebrewNiqqud(rightNorm);
		if (leftPlain === rightPlain) return true;
		return (
			hebrewConsonantalSkeleton(leftPlain) ===
			hebrewConsonantalSkeleton(rightPlain)
		);
	}
	return (
		normalizeHebrewPointed5Vowel(leftNorm) ===
		normalizeHebrewPointed5Vowel(rightNorm)
	);
}

/**
 * Arabic Step-2 display-form compatibility (ADR 0059): if either side is
 * unvocalized, compares stripped consonantal strings (with alef tolerance);
 * if both are vocalized, requires vocalized agreement.
 */
export function isArabicDisplayFormCompatible(
	hint: string,
	stored: string,
): boolean {
	const leftNorm = normalizeWhitespace(hint);
	const rightNorm = normalizeWhitespace(stored);
	if (leftNorm === rightNorm) return true;
	const leftVocalized = ARABIC_DIACRITIC_PATTERN.test(leftNorm);
	ARABIC_DIACRITIC_PATTERN.lastIndex = 0;
	const rightVocalized = ARABIC_DIACRITIC_PATTERN.test(rightNorm);
	ARABIC_DIACRITIC_PATTERN.lastIndex = 0;
	if (!leftVocalized || !rightVocalized) {
		const strip = (value: string) =>
			value.replace(ARABIC_DIACRITIC_PATTERN, "").replace(/[أإآ]/gu, "ا");
		return strip(leftNorm) === strip(rightNorm);
	}
	return false;
}

/**
 * Russian Step-2 display-form compatibility (ADR 0059): if either form omits
 * primary stress mark (`\u0301`), compares unstressed forms with `ё`→`е`
 * tolerance; if both mark stress, requires exact stress agreement (keeping
 * `за́мок` ≠ `замо́к` distinct).
 */
export function isRussianDisplayFormCompatible(
	hint: string,
	stored: string,
): boolean {
	const leftNorm = normalizeWhitespace(hint).toLocaleLowerCase("ru");
	const rightNorm = normalizeWhitespace(stored).toLocaleLowerCase("ru");
	if (leftNorm === rightNorm) return true;
	const leftStressed =
		RUSSIAN_STRESS_MARK.test(leftNorm) || leftNorm.includes("ё");
	RUSSIAN_STRESS_MARK.lastIndex = 0;
	const rightStressed =
		RUSSIAN_STRESS_MARK.test(rightNorm) || rightNorm.includes("ё");
	RUSSIAN_STRESS_MARK.lastIndex = 0;
	if (!leftStressed || !rightStressed) {
		const fold = (value: string) =>
			value.replace(RUSSIAN_STRESS_MARK, "").replace(/ё/gu, "е");
		return fold(leftNorm) === fold(rightNorm);
	}
	return false;
}

/**
 * Japanese Step-2 display-form compatibility (ADR 0059): folds Katakana to
 * Hiragana for kana reading comparisons while keeping distinct readings
 * (`あける` vs `ひらく`) strictly disjoint.
 */
export function isJapaneseDisplayFormCompatible(
	hint: string,
	stored: string,
): boolean {
	const toHiragana = (value: string) =>
		normalizeWhitespace(value).replace(/[\u30A1-\u30F6]/gu, (ch) =>
			String.fromCharCode(ch.charCodeAt(0) - 0x60),
		);
	return toHiragana(hint) === toHiragana(stored);
}
