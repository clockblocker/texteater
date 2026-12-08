import { parseUnit, zeroEndingCanonicalForm } from "dumling";
import type * as Dumling from "dumling/types";
import type {
	BreakdownPiece,
	LinkTarget,
	ReadingKnowledge,
} from "./generated/types.js";
import type { RootMatcherRule } from "./languages/pack.js";
import {
	buildRootPattern,
	type FoldFn,
	foldWithOffsets,
	packMorphology,
	resolveAllowPostfixAfterEnding,
	resolveFold,
	resolveMatchRoot,
	resolveRootMatcher,
	splitsExpandedChar,
} from "./morphology-matching.js";

export type { RootMatcherRule } from "./languages/pack.js";
export { buildRootPattern } from "./morphology-matching.js";

/**
 * What a language says about its Morphemic Breakdowns beyond the mechanism
 * (ADR 0051), authored in dumcorpus or supplied via a language pack: the Kinds
 * whose citation form ends in the zero ending when it shows no overt one, its
 * overt ending allomorphs, and optional script-safe morphology hooks (#1394).
 */
export type MorphemePolicy = {
	readonly zeroEndingKinds: ReadonlySet<string>;
	/**
	 * The Ending Lemma each overt citation-ending spelling links to, an
	 * allomorph to its one Lemma (German `n` and `en` to `-en`). A
	 * spelling it doesn't list links to the Lemma spelled like it.
	 */
	readonly endings: ReadonlyMap<string, string>;
	/** Script-safe letter folding for alignment and root matching (overrides pack default). */
	readonly fold?: (text: string) => string;
	/** Per-language root-matching rule for Source/morpheme propagation. */
	readonly rootMatcher?: RootMatcherRule;
	/** Optional custom root matcher returning folded-text or original-text span. */
	readonly matchRoot?: (
		rootLetters: string,
		shown: string,
	) => { readonly start: number; readonly end: number } | undefined;
	/** POS-scoped citation endings shown as filler on Constituents. */
	readonly citationEndingsByKind?: {
		readonly [kind: string]: readonly string[] | undefined;
	};
	/** Whether a Postfix (e.g. Russian `-ся`) may stand after the word's Ending without appending `∅`. */
	readonly allowPostfixAfterEnding?: boolean;
};

/** The Knowledge of a stored Reading the walk reads: its Breakdown and Source. */
export type MorphemeSources = Pick<ReadingKnowledge, "breakdown" | "source">;

/**
 * The stored Knowledge of every Reading a link target resolves to that has
 * a Breakdown or a Source, in any order; none while the target is a pending
 * Unit Shadow or no Reading of its Lemma has either. A link names a Lemma,
 * never a Reading (ADR 0050), so the walk reads them all and keeps a split
 * only where they agree (ADR 0051).
 */
export type LookupMorphemeSources = (
	target: LinkTarget,
) => readonly MorphemeSources[];

/**
 * One piece of a Morphemic Breakdown as a Note shows it:
 *
 * - `Morpheme`: shown letters linked to a single Morpheme, as stored.
 * - `Merge`: 1-level non-linear merge atom (`Root × Transfix`, `Circumfix × Root`,
 *   `Root × Infix`) whose `letters` spell the continuous surface span while
 *   `parts` links to the merged Morpheme targets (#1394).
 * - `Unsplit`: a part whose own morphemes aren't known yet, shown as one
 *   chunk (ADR 0051's partial walk), linked to the part it stands for; a
 *   Source's letters the walk could not place have no link.
 * - `Filler`: punctuation such as a compound's hyphen.
 */
export type ShownMorpheme =
	| {
			readonly kind: "Morpheme";
			readonly letters: string;
			readonly target: LinkTarget;
	  }
	| {
			readonly kind: "Merge";
			readonly letters: string;
			readonly parts: readonly [LinkTarget, LinkTarget, ...LinkTarget[]];
	  }
	| {
			readonly kind: "Unsplit";
			readonly letters: string;
			readonly target?: LinkTarget;
	  }
	| { readonly kind: "Filler"; readonly letters: string };

/** Real chains are short; a longer one is a cycle or bad data. */
const maxDepth = 8;

const endingKindByLanguage = new Map<Dumling.Language, boolean>();

/**
 * Whether `language` defines a `Morpheme/Ending` route in Dumling (German
 * does; Hebrew uses `Transfix` and has no `Ending`).
 */
function hasEndingKind(language: Dumling.Language): boolean {
	const cached = endingKindByLanguage.get(language);
	if (cached !== undefined) return cached;
	const supported = parseUnit({
		unitKind: "Lemma",
		language,
		family: "Morpheme",
		kind: "Ending",
		canonicalForm: zeroEndingCanonicalForm,
		coreFeatures: {},
	}).success;
	endingKindByLanguage.set(language, supported);
	return supported;
}

const isEnding = (piece: ShownMorpheme) =>
	piece.kind === "Morpheme" &&
	piece.target.family === "Morpheme" &&
	piece.target.kind === "Ending";

const isPostfixKind = (kind: string) => kind === "Postfix";

const isPostfix = (piece: ShownMorpheme) =>
	piece.kind === "Morpheme" &&
	piece.target.family === "Morpheme" &&
	isPostfixKind(piece.target.kind);

const isZeroEnding = (piece: ShownMorpheme) =>
	isEnding(piece) && piece.letters.length === 0;

/** A link target's identity for the cycle guard. */
const keyOf = (target: LinkTarget) =>
	`${target.family}/${target.kind}/${target.canonicalForm}`;

/** The stored morphemes as shown pieces: a filler is punctuation; a parts atom is a Merge. */
const storedPieces = (pieces: readonly BreakdownPiece[]): ShownMorpheme[] =>
	pieces.map((piece) => {
		if ("parts" in piece) {
			return {
				kind: "Merge",
				letters: piece.letters,
				parts: piece.parts,
			};
		}
		return piece.target === undefined
			? { kind: "Filler", letters: piece.letters }
			: {
					kind: "Morpheme",
					letters: piece.letters,
					target: piece.target,
				};
	});

/**
 * The part's inherited pieces kept under its shown letters, read from the
 * start: each piece keeps the shown letters it covers, so case, umlaut and
 * truncation follow the owner (`Gäst` of `gast`, `Gesell` of `gesell · e`,
 * `Lauf` of `lauf · en`, `gebirg` of `Merge("Gebirge", [Circumfix, Root])`).
 * A part's zero ending is dropped, and so is a piece past the shown letters.
 * Undefined when the letters don't line up.
 */
function alignFromStart(
	inherited: readonly ShownMorpheme[],
	shown: string,
	foldFn: FoldFn,
): ShownMorpheme[] | undefined {
	const shownFolded = foldWithOffsets(shown, foldFn);
	const result: ShownMorpheme[] = [];
	let position = 0;
	for (const piece of inherited) {
		const pieceFolded = foldFn(piece.letters);
		if (pieceFolded.length === 0) continue;
		if (position >= shownFolded.text.length) break;
		const take = Math.min(
			pieceFolded.length,
			shownFolded.text.length - position,
		);
		const end = position + take;
		if (
			splitsExpandedChar(shownFolded, end) ||
			shownFolded.text.slice(position, end) !== pieceFolded.slice(0, take)
		)
			return undefined;
		const origStart = shownFolded.starts[position] ?? shown.length;
		const origEnd = shownFolded.ends[end - 1] ?? origStart;
		result.push({ ...piece, letters: shown.slice(origStart, origEnd) });
		position = end;
	}
	return position === shownFolded.text.length ? result : undefined;
}

/**
 * Strips any `Transfix` from inherited pieces before a `Source` walk (#1394):
 * walking through `Source` must never inherit a base word's `Transfix` (e.g.
 * passive participle `כתוב` ← `כתב` must not inherit `פָּעַל`).
 */
function stripTransfixesForSourceWalk(inherited: readonly ShownMorpheme[]): {
	readonly pieces: ShownMorpheme[];
	readonly strippedTransfix: boolean;
} {
	let strippedTransfix = false;
	const pieces: ShownMorpheme[] = [];
	for (const piece of inherited) {
		if (
			piece.kind === "Morpheme" &&
			piece.target.family === "Morpheme" &&
			piece.target.kind === "Transfix"
		) {
			strippedTransfix = true;
			continue;
		}
		if (piece.kind === "Merge") {
			const kept = piece.parts.filter(
				(part) =>
					!(part.family === "Morpheme" && part.kind === "Transfix"),
			);
			if (kept.length !== piece.parts.length) {
				strippedTransfix = true;
				if (kept.length === 1 && kept[0] !== undefined) {
					pieces.push({
						kind: "Morpheme",
						letters: piece.letters,
						target: kept[0],
					});
				} else if (kept.length >= 2) {
					const [first, second, ...rest] = kept;
					if (first !== undefined && second !== undefined) {
						pieces.push({
							kind: "Merge",
							letters: piece.letters,
							parts: [first, second, ...rest],
						});
					}
				}
				continue;
			}
		}
		pieces.push(piece);
	}
	return { pieces, strippedTransfix };
}

/**
 * A Source's base found inside the word by its Root alone, its vowels
 * free to alternate (ADR 0051: `gesungen` inherits the Root `sing` through
 * its Surface `sung`). The letters around it stay unsplit and unlinked.
 * Undefined unless exactly one Root is found exactly once.
 */
function alignByRoot(
	inherited: readonly ShownMorpheme[],
	shown: string,
	walk: Walk,
): ShownMorpheme[] | undefined {
	const roots = inherited.filter(
		(piece): piece is Extract<ShownMorpheme, { kind: "Morpheme" }> =>
			piece.kind === "Morpheme" &&
			piece.target.family === "Morpheme" &&
			piece.target.kind === "Root",
	);
	const [root] = roots;
	if (roots.length !== 1 || root === undefined) return undefined;
	const around = (letters: string): ShownMorpheme[] =>
		letters.length > 0 ? [{ kind: "Unsplit", letters }] : [];

	const customMatch = resolveMatchRoot(walk.language, walk.policy.matchRoot);
	if (customMatch) {
		const matched = customMatch(root.letters, shown);
		if (
			matched === undefined ||
			matched.start < 0 ||
			matched.end <= matched.start ||
			matched.end > shown.length
		)
			return undefined;
		return [
			...around(shown.slice(0, matched.start)),
			{ ...root, letters: shown.slice(matched.start, matched.end) },
			...around(shown.slice(matched.end)),
		];
	}

	const rule = resolveRootMatcher(walk.language, walk.policy.rootMatcher);
	if (rule === undefined) return undefined;
	const foldFn = resolveFold(walk.language, walk.policy.fold);
	const pattern = buildRootPattern(root.letters, walk.language, rule, foldFn);
	if (pattern.length === 0) return undefined;
	const shownFolded = foldWithOffsets(shown, foldFn);
	const matches = [...shownFolded.text.matchAll(new RegExp(pattern, "gu"))];
	const [match] = matches;
	if (matches.length !== 1 || match?.index === undefined) return undefined;
	const start = match.index;
	const end = start + match[0].length;
	if (
		end <= start ||
		splitsExpandedChar(shownFolded, start) ||
		splitsExpandedChar(shownFolded, end)
	)
		return undefined;
	const origStart = shownFolded.starts[start] ?? 0;
	const origEnd = shownFolded.ends[end - 1] ?? origStart;
	return [
		...around(shown.slice(0, origStart)),
		{ ...root, letters: shown.slice(origStart, origEnd) },
		...around(shown.slice(origEnd)),
	];
}

type Walk = {
	readonly language: Dumling.Language;
	readonly policy: MorphemePolicy;
	readonly lookup: LookupMorphemeSources;
	readonly seen: ReadonlySet<string>;
};

/**
 * The pieces a part contributes under its shown letters: its own walked
 * morphemes, kept under those letters, or one unsplit chunk while they
 * aren't known or don't line up.
 */
function partPieces(
	target: LinkTarget,
	shown: string,
	walk: Walk,
	byRoot: boolean,
): ShownMorpheme[] {
	const chunk: ShownMorpheme[] = [
		{ kind: "Unsplit", letters: shown, target },
	];
	const key = keyOf(target);
	if (walk.seen.has(key) || walk.seen.size >= maxDepth) return chunk;
	const inner = { ...walk, seen: new Set([...walk.seen, key]) };
	const foldFn = resolveFold(walk.language, walk.policy.fold);
	const placed = walk.lookup(target).map((sources) => {
		const inherited = walked(
			sources,
			target.canonicalForm,
			target.kind,
			inner,
		);
		if (inherited === undefined) return undefined;
		if (byRoot) {
			const { pieces, strippedTransfix } =
				stripTransfixesForSourceWalk(inherited);
			if (strippedTransfix) return alignByRoot(pieces, shown, walk);
			return (
				alignFromStart(pieces, shown, foldFn) ??
				alignByRoot(pieces, shown, walk)
			);
		}
		return alignFromStart(inherited, shown, foldFn);
	});
	// Readings of one Lemma whose splits differ (`Wachstube` 💂 `wach ·
	// stub · e`, 🕯 `wachs · tub · e`) leave the part unsplit, never guessed.
	const [first] = placed;
	return first !== undefined &&
		placed.every((pieces) => sameShown(pieces, first))
		? first
		: chunk;
}

/** A shown piece's link for comparing splits; "" when it has none. */
const linkKey = (piece: ShownMorpheme) => {
	if (piece.kind === "Filler") return "";
	if (piece.kind === "Merge") return piece.parts.map(keyOf).join("×");
	return piece.target === undefined ? "" : keyOf(piece.target);
};

/** Whether two walked splits show the same letters linked to the same targets. */
function sameShown(
	left: readonly ShownMorpheme[] | undefined,
	right: readonly ShownMorpheme[],
): boolean {
	return (
		left !== undefined &&
		left.length === right.length &&
		left.every((piece, index) => {
			const other = right[index];
			return (
				other !== undefined &&
				piece.kind === other.kind &&
				piece.letters === other.letters &&
				linkKey(piece) === linkKey(other)
			);
		})
	);
}

/**
 * Whether an unlinked filler at `index` inside `constituents` is the word's
 * citation ending: normally at the very end, or immediately before a trailing
 * `Postfix` when `allowPostfixAfterEnding` is enabled (e.g. Russian `-ть + -ся`).
 */
function isCitationEndingFiller(
	constituents: readonly BreakdownPiece[],
	index: number,
	letters: string,
	ownerKind: string,
	walk: Walk,
): boolean {
	if (!/\p{L}/u.test(letters) || !hasEndingKind(walk.language)) return false;
	const allowPostfix = resolveAllowPostfixAfterEnding(
		walk.language,
		walk.policy.allowPostfixAfterEnding,
	);
	const lastIndex = constituents.length - 1;
	const last = constituents[lastIndex];
	const beforeTrailingPostfix =
		allowPostfix &&
		index === lastIndex - 1 &&
		last !== undefined &&
		"target" in last &&
		last.target !== undefined &&
		last.target.family === "Morpheme" &&
		isPostfixKind(last.target.kind);
	if (index !== lastIndex && !beforeTrailingPostfix) return false;
	const byKind =
		walk.policy.citationEndingsByKind ??
		packMorphology(walk.language)?.citationEndingsByKind;
	if (byKind !== undefined) {
		const allowed = byKind[ownerKind];
		if (allowed !== undefined) return allowed.includes(letters);
	}
	return true;
}

/**
 * A word's Morphemic Breakdown before its own Ending is settled: stored
 * morphemes as they are, else the walk up its Constituents, else through its
 * Source. Undefined when it has none of them.
 */
function walked(
	sources: MorphemeSources,
	canonicalForm: string,
	ownerKind: string,
	walk: Walk,
): ShownMorpheme[] | undefined {
	const stored = sources.breakdown?.morphemes;
	if (stored !== undefined) return storedPieces(stored);
	const constituents = sources.breakdown?.constituents;
	if (constituents !== undefined)
		return constituents.flatMap((piece, index): ShownMorpheme[] => {
			if ("parts" in piece) {
				return [
					{
						kind: "Merge",
						letters: piece.letters,
						parts: piece.parts,
					},
				];
			}
			const { letters, target } = piece;
			if (target === undefined)
				return isCitationEndingFiller(
					constituents,
					index,
					letters,
					ownerKind,
					walk,
				)
					? [
							{
								kind: "Morpheme",
								letters,
								target: endingOf(
									walk.language,
									walk.policy.endings.get(letters) ??
										`-${letters}`,
								),
							},
						]
					: [{ kind: "Filler", letters }];
			if (target.family === "Morpheme")
				return [{ kind: "Morpheme", letters, target }];
			return partPieces(target, letters, walk, false);
		});
	const source = sources.source;
	if (source !== undefined)
		return partPieces(source.target, canonicalForm, walk, true);
	return undefined;
}

/** The Unit Shadow of an Ending Morpheme of `language`. */
function endingOf(language: Dumling.Language, canonicalForm: string) {
	// Sound: every caller guards `endingOf` with `hasEndingKind(language)`, so
	// `language` is guaranteed to define a `Morpheme/Ending` route.
	return {
		language,
		family: "Morpheme",
		kind: "Ending",
		canonicalForm,
	} as LinkTarget;
}

/**
 * A Reading's Morphemic Breakdown as its Note shows it (ADR 0051): its
 * stored morphemes, else the ones propagated up its Constituents or through
 * its Source.
 */
export function propagateMorphemes(
	owner: {
		readonly reading: Dumling.Reading;
		readonly knowledge: MorphemeSources;
	},
	lookup: LookupMorphemeSources,
	policy: MorphemePolicy,
): readonly ShownMorpheme[] | undefined {
	const { lemma } = owner.reading;
	const { language, family, kind } = lemma;
	if (family !== "Lexeme") return undefined;
	const stored = owner.knowledge.breakdown?.morphemes;
	if (stored !== undefined) return storedPieces(stored);
	const pieces = walked(owner.knowledge, lemma.canonicalForm, kind, {
		language,
		policy,
		lookup,
		seen: new Set(),
	});
	if (pieces === undefined) return undefined;
	// A zero ending inherited at the end is the part's, never the word's.
	const shown = pieces.filter((piece) => !isZeroEnding(piece));
	const last = shown.at(-1);
	if (last !== undefined && (isEnding(last) || last.kind === "Unsplit"))
		return shown;
	const allowPostfix = resolveAllowPostfixAfterEnding(
		language,
		policy.allowPostfixAfterEnding,
	);
	const beforeLast = shown.at(-2);
	if (
		allowPostfix &&
		last !== undefined &&
		isPostfix(last) &&
		beforeLast !== undefined &&
		isEnding(beforeLast)
	)
		return shown;
	return policy.zeroEndingKinds.has(kind) && hasEndingKind(language)
		? [
				...shown,
				{
					kind: "Morpheme",
					letters: "",
					target: endingOf(language, zeroEndingCanonicalForm),
				},
			]
		: shown;
}
