/**
 * Pre-sense contender validation for German `segment.inConstituents`:
 * validates fossil-prone `ge-` prefix cuts (`prefixCutConfirmed`) and
 * non-hyphenated headed compound heads (`validHeadWords`) in parallel before
 * `senseChecked` runs, so invalid heads never pollute `breakdown-senses` or
 * discard valid linking-element runner-ups.
 */
import * as Effect from "effect/Effect";
import type { Ask, AskFailure } from "../../ask.js";
import { prefixCutConfirmed, testedPrefix } from "./prefix-cut.js";
import type { Whole } from "./targets.js";
import { headedKinds, type WordAnalysis } from "./word-analyses.js";
import { validHeadWords } from "./word-gates.js";
import { contendersOf, type Weighed } from "./word-senses.js";

/**
 * Minimum raw analysis-question probability a surviving option needs to be
 * promoted or enter `inPlay` after a heavier option is disqualified; keeps
 * rounding-noise cuts (`0.01`) from inflating past `contestFloor` when the
 * top pick fails (e.g. `Minister + ium`).
 */
const minFallbackWeight = 0.05;

type ContenderChecks = {
	readonly prefixes: Map<string, boolean>;
	readonly heads: Map<string, boolean>;
};

const prefixCheckId = (cut: {
	readonly prefix: string;
	readonly base: string;
}) => `${cut.prefix} ${cut.base}`;

/** The head letters of a non-hyphenated headed two-word compound, if any. */
function headedCompoundHead(
	analysis: WordAnalysis | undefined,
	kind: string,
): string | undefined {
	if (!headedKinds.has(kind) || analysis === undefined) return undefined;
	const [first, second, ...rest] = analysis.pieces;
	return rest.length === 0 &&
		first?.role === "Word" &&
		second?.role === "Word"
		? second.letters
		: undefined;
}

/** Unchecked fossil-prone prefixes and headed compound heads among `inPlay`. */
function uncheckedConstraints(
	inPlay: readonly Weighed[],
	kind: string,
	checked: ContenderChecks,
) {
	const prefixes = new Map<string, { prefix: string; base: string }>();
	const heads = new Set<string>();
	for (const { analysis } of inPlay) {
		const cut = testedPrefix(analysis);
		if (cut !== undefined && !checked.prefixes.has(prefixCheckId(cut)))
			prefixes.set(prefixCheckId(cut), cut);
		const head = headedCompoundHead(analysis, kind);
		if (head !== undefined && !checked.heads.has(head)) heads.add(head);
	}
	return { prefixes, heads };
}

/** Whether `analysis` failed any recorded contender validity check. */
function failedValidation(
	analysis: WordAnalysis | undefined,
	kind: string,
	checked: ContenderChecks,
): boolean {
	const cut = testedPrefix(analysis);
	if (cut !== undefined && checked.prefixes.get(prefixCheckId(cut)) === false)
		return true;
	const head = headedCompoundHead(analysis, kind);
	return head !== undefined && checked.heads.get(head) === false;
}

/**
 * Drops failed contenders and rounding-noise cuts, renormalizes surviving
 * probability mass, and promotes the heaviest viable survivor when `picked`
 * failed.
 */
function pruneContenders(
	options: readonly Weighed[],
	picked: WordAnalysis | undefined,
	rawWeight: ReadonlyMap<WordAnalysis | undefined, number>,
	kind: string,
	checked: ContenderChecks,
): {
	readonly options: readonly Weighed[];
	readonly picked: WordAnalysis | undefined;
	readonly changed: boolean;
} {
	const kept = options.filter(
		({ analysis }) => !failedValidation(analysis, kind, checked),
	);
	if (kept.length === options.length)
		return { options, picked, changed: false };
	const viable = kept.filter(
		({ analysis }) =>
			analysis === undefined ||
			(rawWeight.get(analysis) ?? 0) >= minFallbackWeight,
	);
	const total = viable.reduce((sum, { weight }) => sum + weight, 0);
	const normalized =
		total > 0
			? viable.map(({ analysis, weight }) => ({
					analysis,
					weight: weight / total,
				}))
			: viable;
	if (!failedValidation(picked, kind, checked))
		return { options: normalized, picked, changed: true };
	const [heaviest] = [...normalized].sort(
		(left, right) => right.weight - left.weight,
	);
	return {
		options: normalized,
		picked:
			heaviest !== undefined && heaviest.weight > 0
				? heaviest.analysis
				: undefined,
		changed: true,
	};
}

/**
 * Validates every structural constraint on the `inPlay` contenders before
 * `senseChecked`: fossil-prone `ge-` prefix cuts (`prefixCutConfirmed`) and
 * non-hyphenated headed compound heads (`validHeadWords`), in parallel.
 * Failed analyses leave `options`, remaining weights are renormalized so
 * `contestFloor` operates on surviving mass, and if `picked` failed the
 * heaviest surviving option above `minFallbackWeight` (else `none`) is
 * promoted and checked if newly exposed.
 */
export const withValidatedContenders = Effect.fnUntraced(function* (
	options: readonly Weighed[],
	picked: WordAnalysis | undefined,
	word: { readonly whole: Whole; readonly kind: string },
	ask: Ask,
): Effect.fn.Return<
	{
		readonly options: readonly Weighed[];
		readonly picked: WordAnalysis | undefined;
	},
	AskFailure
> {
	const rawWeight = new Map(
		options.map(({ analysis, weight }) => [analysis, weight]),
	);
	const checked: ContenderChecks = {
		prefixes: new Map(),
		heads: new Map(),
	};
	let currentOptions = options;
	let currentPicked = picked;

	while (true) {
		const inPlay =
			contendersOf(currentOptions) ??
			currentOptions.filter(({ analysis }) => analysis === currentPicked);
		const { prefixes, heads } = uncheckedConstraints(
			inPlay,
			word.kind,
			checked,
		);
		if (prefixes.size === 0 && heads.size === 0) break;

		const [prefixResults, headResults] = yield* Effect.all(
			[
				Effect.forEach(
					prefixes,
					([id, { prefix, base }]) =>
						Effect.map(
							prefixCutConfirmed(
								prefix,
								{ letters: base, noun: word.kind === "NOUN" },
								word.whole,
								ask,
							),
							(passed) => [id, passed] as const,
						),
					{ concurrency: "unbounded" },
				),
				heads.size > 0
					? validHeadWords([...heads], word.kind, word.whole, ask)
					: Effect.succeed(new Map<string, boolean>()),
			],
			{ concurrency: "unbounded" },
		);

		for (const [id, passed] of prefixResults)
			checked.prefixes.set(id, passed);
		for (const [head, passed] of headResults)
			checked.heads.set(head, passed);

		const pruned = pruneContenders(
			currentOptions,
			currentPicked,
			rawWeight,
			word.kind,
			checked,
		);
		currentOptions = pruned.options;
		currentPicked = pruned.picked;
		if (!pruned.changed) break;
	}

	return { options: currentOptions, picked: currentPicked };
});
