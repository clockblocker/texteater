/**
 * The affix test on a fossil-prone prefix (system ADR 0051, #1243), which
 * German `segment.inConstituents` and `segment.inMorphemes` ask before a
 * cut of `ge-` stays, in the stage `breakdown-words`.
 *
 * A dictionary's word-formation analysis (the DWDS Wortzerlegung, else the
 * Wiktionary etymology) must cut the prefix off this word. Asked yes or no,
 * jev answered near chance on the words it decides (#1241 round 6), so it
 * is one comparative question (round 7): the cut, with the word it leaves
 * named by its headwords (`ge- + Schicht`), against no cut. The headwords
 * are the letters after the prefix as they stand, a noun's with its final
 * -e dropped or restored, and each with an umlaut undone, so a cut whose
 * base shows a changed vowel is named by the word it was made from. The
 * cut stays when its best candidate outweighs no cut: the headwords are
 * spellings of one candidate, so their weights are not summed (summed,
 * the spellings no dictionary lists carried a fossil's cut past half).
 *
 * Its examples are no Breakdown case (#693).
 */
import * as Effect from "effect/Effect";
import { type Ask, type AskFailure, choice, choiceOf } from "../../ask.js";
import { withoutUmlaut } from "./forms.js";
import type { Whole } from "./targets.js";
import type { WordAnalysis } from "./word-analyses.js";

/**
 * The prefixes that fossilized inside many simple words, so a cut there
 * must pass the affix test: `ge-`, which Gefahr keeps, its base having
 * died out (#1241 round 6).
 */
const affixTestedPrefixes: ReadonlySet<string> = new Set(["ge-"]);

/** Whether a prefix's cut must pass the affix test before it stays. */
export const isAffixTested = (prefix: string) =>
	affixTestedPrefixes.has(prefix);

const capitalized = (word: string) =>
	word.charAt(0).toLocaleUpperCase("de") + word.slice(1);

/**
 * The headwords the letters after a prefix may stand for, as they stand
 * first, then with an umlaut undone. A noun's are capitalized, and since a
 * noun drops or keeps its final -e inside a word, each also comes with it
 * restored or, when at least three letters stay, without it (`müt` gives
 * Müt, Müte, Mut and Mute; `schichte` Schichte and Schicht).
 */
export function baseHeadwords(
	letters: string,
	noun: boolean,
): readonly string[] {
	if (!noun) {
		const shown = letters.toLocaleLowerCase("de");
		return [...new Set([shown, withoutUmlaut(shown)])];
	}
	const shown = capitalized(letters);
	const forms = [
		shown,
		shown.endsWith("e")
			? shown.length >= 4
				? shown.slice(0, -1)
				: shown
			: `${shown}e`,
	];
	return [...new Set([...forms, ...forms.map(withoutUmlaut)])];
}

/** The comparative question's instructions. */
export const prefixCutInstructions = (key: string, prefix: string) =>
	`Does modern German word formation (DWDS Wortzerlegung) split the prefix ${prefix} off \`${key}\` in its sense \`meaning\`, or is ${prefix} fused inside a simple stem?`;

/** The option that cuts the prefix off `headword`. */
export const prefixCutOption = (
	key: string,
	prefix: string,
	headword: string,
) =>
	`${prefix} + ${headword}: DWDS Wortzerlegung cuts ${prefix} off ${headword}, a real modern German word \`${key}\` was formed from (even if its sense specialized, like Gebell from bellen or Gebirge from Berg)`;

/** The option that keeps the prefix inside the word. */
export const keptPrefixOption = (key: string, prefix: string) =>
	`No cut: ${prefix} is fused inside \`${key}\` — none of the base words above is a word \`${key}\` was formed from, or its old base died out (like Geselle)`;

/**
 * Whether jev weighs the cut of `prefix` off the word, leaving `base`,
 * confirmed by the affix test: its best candidate outweighs no cut, in one
 * request; `noun` names the base's headwords as nouns.
 */
export const prefixCutConfirmed = Effect.fnUntraced(function* (
	prefix: string,
	base: { readonly letters: string; readonly noun: boolean },
	whole: Whole,
	ask: Ask,
): Effect.fn.Return<boolean, AskFailure> {
	const headwords = baseHeadwords(base.letters, base.noun);
	const answers = yield* ask({
		stage: "breakdown-words",
		state: whole.state,
		questions: {
			p_0: choice(prefixCutInstructions(whole.key, prefix), {
				...Object.fromEntries(
					headwords.map((headword, index) => [
						`c${index}`,
						prefixCutOption(whole.key, prefix, headword),
					]),
				),
				none: keptPrefixOption(whole.key, prefix),
			}),
		},
	});
	const { probabilities } = choiceOf(answers, "p_0");
	const best = Math.max(
		0,
		...headwords.map((_, index) => probabilities[`c${index}`] ?? 0),
	);
	return best > (probabilities.none ?? 0);
});

/** The affix-tested prefix an analysis cuts off first, with the letters it leaves, if any. */
export function testedPrefix(analysis: WordAnalysis | undefined) {
	const [first, ...rest] = analysis?.pieces ?? [];
	return first?.role === "Prefix" && isAffixTested(first.canonicalForm)
		? {
				prefix: first.canonicalForm,
				base: rest.map(({ letters }) => letters).join(""),
			}
		: undefined;
}
