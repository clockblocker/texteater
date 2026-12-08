import { foldCase, zeroEndingCanonicalForm } from "dumling";
import type * as Dumling from "dumling/types";
import type * as Dumrel from "dumrel/types";
import type { BreakdownKnowledge } from "./corpus-types.js";
import { isGermanAttributiveForm } from "./inventories/de/adjective-declension.js";
import { germanArticles } from "./inventories/de/determiner-paradigms.js";
import { germanReflexiveForms } from "./inventories/de/drill-down.js";
import { germanInterfixes } from "./inventories/de/interfixes.js";
import {
	germanLexemePartTargets,
	germanSeparableParticles,
} from "./inventories/de/verb-prefixes.js";
import { dutchArticles } from "./inventories/nl/articles.js";
import {
	dutchInterfixes,
	dutchReflexiveForms,
	dutchSeparableParticles,
} from "./inventories/nl/morphology.js";

/** One failed invariant, at a path inside the record file. */
export type BreakdownIssue = {
	readonly path: string;
	readonly message: string;
};

type Piece =
	| { readonly letters: string; readonly target?: Dumrel.LinkTarget }
	| {
			readonly letters: string;
			readonly parts: readonly [
				Dumrel.LinkTarget,
				Dumrel.LinkTarget,
				...Dumrel.LinkTarget[],
			];
	  };
/** The fields of a LinkTarget that breakdown invariants inspect, avoiding 138-way union narrowing. */
type TargetFields = {
	readonly family: Dumling.Family;
	readonly kind: Dumling.Kind;
	readonly canonicalForm: string;
};
type LinkedPiece = { readonly letters: string; readonly target: TargetFields };
type Part = "constituents" | "morphemes";

/**
 * Per-language morphology invariant hooks (#1394): script-safe folding,
 * POS-scoped citation endings, custom constituent letter fit, and postfix
 * placement rules.
 */
export type BreakdownMorphologyPolicy = {
	readonly fold?: (text: string) => string;
	readonly citationEndingsByKind?: {
		readonly [kind: string]: readonly string[] | undefined;
	};
	readonly allowPostfixAfterEnding?: boolean;
	readonly lettersFit?: (
		letters: string,
		target: TargetFields,
	) => boolean | undefined;
};

const phrasemeFamilies: readonly Dumling.Family[] = ["Locution", "Saying"];

/**
 * Per-language POS-scoped citation endings shown as unlinked filler on
 * Constituents (ADR 0050, #1394): e.g. German/Dutch `VERB: ["en", "n"]`,
 * Russian `VERB: ["ть", "ти", "чь"]`, `NOUN: ["а", "я", "о", "е"]`.
 */
const citationEndingsByKind: Partial<
	Record<Dumling.Language, Readonly<Record<string, readonly string[]>>>
> = {
	de: { VERB: ["en", "n"] },
	nl: { VERB: ["en", "n"] },
};

/** Each language's closed Interfix set, where it has one (ADR 0054, nl/ADR-0006). */
const interfixes: Partial<Record<Dumling.Language, ReadonlySet<string>>> = {
	de: germanInterfixes,
	nl: dutchInterfixes,
};

/**
 * Each language's closed list of true separable particles, where it has one
 * (ADR 0054, nl/ADR-0006): a particle verb's first part links to the particle's
 * Prefix Morpheme, any other first part to its own Lexeme.
 */
const separableParticles: Partial<
	Record<Dumling.Language, ReadonlySet<string>>
> = {
	de: germanSeparableParticles,
	nl: dutchSeparableParticles,
};

/**
 * Each language's ruled Lexemes for its Lexeme first parts (ADR 0050):
 * `teil` links to NOUN `Teil`, `statt` to NOUN `Statt`.
 */
const lexemePartTargets: Partial<
	Record<
		Dumling.Language,
		Readonly<Record<string, { kind: string; canonicalForm: string }>>
	>
> = {
	de: germanLexemePartTargets,
};

/**
 * How a Morpheme Lemma's Canonical Form shows its position: a Prefix ends
 * in a hyphen (`ver-`), a Suffix or Ending starts with one (`-ung`, `-en`),
 * an Interfix has both (`-e-`), and a Root has none (`spann`). The zero
 * Ending is spelled by its own constant (ADR 0051).
 */
const morphemeSpellings: Readonly<
	Record<string, { pattern: RegExp; example: string }>
> = {
	Prefix: { pattern: /^[^-].*-$/u, example: "ver-" },
	Suffix: { pattern: /^-.*[^-]$/u, example: "-ung" },
	Suffixoid: { pattern: /^-.*[^-]$/u, example: "-mäßig" },
	Ending: { pattern: /^-.*[^-]$/u, example: "-en" },
	Postfix: { pattern: /^-.*[^-]$/u, example: "-ся" },
	Interfix: { pattern: /^-.+-$/u, example: "-e-" },
	Root: { pattern: /^[^-](?:.*[^-])?$/u, example: "spann" },
	Transfix: { pattern: /^[^-](?:.*[^-])?$/u, example: "התפעל" },
};

/** Letters with umlauts and Hebrew final forms folded to their base letter. */
const letterFolds: Readonly<Record<string, string>> = {
	ä: "a",
	ö: "o",
	ü: "u",
	ך: "כ",
	ם: "מ",
	ן: "נ",
	ף: "פ",
	ץ: "צ",
};

/**
 * Text as shown letters compare to a Canonical Form: case, umlaut, hyphens
 * and spaces aside.
 */
function comparable(
	text: string,
	language: Dumling.Language,
	policy?: BreakdownMorphologyPolicy,
): string {
	if (policy?.fold) return policy.fold(text).replace(/[-\s]/gu, "");
	return foldCase(text, language)
		.replace(/[-\s]/gu, "")
		.replace(/[äöüךםןףץ]/gu, (letter) => letterFolds[letter] ?? letter);
}

/**
 * Each language's reflexive forms of its reflexivity unit (ADR 0050): `dich`
 * in `Trimm-dich-Pfad` links to PRON `sich`.
 */
const reflexiveForms: Partial<
	Record<
		Dumling.Language,
		{ canonicalForm: string; forms: ReadonlySet<string> }
	>
> = { de: germanReflexiveForms, nl: dutchReflexiveForms };

/**
 * Each language's article forms (ADR 0040): in a phrasal compound, an
 * article joins the noun that owns it, `die-Uhr` in
 * `Rund-um-die-Uhr-Betreuung` linking to NOUN `Uhr`.
 */
const articleForms: Partial<Record<Dumling.Language, ReadonlySet<string>>> = {
	de: new Set(germanArticles.map(({ lemma }) => lemma.canonicalForm)),
	nl: new Set(dutchArticles.map(({ lemma }) => lemma.canonicalForm)),
};

/** A noun's shown letters without the article joined to them by a hyphen. */
function withoutArticle(
	letters: string,
	target: TargetFields,
	language: Dumling.Language,
): string {
	const [article, ...rest] = letters.split("-");
	return (target.kind === "NOUN" || target.kind === "PROPN") &&
		rest.length === 1 &&
		article !== undefined &&
		articleForms[language]?.has(foldCase(article, language)) === true
		? rest.join("-")
		: letters;
}

/**
 * Each language's test for an adjective's attributive form (ADR 0050): a
 * declension stem and an attributive ending, `Lange` in `Langeweile` for
 * ADJ `lang`, `Hohe` in `Hohepriester` for ADJ `hoch`.
 */
const attributiveForms: Partial<
	Record<
		Dumling.Language,
		(letters: string, canonicalForm: string) => boolean
	>
> = { de: isGermanAttributiveForm };

/**
 * Whether a word's shown letters fit their target (ADR 0050): the target's
 * Canonical Form, compared case-insensitively and with umlauts and Hebrew
 * final forms folded, or a truncation of it, which covers a dropped final -e
 * (`Schul`), a verb stem (`Fahr`) and a blend's part (`br`, `unch`). A digit
 * stands for a numeral, a reflexive form for the reflexivity unit, an
 * adjective's attributive form for the adjective, and a noun may show its
 * article joined by a hyphen.
 */
function lettersFit(
	letters: string,
	target: TargetFields,
	language: Dumling.Language,
	policy?: BreakdownMorphologyPolicy,
): boolean {
	const custom = policy?.lettersFit?.(letters, target);
	if (custom !== undefined) return custom;
	if (/^\p{Nd}+$/u.test(letters)) return target.kind === "NUM";
	const reflexive = reflexiveForms[language];
	if (
		reflexive !== undefined &&
		target.kind === "PRON" &&
		target.canonicalForm === reflexive.canonicalForm &&
		reflexive.forms.has(foldCase(letters, language))
	)
		return true;
	if (
		target.kind === "ADJ" &&
		attributiveForms[language]?.(letters, target.canonicalForm) === true
	)
		return true;
	const shown = comparable(
		withoutArticle(letters, target, language),
		language,
		policy,
	);
	const form = comparable(target.canonicalForm, language, policy);
	return shown.length > 0 && (form.startsWith(shown) || form.endsWith(shown));
}

const hasLetters = (letters: string) => /[\p{L}\p{N}]/u.test(letters);

/** The letter offsets where one piece ends and the next begins. */
function boundaries(pieces: readonly Piece[]): Set<number> {
	const result = new Set<number>();
	let offset = 0;
	for (const piece of pieces) {
		offset += piece.letters.length;
		result.add(offset);
	}
	return result;
}

/**
 * Filler is unlinked (ADR 0050, ADR 0051). Spaces, hyphens, ellipses and
 * other punctuation may stand anywhere, but no two in a row. Filler with
 * letters stands only where the ADR allows it: a phraseme's placeholders and
 * idiom-only words, and the citation ending that closes a verb's
 * Constituents. A Morphemic Breakdown links every morpheme.
 */
function isFillerPiece(piece: Piece | undefined): boolean {
	return (
		piece !== undefined && !("parts" in piece) && piece.target === undefined
	);
}

const isPostfixKind = (kind: string) => kind === "Postfix";

function fillerIssues(
	reading: Dumling.ReadingHeader,
	part: Part,
	pieces: readonly Piece[],
	at: (index: number) => string,
	policy?: BreakdownMorphologyPolicy,
): BreakdownIssue[] {
	const { language, family, kind } = reading.lemma;
	const issues: BreakdownIssue[] = [];
	const endingsForKind =
		policy?.citationEndingsByKind?.[kind] ??
		citationEndingsByKind[language]?.[kind] ??
		[];
	const lastIndex = pieces.length - 1;
	const lastPiece = pieces[lastIndex];
	const trailingPostfix =
		policy?.allowPostfixAfterEnding === true &&
		lastPiece !== undefined &&
		!("parts" in lastPiece) &&
		lastPiece.target !== undefined &&
		lastPiece.target.family === "Morpheme" &&
		isPostfixKind(lastPiece.target.kind);
	for (const [index, piece] of pieces.entries()) {
		if (!isFillerPiece(piece)) continue;
		if (index > 0 && isFillerPiece(pieces[index - 1]))
			issues.push({
				path: at(index),
				message: "Join adjacent filler into one piece",
			});
		if (!hasLetters(piece.letters)) continue;
		if (part === "morphemes")
			issues.push({
				path: at(index),
				message:
					"A Morphemic Breakdown links every morpheme; only punctuation is filler",
			});
		else if (!phrasemeFamilies.includes(family)) {
			const atEndingSlot =
				index === lastIndex ||
				(trailingPostfix && index === lastIndex - 1);
			const ending =
				family === "Lexeme" &&
				atEndingSlot &&
				endingsForKind.includes(piece.letters);
			if (!ending)
				issues.push({
					path: at(index),
					message:
						"A word's Constituents show only its citation ending, last, as filler with letters; link every other piece",
				});
		}
	}
	return issues;
}

/** Checks one linked piece's target against the half and the owner. */
function targetIssues(
	reading: Dumling.ReadingHeader,
	part: Part,
	piece: LinkedPiece,
	path: string,
	policy?: BreakdownMorphologyPolicy,
	targetField = "target",
): BreakdownIssue[] {
	const { language, family } = reading.lemma;
	const { target } = piece;
	const issues: BreakdownIssue[] = [];
	const phraseme = phrasemeFamilies.includes(family);
	if (part === "constituents" && phraseme && target.family !== "Lexeme")
		issues.push({
			path: `${path}.${targetField}`,
			message:
				"A phraseme's parts are its words, each linked to its Lexeme, never a Locution",
		});
	if (part === "constituents" && !phraseme && target.family === "Locution")
		issues.push({
			path: `${path}.${targetField}`,
			message:
				"A word's part is never a Locution: a phrasal compound's front phrase is its words",
		});
	if (
		part === "constituents" &&
		!phraseme &&
		!lettersFit(piece.letters, target, language, policy)
	)
		issues.push({
			path: `${path}.letters`,
			message: `${JSON.stringify(piece.letters)} doesn't spell ${JSON.stringify(target.canonicalForm)}, even with umlaut, case or a truncation tolerated`,
		});
	if (target.family !== "Morpheme") return issues;
	const spelling = morphemeSpellings[target.kind];
	if (
		spelling &&
		target.canonicalForm !== zeroEndingCanonicalForm &&
		!spelling.pattern.test(target.canonicalForm)
	)
		issues.push({
			path: `${path}.${targetField}.canonicalForm`,
			message: `A ${target.kind} Morpheme is spelled like ${spelling.example}`,
		});
	const closed = interfixes[language];
	if (
		target.kind === "Interfix" &&
		closed &&
		!closed.has(target.canonicalForm)
	)
		issues.push({
			path: `${path}.${targetField}.canonicalForm`,
			message: `${target.canonicalForm} is not in the closed Interfix set: ${[...closed].join(", ")}`,
		});
	return issues;
}

/** The separable particle a VERB's hasSepPrefix names, if any. */
function sepPrefix(reading: Dumling.ReadingHeader): string | undefined {
	const value = reading.lemma.coreFeatures.hasSepPrefix;
	return reading.lemma.family === "Lexeme" && typeof value === "string"
		? value
		: undefined;
}

/**
 * Checks a separable verb's first linked part against the particle its
 * hasSepPrefix names (ADR 0054): the part shows the particle, and links to
 * the Prefix Morpheme (`ein-` in einkaufen) if the language's closed list
 * holds it as a true particle, else to its own Lexeme (NOUN `Teil` in
 * teilnehmen, ADJ `fest` in festhalten), the ruled one where the language
 * names it.
 */
function firstPartIssues(
	language: Dumling.Language,
	particle: string,
	first: LinkedPiece,
	path: string,
): BreakdownIssue[] {
	if (foldCase(first.letters, language) !== foldCase(particle, language))
		return [
			{
				path,
				message: `A separable verb's first part is its particle ${JSON.stringify(particle)}`,
			},
		];
	const particles = separableParticles[language];
	if (particles === undefined) return [];
	const { target } = first;
	const prefix = `${particle}-`;
	if (particles.has(particle))
		return target.family === "Morpheme" &&
			target.kind === "Prefix" &&
			target.canonicalForm === prefix
			? []
			: [
					{
						path: `${path}.target`,
						message: `${JSON.stringify(particle)} is a true separable particle, so it links to the Prefix Morpheme ${JSON.stringify(prefix)}`,
					},
				];
	if (target.family !== "Lexeme")
		return [
			{
				path: `${path}.target`,
				message: `${JSON.stringify(particle)} is no true separable particle, so it links to its own Lexeme`,
			},
		];
	const ruled = lexemePartTargets[language]?.[particle];
	return ruled === undefined ||
		(target.kind === ruled.kind &&
			target.canonicalForm === ruled.canonicalForm)
		? []
		: [
				{
					path: `${path}.target`,
					message: `${JSON.stringify(particle)} links to its Lexeme ${ruled.kind} ${JSON.stringify(ruled.canonicalForm)}`,
				},
			];
}

/**
 * The record-level invariants of ADR 0050 and ADR 0051 that dumrel leaves to
 * gold, checked on Knowledge dumrel has already parsed: a phraseme has
 * Constituents; Constituents link at least two parts, since a formation with
 * one base has a Source; a phraseme's parts are Lexemes or Locutions; a
 * word's shown letters fit their targets; filler stands only where it may;
 * Morphemes are spelled by Kind and Interfixes come from the closed set; a
 * separable verb's particle is its first part, linked to its Prefix
 * Morpheme if it is a true particle and to its own Lexeme if not; and with
 * both halves, every constituent ends where a morpheme does.
 */
function pieceIssues(
	reading: Dumling.ReadingHeader,
	part: Part,
	piece: Piece,
	path: string,
	policy?: BreakdownMorphologyPolicy,
): BreakdownIssue[] {
	if ("parts" in piece) {
		return piece.parts.flatMap((partTarget, partIndex) =>
			targetIssues(
				reading,
				part,
				{ letters: piece.letters, target: partTarget },
				path,
				policy,
				`parts.${partIndex}`,
			),
		);
	}
	return piece.target === undefined
		? []
		: targetIssues(
				reading,
				part,
				{ letters: piece.letters, target: piece.target },
				path,
				policy,
			);
}

export function breakdownInvariantIssues(
	reading: Dumling.ReadingHeader,
	knowledge: BreakdownKnowledge,
	policy?: BreakdownMorphologyPolicy,
): BreakdownIssue[] {
	const { language, family } = reading.lemma;
	const issues: BreakdownIssue[] = [];
	const constituents = knowledge.breakdown?.constituents;
	const morphemes = knowledge.breakdown?.morphemes;
	if (phrasemeFamilies.includes(family) && constituents === undefined)
		issues.push({
			path: "knowledge",
			message: "A Locution or Saying breaks down into its Constituents",
		});
	for (const [part, pieces] of [
		["constituents", constituents],
		["morphemes", morphemes],
	] as const) {
		if (pieces === undefined) continue;
		const at = (index: number) => `knowledge.breakdown.${part}.${index}`;
		issues.push(...fillerIssues(reading, part, pieces, at, policy));
		for (const [index, piece] of pieces.entries())
			issues.push(
				...pieceIssues(reading, part, piece, at(index), policy),
			);
	}
	if (constituents !== undefined) {
		const linked = constituents.filter(
			(
				piece,
			): piece is {
				readonly letters: string;
				readonly target: Dumrel.LinkTarget;
			} => !("parts" in piece) && piece.target !== undefined,
		);
		if (linked.length < 2)
			issues.push({
				path: "knowledge.breakdown.constituents",
				message:
					"Constituents link at least two parts; a formation with one base and nothing to cut has a Source",
			});
		const particle = sepPrefix(reading);
		const first = linked[0];
		if (particle !== undefined && first !== undefined)
			issues.push(
				...firstPartIssues(
					language,
					particle,
					first,
					`knowledge.breakdown.constituents.${constituents.indexOf(first)}`,
				),
			);
	}
	if (constituents !== undefined && morphemes !== undefined) {
		const cuts = boundaries(morphemes);
		if ([...boundaries(constituents)].some((cut) => !cuts.has(cut)))
			issues.push({
				path: "knowledge.breakdown.morphemes",
				message: "Every constituent ends where a morpheme ends",
			});
	}
	return issues;
}
