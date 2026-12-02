import { foldCase, parseUnit, zeroEndingCanonicalForm } from "dumling";
import type * as Dumling from "dumling/types";
import type {
	BreakdownPiece,
	LinkTarget,
	ReadingKnowledge,
} from "./generated/types.js";

/**
 * What a language says about its Morphemic Breakdowns beyond the mechanism
 * (ADR 0051), authored in dumcorpus: the Kinds whose citation form ends in
 * the zero ending when it shows no overt one. A language that picks no
 * Ending Kind lists none.
 */
export type MorphemePolicy = {
	readonly zeroEndingKinds: ReadonlySet<string>;
	/**
	 * The Ending Lemma each overt citation-ending spelling links to, an
	 * allomorph to its one Lemma (German `n` and `en` to `-en`). A
	 * spelling it doesn't list links to the Lemma spelled like it.
	 */
	readonly endings: ReadonlyMap<string, string>;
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
 * - `Morpheme`: shown letters linked to a Morpheme, as stored.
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
			readonly kind: "Unsplit";
			readonly letters: string;
			readonly target?: LinkTarget;
	  }
	| { readonly kind: "Filler"; readonly letters: string };

/** Real chains are short; a longer one is a cycle or bad data. */
const maxDepth = 8;

const hebrewFinalFolds: Readonly<Record<string, string>> = {
	ך: "כ",
	ם: "מ",
	ן: "נ",
	ף: "פ",
	ץ: "צ",
};

/** Letters as shown letters compare to a part's: case, marks and Hebrew finals aside (ADR 0050). */
const fold = (text: string, language: Dumling.Language) =>
	foldCase(text, language)
		.normalize("NFD")
		.replace(/\p{M}/gu, "")
		.replace(/[ךםןףץ]/gu, (letter) => hebrewFinalFolds[letter] ?? letter);

type FoldedText = {
	readonly text: string;
	readonly starts: readonly number[];
	readonly ends: readonly number[];
};

/**
 * Folds `original` while tracking each folded code unit back to its source
 * code-unit span so multi-character expansions (such as Dutch `Ĳ`/`ĳ` → `ij`)
 * and stripped combining marks never corrupt slices of `original`.
 */
function foldWithOffsets(
	original: string,
	language: Dumling.Language,
): FoldedText {
	let text = "";
	const starts: number[] = [];
	const ends: number[] = [];
	for (let index = 0; index < original.length; ) {
		const codePoint = original.codePointAt(index);
		if (codePoint === undefined) break;
		const raw = String.fromCodePoint(codePoint);
		const next = index + raw.length;
		const folded = fold(raw, language);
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
function splitsExpandedChar(folded: FoldedText, boundary: number): boolean {
	return (
		boundary > 0 &&
		boundary < folded.text.length &&
		folded.starts[boundary] === folded.starts[boundary - 1]
	);
}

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

const isZeroEnding = (piece: ShownMorpheme) =>
	isEnding(piece) && piece.letters.length === 0;

/** A link target's identity for the cycle guard. */
const keyOf = (target: LinkTarget) =>
	`${target.family}/${target.kind}/${target.canonicalForm}`;

/** The stored morphemes as shown pieces: a filler is punctuation. */
const storedPieces = (pieces: readonly BreakdownPiece[]): ShownMorpheme[] =>
	pieces.map((piece) =>
		piece.target === undefined
			? { kind: "Filler", letters: piece.letters }
			: {
					kind: "Morpheme",
					letters: piece.letters,
					target: piece.target,
				},
	);

/**
 * The part's inherited pieces kept under its shown letters, read from the
 * start: each piece keeps the shown letters it covers, so case, umlaut and
 * truncation follow the owner (`Gäst` of `gast`, `Gesell` of `gesell · e`,
 * `Lauf` of `lauf · en`). A part's zero ending is dropped, and so is a
 * piece past the shown letters. Undefined when the letters don't line up.
 */
function alignFromStart(
	inherited: readonly ShownMorpheme[],
	shown: string,
	language: Dumling.Language,
): ShownMorpheme[] | undefined {
	const shownFolded = foldWithOffsets(shown, language);
	const result: ShownMorpheme[] = [];
	let position = 0;
	for (const piece of inherited) {
		const pieceFolded = fold(piece.letters, language);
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

export type RootMatcherRule = {
	/** Folded vowel letters (marks already stripped by `fold`). */
	readonly vowels: string;
	readonly vowelDigraphs?: readonly string[];
	readonly consonantAlternations?: Readonly<Record<string, string>>;
	/**
	 * When true, a single or doubled consonant matches either length (`{1,2}`),
	 * handling orthographic gemination/degemination such as Dutch `pak`/`pakken`.
	 */
	readonly collapseGeminateConsonants?: boolean;
};

const defaultRootMatcher: RootMatcherRule = {
	vowels: "aeiouy",
};

const rootMatcherByLanguage: Readonly<
	Partial<Record<Dumling.Language, RootMatcherRule>>
> = {
	de: defaultRootMatcher,
	nl: {
		vowels: "aeiouy",
		vowelDigraphs: ["ij"],
		consonantAlternations: {
			f: "f|v",
			v: "f|v",
			s: "s|z",
			z: "s|z",
		},
		collapseGeminateConsonants: true,
	},
};

const escapeRegex = (value: string) =>
	value.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");

function buildVowelAtom(rule: RootMatcherRule): string {
	const digraphs = rule.vowelDigraphs ?? [];
	const vowelUnits = [
		...digraphs.map(escapeRegex),
		...(rule.vowels.length > 0
			? [`[${rule.vowels.replace(/[\\\]^-]/gu, "\\$&")}]`]
			: []),
	];
	return vowelUnits.length > 0 ? `(?:${vowelUnits.join("|")})+` : "";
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
 * `ij`) to alternate symmetrically, and wrapping any consonant alternation
 * group in `(?:...)` so `|` never splits the surrounding pattern.
 */
export function buildRootPattern(
	rootLetters: string,
	language: Dumling.Language,
	rule: RootMatcherRule = rootMatcherByLanguage[language] ??
		defaultRootMatcher,
): string {
	const digraphs = rule.vowelDigraphs ?? [];
	const vowelAtom = buildVowelAtom(rule);
	const folded = fold(rootLetters, language);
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
		if (rule.vowels.includes(letter)) {
			if (!inVowelRun && vowelAtom.length > 0) parts.push(vowelAtom);
			inVowelRun = true;
			seenVowel = true;
			index += letter.length;
		} else {
			inVowelRun = false;
			const step = consonantToken(folded, index, letter, rule, seenVowel);
			parts.push(step.part);
			index = step.nextIndex;
		}
	}
	return parts.join("");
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
	language: Dumling.Language,
): ShownMorpheme[] | undefined {
	const roots = inherited.filter(
		(piece) =>
			piece.kind === "Morpheme" &&
			piece.target.family === "Morpheme" &&
			piece.target.kind === "Root",
	);
	const [root] = roots;
	if (roots.length !== 1 || root === undefined) return undefined;
	const pattern = buildRootPattern(root.letters, language);
	const shownFolded = foldWithOffsets(shown, language);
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
	const around = (letters: string): ShownMorpheme[] =>
		letters.length > 0 ? [{ kind: "Unsplit", letters }] : [];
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
	const placed = walk.lookup(target).map((sources) => {
		const inherited = walked(sources, target.canonicalForm, inner);
		return inherited === undefined
			? undefined
			: (alignFromStart(inherited, shown, walk.language) ??
					(byRoot
						? alignByRoot(inherited, shown, walk.language)
						: undefined));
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
const linkKey = (piece: ShownMorpheme) =>
	piece.kind === "Filler" || piece.target === undefined
		? ""
		: keyOf(piece.target);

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
 * A word's Morphemic Breakdown before its own Ending is settled: stored
 * morphemes as they are, else the walk up its Constituents, else through its
 * Source. Undefined when it has none of them.
 */
function walked(
	sources: MorphemeSources,
	canonicalForm: string,
	walk: Walk,
): ShownMorpheme[] | undefined {
	const stored = sources.breakdown?.morphemes;
	if (stored !== undefined) return storedPieces(stored);
	const constituents = sources.breakdown?.constituents;
	if (constituents !== undefined)
		return constituents.flatMap((piece, index): ShownMorpheme[] => {
			const { letters, target } = piece;
			if (target === undefined)
				// Only a word's citation ending, last, is filler with letters
				// (ADR 0050); the walk labels it the Ending it is when the
				// language has a Morpheme/Ending route.
				return index === constituents.length - 1 &&
					/\p{L}/u.test(letters) &&
					hasEndingKind(walk.language)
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
 * its Source. Each step keeps the morphemes it inherits under that part's
 * shown letters and adds its own formant pieces and its own Ending:
 * `spannen` = `spann · en`, `entspannen` = `ent · spann · en`, `Entspannung`
 * = `ent · spann · ung · ∅`, and `Lauf` ← `laufen` = `lauf · ∅`. A part
 * whose morphemes aren't known yet, a pending Shadow included, shows as one
 * unsplit chunk that fills in once the part is stored and broken down.
 *
 * The word's own Ending is the citation ending its Constituents show as
 * filler (`verarzten`), else the Ending its last part brings to the word's
 * end (`einkaufen`), else the zero ending when `policy` gives the word's
 * Kind one. An unsplit chunk that closes the word keeps the word's ending
 * inside it, as `ent · spannen` keeps its `-en`: `Kohle · kraftwerk` while
 * both parts are pending, and `ge · sung · en` with the letters a Source
 * left around the Root `sing` unsplit. Undefined for a phraseme or
 * Morpheme Reading, which has no Morphemic Breakdown, and for a word with
 * no Breakdown and no Source. Nothing is stored, generated or mutated.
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
	const pieces = walked(owner.knowledge, lemma.canonicalForm, {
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
