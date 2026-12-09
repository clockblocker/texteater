import { isRecord } from "common-utils";
import type * as Dumrel from "dumrel/types";
import { normalizeFusionForm } from "../shared/authored-catalog";
import {
	isScrollLanguage,
	type ScrollLanguage,
} from "../shared/supported-target-language";
import {
	assertSentenceUnits,
	MAX_SEGMENTS_PER_SENTENCE,
	type StoredSegmentValue,
	type StoredUnit,
} from "./storedSegments";

/** Families whose Readings carry multiword phraseme Constituents (ADR 0050). */
export type PhrasemeFamily = "Locution" | "Saying";

export function isPhrasemeFamily(family: string): family is PhrasemeFamily {
	return family === "Locution" || family === "Saying";
}

type ConstituentPiece = NonNullable<
	NonNullable<Dumrel.ReadingKnowledge["breakdown"]>["constituents"]
>[number];

type PieceTarget = {
	readonly unitKind?: string;
	readonly language: string;
	readonly family: string;
	readonly kind: string;
	readonly canonicalForm: string;
	readonly coreFeatures?: unknown;
};

type ParsedPiece = {
	readonly letters: string;
	readonly target?: PieceTarget;
};

const REFLEXIVE_WORD_FORMS: ReadonlySet<string> = new Set(["sich", "zich"]);

/**
 * Extracts `breakdown.constituents` from stored Reading Knowledge when present
 * and structurally well-formed, else null.
 */
export function breakdownConstituentsOf(
	knowledge: unknown,
): readonly ConstituentPiece[] | null {
	if (!isRecord(knowledge) || !isRecord(knowledge.breakdown)) return null;
	const { constituents } = knowledge.breakdown;
	if (!Array.isArray(constituents) || constituents.length === 0) return null;
	for (const piece of constituents) {
		if (!isRecord(piece) || typeof piece.letters !== "string") return null;
		if (piece.target !== undefined) {
			if (
				!isRecord(piece.target) ||
				typeof piece.target.language !== "string" ||
				typeof piece.target.family !== "string" ||
				typeof piece.target.kind !== "string" ||
				typeof piece.target.canonicalForm !== "string"
			) {
				return null;
			}
		}
	}
	return constituents as readonly ConstituentPiece[];
}

function asParsedPieces(
	constituents: readonly ConstituentPiece[],
): readonly ParsedPiece[] {
	return constituents.map((piece) => ({
		letters: piece.letters,
		...("target" in piece && piece.target
			? { target: piece.target as unknown as PieceTarget }
			: {}),
	}));
}

/**
 * Stable fingerprint of a phraseme's Constituents for Breakdown Text sync.
 * Ignores `unitKind` and `coreFeatures` so moving a pending Shadow target to
 * its committed Lemma (`moveLinksToStoredLemma`) never invalidates or strips
 * the live Breakdown Text and its Attestations.
 */
export function breakdownConstituentsKey(
	constituents: readonly ConstituentPiece[],
): string {
	return JSON.stringify(
		asParsedPieces(constituents).map(({ letters, target }) =>
			target
				? [
						letters,
						target.language,
						target.family,
						target.kind,
						target.canonicalForm,
					]
				: [letters],
		),
	);
}

type RawToken = {
	readonly kind: StoredSegmentValue["kind"];
	readonly text: string;
	readonly pieceIndex: number;
};

const WHITESPACE_AT = /\s+/uy;
const LINKED_WORD_AT =
	/['’‘´`]?[\p{L}\p{M}\p{N}]+(?:[-‐‑'’‘´`][\p{L}\p{M}\p{N}]+)*[-‐‑]?/uy;
const FILLER_WORD_AT = /[\p{L}\p{M}\p{N}]+/uy;
const FILLER_PUNCT_AT = /[^\s\p{L}\p{M}\p{N}]+/uy;

function matchAt(pattern: RegExp, text: string, offset: number): string | null {
	pattern.lastIndex = offset;
	const match = pattern.exec(text);
	return match?.[0] ?? null;
}

/** Tokenizes unlinked filler: never emits `ResolvableText`, so fillers stay plain. */
function tokenizeFiller(text: string, pieceIndex: number): RawToken[] {
	const tokens: RawToken[] = [];
	let offset = 0;
	while (offset < text.length) {
		const space = matchAt(WHITESPACE_AT, text, offset);
		if (space) {
			tokens.push({ kind: "Whitespace", text: space, pieceIndex });
			offset += space.length;
			continue;
		}
		const punct = matchAt(FILLER_PUNCT_AT, text, offset);
		if (punct) {
			tokens.push({ kind: "Punctuation", text: punct, pieceIndex });
			offset += punct.length;
			continue;
		}
		const word = matchAt(FILLER_WORD_AT, text, offset);
		if (word) {
			tokens.push({ kind: "OpaqueText", text: word, pieceIndex });
			offset += word.length;
			continue;
		}
		const char = text[offset] ?? "";
		tokens.push({ kind: "OpaqueText", text: char, pieceIndex });
		offset += char.length || 1;
	}
	return tokens;
}

/** Tokenizes one linked Constituent piece into words (`ResolvableText`) and separators. */
function tokenizeLinked(text: string, pieceIndex: number): RawToken[] {
	const tokens: RawToken[] = [];
	let offset = 0;
	while (offset < text.length) {
		const space = matchAt(WHITESPACE_AT, text, offset);
		if (space) {
			tokens.push({ kind: "Whitespace", text: space, pieceIndex });
			offset += space.length;
			continue;
		}
		const word = matchAt(LINKED_WORD_AT, text, offset);
		if (word) {
			tokens.push({ kind: "ResolvableText", text: word, pieceIndex });
			offset += word.length;
			continue;
		}
		const char = text[offset] ?? "";
		tokens.push({ kind: "Punctuation", text: char, pieceIndex });
		offset += char.length || 1;
	}
	return tokens;
}

function tokenizePieces(pieces: readonly ParsedPiece[]): RawToken[] {
	const tokens: RawToken[] = [];
	for (const [pieceIndex, piece] of pieces.entries()) {
		tokens.push(
			...(piece.target
				? tokenizeLinked(piece.letters, pieceIndex)
				: tokenizeFiller(piece.letters, pieceIndex)),
		);
	}
	return tokens;
}

/** Maximal runs of 2+ adjacent `ResolvableText` tokens (e.g. `zu` + `r` of `zur`). */
function adjacentResolvableRuns(
	tokens: readonly RawToken[],
): { readonly start: number; readonly end: number; readonly text: string }[] {
	const runs: { start: number; end: number; text: string }[] = [];
	let index = 0;
	while (index < tokens.length) {
		if (tokens[index]?.kind !== "ResolvableText") {
			index += 1;
			continue;
		}
		const start = index;
		let text = "";
		while (
			index < tokens.length &&
			tokens[index]?.kind === "ResolvableText"
		) {
			text += tokens[index]?.text ?? "";
			index += 1;
		}
		if (index - start >= 2) {
			runs.push({ start, end: index, text });
		}
	}
	return runs;
}

/**
 * Normalized fused spellings (`zur`, `im`, `ins`, ...) that cross adjacent
 * linked Constituent pieces and should be looked up in `authoredCatalogFusions`.
 */
export function fusionLookupsNeeded(
	language: ScrollLanguage,
	constituents: readonly ConstituentPiece[],
): readonly string[] {
	const tokens = tokenizePieces(asParsedPieces(constituents));
	const forms = new Set<string>();
	for (const run of adjacentResolvableRuns(tokens)) {
		forms.add(normalizeFusionForm(language, run.text));
	}
	return [...forms];
}

function closedIdentityFromLemma(
	target: PieceTarget,
): StoredUnit["identity"] | undefined {
	if (
		target.unitKind !== "Lemma" ||
		target.family !== "Lexeme" ||
		(target.kind !== "DET" && target.kind !== "PRON") ||
		!isRecord(target.coreFeatures)
	) {
		return undefined;
	}
	const pronType =
		typeof target.coreFeatures.pronType === "string"
			? target.coreFeatures.pronType
			: null;
	return {
		kind: target.kind,
		canonicalForm: target.canonicalForm,
		pronType,
		...(target.coreFeatures.poss === "Yes" ? { poss: "Yes" as const } : {}),
	};
}

export type BreakdownSentence = {
	readonly stitchedText: string;
	readonly segments: readonly StoredSegmentValue[];
	readonly units: readonly StoredUnit[];
};

type DraftUnit = {
	readonly pieceIndex: number;
	readonly letters: string;
	readonly target: PieceTarget;
	readonly segments: number[];
};

function buildSegmentsWithFusions(
	tokens: readonly RawToken[],
	language: ScrollLanguage,
	fusions?: ReadonlyMap<string, readonly string[]>,
): StoredSegmentValue[] {
	const fusionGroupByIndex = new Map<number, number>();
	const surfaceByIndex = new Map<number, string>();
	let nextFusionGroup = 0;
	for (const run of adjacentResolvableRuns(tokens)) {
		const group = nextFusionGroup++;
		const components = fusions?.get(
			normalizeFusionForm(language, run.text),
		);
		for (let offset = 0; offset < run.end - run.start; offset += 1) {
			const tokenIndex = run.start + offset;
			fusionGroupByIndex.set(tokenIndex, group);
			const surface =
				components?.length === run.end - run.start
					? components[offset]
					: undefined;
			if (surface !== undefined) {
				surfaceByIndex.set(tokenIndex, surface);
			}
		}
	}
	return tokens.map((token, index) => {
		const surface = surfaceByIndex.get(index);
		const fusionGroup = fusionGroupByIndex.get(index);
		return {
			kind: token.kind,
			text: token.text,
			...(surface === undefined ? {} : { surface }),
			...(fusionGroup === undefined ? {} : { fusionGroup }),
		};
	});
}

function collectDraftUnits(
	pieces: readonly ParsedPiece[],
	tokens: readonly RawToken[],
	language: ScrollLanguage,
): DraftUnit[] | null {
	const segmentIndicesByPiece = new Map<number, number[]>();
	tokens.forEach((token, index) => {
		if (token.kind !== "ResolvableText") return;
		const list = segmentIndicesByPiece.get(token.pieceIndex);
		if (list) list.push(index);
		else segmentIndicesByPiece.set(token.pieceIndex, [index]);
	});
	const drafts: DraftUnit[] = [];
	for (const [pieceIndex, piece] of pieces.entries()) {
		if (!piece.target) continue;
		const pieceSegments = segmentIndicesByPiece.get(pieceIndex);
		if (!pieceSegments || pieceSegments.length === 0) continue;
		if (
			piece.target.language !== language ||
			!isScrollLanguage(piece.target.language) ||
			piece.target.family === "Morpheme"
		) {
			return null;
		}
		drafts.push({
			pieceIndex,
			letters: piece.letters,
			target: piece.target,
			segments: [...pieceSegments],
		});
	}
	return drafts;
}

/**
 * Saying lexical reflexives group with their verb when both pieces target
 * the same `Lexeme/VERB` (de/ADR-0010, ADR 0050).
 */
function mergeReflexiveVerbDrafts(
	drafts: readonly DraftUnit[],
	language: ScrollLanguage,
): DraftUnit[] {
	const merged: DraftUnit[] = [];
	const verbUnitByForm = new Map<string, DraftUnit>();
	const isReflexiveLetters = (letters: string) =>
		REFLEXIVE_WORD_FORMS.has(letters.trim().toLocaleLowerCase(language));
	for (const draft of drafts) {
		if (draft.target.family !== "Lexeme" || draft.target.kind !== "VERB") {
			merged.push(draft);
			continue;
		}
		const existing = verbUnitByForm.get(draft.target.canonicalForm);
		if (
			existing &&
			(isReflexiveLetters(draft.letters) ||
				isReflexiveLetters(existing.letters))
		) {
			existing.segments.push(...draft.segments);
			existing.segments.sort((left, right) => left - right);
			continue;
		}
		verbUnitByForm.set(draft.target.canonicalForm, draft);
		merged.push(draft);
	}
	return merged;
}

/**
 * Builds the deterministic Sentence (`segments` + `units`) for a phraseme's
 * stored Constituents (ADR 0050, Dumgen ADR 0007): each linked piece becomes
 * one routed unit over its `ResolvableText` Segments, fused adjacent pieces
 * carry their `fusionGroup` and component `surface`s, and fillers stay plain.
 * Returns null if any linked piece cannot route to a clickable click target.
 */
export function buildBreakdownSentence(input: {
	readonly language: ScrollLanguage;
	readonly constituents: readonly ConstituentPiece[];
	/** Map from `normalizeFusionForm(language, spelling)` to its ordered component surfaces. */
	readonly fusions?: ReadonlyMap<string, readonly string[]>;
}): BreakdownSentence | null {
	const pieces = asParsedPieces(input.constituents);
	const tokens = tokenizePieces(pieces);
	if (tokens.length === 0 || tokens.length > MAX_SEGMENTS_PER_SENTENCE) {
		return null;
	}
	const segments = buildSegmentsWithFusions(
		tokens,
		input.language,
		input.fusions,
	);
	const drafts = collectDraftUnits(pieces, tokens, input.language);
	if (!drafts) return null;
	const units: StoredUnit[] = mergeReflexiveVerbDrafts(drafts, input.language)
		.map((draft): StoredUnit => {
			const identity =
				draft.segments.length === 1
					? closedIdentityFromLemma(draft.target)
					: undefined;
			return {
				segments: draft.segments,
				route: {
					language: input.language,
					family: draft.target.family,
					kind: draft.target.kind,
				},
				...(identity ? { identity } : {}),
			} as StoredUnit;
		})
		.sort(
			(left, right) => (left.segments[0] ?? 0) - (right.segments[0] ?? 0),
		);
	if (units.length === 0) return null;
	assertSentenceUnits({ segments, units });
	return {
		stitchedText: segments.map(({ text }) => text).join(""),
		segments,
		units,
	};
}
