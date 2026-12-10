import { ParsingError } from "common-utils/validation";
import { foldCase, parseUnit, zeroEndingCanonicalForm } from "dumling";
import type * as Dumling from "dumling/types";
import type {
	Breakdown,
	BreakdownPart,
	BreakdownPiece,
	LinkTarget,
	Source,
} from "./generated/types.js";
import { issue, type Path, prefixIssues } from "./issue.js";
import { dumrelLanguagePacks } from "./languages/registry.js";

/** A link target's route and Canonical Form, read alike from a Lemma or a Unit Shadow. */
type LinkRoute = Pick<
	Dumling.Lemma,
	"language" | "family" | "kind" | "canonicalForm"
>;

/**
 * A link target parsed against its source (ADR 0050): a Lemma parsed by
 * Dumling, or a Unit Shadow, whose shape the compiled schema already checked.
 * Either names the source's Language.
 */
function parseLinkTarget(
	source: Dumling.Reading,
	value: LinkTarget,
	path: Path,
): LinkTarget | ParsingError {
	let target: LinkTarget = value;
	if ("unitKind" in value) {
		const parsed = parseUnit(value);
		if (!parsed.success) return prefixIssues(parsed.error, path);
		if (parsed.chain.unitKind !== "Lemma")
			return issue([...path, "unitKind"], "Expected a Dumling Lemma");
		target = parsed.chain.value;
	}
	if (target.language !== source.lemma.language)
		return issue(
			[...path, "language"],
			"A link target must use the source Language",
		);
	return target;
}

function isZeroEnding(route: LinkRoute): boolean {
	return (
		route.family === "Morpheme" &&
		route.kind === "Ending" &&
		route.canonicalForm === zeroEndingCanonicalForm
	);
}

/**
 * The Families a piece of each half may link to (ADR 0050, ADR 0051).
 * Constituents link to words, Locutions, formants and Interfixes, never to an
 * inflectional Ending; morphemes link to Morphemes only.
 */
function pieceTargetIssue(
	part: BreakdownPart,
	route: LinkRoute,
): string | undefined {
	if (part === "morphemes")
		return route.family === "Morpheme"
			? undefined
			: "A morpheme piece links to a Morpheme";
	if (route.family === "Saying") return "A constituent is never a Saying";
	if (route.family === "Morpheme" && route.kind === "Ending")
		return "Constituents hold no inflectional Ending";
	return undefined;
}

/**
 * One half of a Breakdown checked against its owning Reading. Each piece
 * shows letters, except a zero ending, which shows none and links to the zero
 * Ending (ADR 0051). The letters spell the Reading's Canonical Form back,
 * compared case-insensitively. A reflexive is in no Canonical Form, so
 * `erinnern` 🪞🧠 spells `erinnern` (ADR 0052).
 */
function parseMergePiece(
	source: Dumling.Reading,
	part: BreakdownPart,
	piece: Extract<BreakdownPiece, { readonly parts: readonly LinkTarget[] }>,
	piecePath: Path,
): BreakdownPiece | ParsingError {
	if (part !== "morphemes")
		return issue(
			[...piecePath, "parts"],
			"A merge piece with parts belongs only in a Morphemic Breakdown",
		);
	if (piece.letters.length === 0)
		return issue([...piecePath, "letters"], "A merge piece shows letters");
	const parsedParts: LinkTarget[] = [];
	for (const [partIndex, rawTarget] of piece.parts.entries()) {
		const target = parseLinkTarget(source, rawTarget, [
			...piecePath,
			"parts",
			partIndex,
		]);
		if (target instanceof ParsingError) return target;
		const targetIssue = pieceTargetIssue("morphemes", target);
		if (targetIssue)
			return issue([...piecePath, "parts", partIndex], targetIssue);
		if (isZeroEnding(target))
			return issue(
				[...piecePath, "parts", partIndex],
				"A merge piece never contains a zero Ending",
			);
		parsedParts.push(target);
	}
	const [first, second, ...rest] = parsedParts;
	if (first === undefined || second === undefined)
		return issue(
			[...piecePath, "parts"],
			"A merge piece links at least two Morphemes",
		);
	return { letters: piece.letters, parts: [first, second, ...rest] };
}

function parseSinglePiece(
	source: Dumling.Reading,
	part: BreakdownPart,
	piece: Exclude<BreakdownPiece, { readonly parts: readonly LinkTarget[] }>,
	piecePath: Path,
): BreakdownPiece | ParsingError {
	if (piece.target === undefined) {
		if (piece.letters.length === 0)
			return issue(
				[...piecePath, "letters"],
				"A filler piece shows letters",
			);
		return { letters: piece.letters };
	}
	const target = parseLinkTarget(source, piece.target, [
		...piecePath,
		"target",
	]);
	if (target instanceof ParsingError) return target;
	const targetIssue = pieceTargetIssue(part, target);
	if (targetIssue) return issue([...piecePath, "target"], targetIssue);
	if (isZeroEnding(target) !== (piece.letters.length === 0))
		return issue(
			[...piecePath, "letters"],
			"Only a zero ending shows no letters, and it links to the zero Ending",
		);
	return { letters: piece.letters, target };
}

export function parseBreakdownPieces(
	source: Dumling.Reading,
	part: BreakdownPart,
	pieces: readonly BreakdownPiece[],
	path: Path,
): BreakdownPiece[] | ParsingError {
	const { family } = source.lemma;
	if (part === "morphemes" && family !== "Lexeme")
		return issue(path, "Only a Lexeme Reading has a Morphemic Breakdown");
	const result: BreakdownPiece[] = [];
	for (const [index, piece] of pieces.entries()) {
		const piecePath = [...path, index];
		const parsed =
			"parts" in piece
				? parseMergePiece(source, part, piece, piecePath)
				: parseSinglePiece(source, part, piece, piecePath);
		if (parsed instanceof ParsingError) return parsed;
		result.push(parsed);
	}
	const { language } = source.lemma;
	const spelled = result.map(({ letters }) => letters).join("");
	if (
		foldCase(spelled, language) !==
		foldCase(source.lemma.canonicalForm, language)
	)
		return issue(
			path,
			"A Breakdown's letters spell its Reading's Canonical Form",
		);
	return result;
}

function isLinkedLexicalConstituent(piece: BreakdownPiece): boolean {
	return (
		!("parts" in piece) &&
		piece.target !== undefined &&
		piece.target.family !== "Morpheme"
	);
}

function isSuffixLikeTarget(target: LinkTarget): boolean {
	return (
		target.family === "Morpheme" &&
		(target.kind === "Suffix" ||
			target.kind === "Suffixoid" ||
			target.kind === "Circumfix")
	);
}

/**
 * Checks optional `headPieceIndex` against `constituents` (ADR 0050, ADR 0059):
 * a numeric index requires `constituents` and must name a linked non-Morpheme
 * lexical constituent (never an interfix, affix, or unlinked filler).
 */
export function checkHeadPieceIndex(
	headPieceIndex: number | null | undefined,
	constituents: readonly BreakdownPiece[] | undefined,
	path: Path,
): ParsingError | undefined {
	if (headPieceIndex === undefined || headPieceIndex === null)
		return undefined;
	if (!constituents)
		return issue(
			path,
			"headPieceIndex requires breakdown.constituents to be present",
		);
	if (
		!Number.isInteger(headPieceIndex) ||
		headPieceIndex < 0 ||
		headPieceIndex >= constituents.length
	)
		return issue(
			path,
			`headPieceIndex ${headPieceIndex} is out of range for ${constituents.length} constituents`,
		);
	const piece = constituents[headPieceIndex];
	if (!piece || !isLinkedLexicalConstituent(piece))
		return issue(
			path,
			"headPieceIndex must point to a linked lexical constituent, not a Morpheme or unlinked filler",
		);
	return undefined;
}

/**
 * Deterministic `$0` compound headedness default (ADR 0050, ADR 0059):
 * returns the rightmost linked lexical constituent index for head-final
 * languages (`de`, `nl`, `en`), leftmost for head-initial (`he`), and `null`
 * for suffix derivations, single-constituent non-prefixed words, or non-Lexeme
 * multiword phrases. Used to group Formations (*As head* vs *As modifier*),
 * never to filter them.
 */
export function defaultHeadPieceIndex(
	language: Dumling.Language,
	family: Dumling.Family,
	constituents: readonly BreakdownPiece[] | undefined,
): number | null {
	if (family !== "Lexeme" || !constituents || constituents.length === 0) {
		return null;
	}
	const pack = dumrelLanguagePacks[language];
	const headedness =
		"morphology" in pack
			? (pack.morphology?.defaultHeadedness ?? "none")
			: "none";
	if (headedness === "none") return null;

	// Suffix derivations and circumfix formations have no lexical compound head.
	const linkedPieces = constituents.filter(
		(
			piece,
		): piece is Exclude<
			BreakdownPiece,
			{ readonly parts: readonly LinkTarget[] }
		> => !("parts" in piece) && piece.target !== undefined,
	);
	const lastLinked = linkedPieces.at(-1);
	if (lastLinked?.target && isSuffixLikeTarget(lastLinked.target)) {
		return null;
	}

	const lexicalIndices: number[] = [];
	for (const [index, piece] of constituents.entries()) {
		if (isLinkedLexicalConstituent(piece)) lexicalIndices.push(index);
	}
	if (lexicalIndices.length === 0) return null;
	if (headedness === "rightmost") {
		if (lexicalIndices.length >= 2) {
			return lexicalIndices.at(-1) ?? null;
		}
		// Prefixed Lexeme (`un- + glücklich`, `ver- + stehen`): single lexical base is the head.
		const onlyIndex = lexicalIndices[0];
		if (
			onlyIndex !== undefined &&
			constituents
				.slice(0, onlyIndex)
				.some(
					(piece) =>
						!("parts" in piece) &&
						piece.target !== undefined &&
						piece.target.family === "Morpheme" &&
						piece.target.kind === "Prefix",
				)
		) {
			return onlyIndex;
		}
		return null;
	}
	return lexicalIndices.length >= 2 ? (lexicalIndices[0] ?? null) : null;
}

/**
 * A Breakdown checked against its owning Reading: at least one half, each
 * checked by {@link parseBreakdownPieces}, plus optional `headPieceIndex`
 * validated against `constituents` (ADR 0050, ADR 0059).
 */
export function parseBreakdown(
	source: Dumling.Reading,
	breakdown: Breakdown,
	path: Path,
): Breakdown | ParsingError {
	const result: Breakdown = {};
	for (const part of ["constituents", "morphemes"] as const) {
		const pieces = breakdown[part];
		if (pieces === undefined) continue;
		const parsed = parseBreakdownPieces(source, part, pieces, [
			...path,
			part,
		]);
		if (parsed instanceof ParsingError) return parsed;
		result[part] = parsed;
	}
	if (Object.keys(result).length === 0)
		return issue(path, "A Breakdown holds constituents, morphemes or both");
	if (breakdown.headPieceIndex !== undefined) {
		const headIssue = checkHeadPieceIndex(
			breakdown.headPieceIndex,
			result.constituents,
			[...path, "headPieceIndex"],
		);
		if (headIssue) return headIssue;
		result.headPieceIndex = breakdown.headPieceIndex;
	}
	return result;
}

/**
 * Whether a Source is a participle's (ADR 0036): an ADJ Lexeme Reading whose
 * Source is a VERB Lexeme.
 */
function isParticiple(source: Dumling.Reading, target: LinkRoute): boolean {
	return (
		source.lemma.family === "Lexeme" &&
		source.lemma.kind === "ADJ" &&
		target.family === "Lexeme" &&
		target.kind === "VERB"
	);
}

/**
 * A Source checked against its owning Reading (ADR 0050): its target is a
 * word or Locution of the source Language, and it names a Participle Meaning
 * exactly when it is a participle's (ADR 0036).
 */
export function parseSourceLink(
	source: Dumling.Reading,
	value: Source,
	path: Path,
): Source | ParsingError {
	const target = parseLinkTarget(source, value.target, [...path, "target"]);
	if (target instanceof ParsingError) return target;
	if (target.family === "Morpheme" || target.family === "Saying")
		return issue(
			[...path, "target", "family"],
			"A Source names a word or a Locution",
		);
	const participle = isParticiple(source, target);
	if (participle && value.meaning === undefined)
		return issue(
			[...path, "meaning"],
			"A participle's Source names its Participle Meaning",
		);
	if (!participle && value.meaning !== undefined)
		return issue(
			[...path, "meaning"],
			"Only a participle's Source names a Participle Meaning",
		);
	return value.meaning === undefined
		? { target }
		: { target, meaning: value.meaning };
}

/**
 * A Reading whose letters can't be cut into pieces has a Source instead of
 * Constituents (ADR 0050), never both.
 */
export function sourceAndConstituentsIssue(
	knowledge: { readonly source?: Source; readonly breakdown?: Breakdown },
	path: Path,
): ParsingError | undefined {
	return knowledge.source && knowledge.breakdown?.constituents
		? issue(path, "A Reading has a Source or Constituents, not both")
		: undefined;
}
