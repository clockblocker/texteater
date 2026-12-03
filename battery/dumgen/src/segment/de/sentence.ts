/**
 * One German Sentence as the unit stage reads it. Its ResolvableText
 * Segments become dense 1-based pieces, each with the word it stands for,
 * the written word it was split from, its clause, and its span.
 */
import { fusedPieceAt } from "../fusion-table.js";
import type { Segment } from "../segmented-sentence.js";
import { germanFusionTable } from "./fusion-entries.js";

export type Piece = {
	/** Dense 1-based piece ID. */
	readonly id: number;
	/** The Segment index the output names. */
	readonly segment: number;
	readonly text: string;
	/** The word it stands for: `dem` for the `m` of `im`, else its text. */
	readonly surface: string;
	/**
	 * The spelling every inventory lookup reads (an auxiliary, a modal, a
	 * pronoun, a particle): the word a fused verb or pronoun stands for, so
	 * `Bis` and `te` of `Biste` read as `bist` and `du` (#1338), else its
	 * letters. A fused preposition or article piece keeps its letters, since
	 * its readers read its fused word (`isArticle`, `isAdposition`).
	 */
	readonly word: string;
	/** The whole written word when the piece is one part of a fused word. */
	readonly fusedWord?: string;
	/** Clauses are split at punctuation; used only for candidate windows. */
	readonly clause: number;
	/**
	 * The span the piece stands in, which no host and no link crosses. A
	 * span ends at . ; : ! ?, and a parenthesis or bracket is a span of its
	 * own, after which the span it interrupted resumes.
	 */
	readonly span: number;
};

export type Sentence = {
	readonly text: string;
	readonly pieces: readonly Piece[];
	readonly segments: readonly Segment[];
};

const clauseBreak = /[,;:.!?–—"„“”«»‚‘’()[\]]/u;
const spanBreak = /[;:.!?]/u;

export function sentenceOf(input: {
	readonly segments: readonly Segment[];
}): Sentence {
	const { segments } = input;
	const pieces: Piece[] = [];
	let clause = 0;
	let spans = 0;
	const open: number[] = [0];
	for (const [index, segment] of segments.entries()) {
		if (segment.kind === "Punctuation") {
			if (clauseBreak.test(segment.text)) clause++;
			if (segment.text === "(" || segment.text === "[")
				open.push(++spans);
			else if (
				(segment.text === ")" || segment.text === "]") &&
				open.length > 1
			)
				open.pop();
			else if (spanBreak.test(segment.text))
				open[open.length - 1] = ++spans;
		}
		if (segment.kind !== "ResolvableText") continue;
		const surface = segment.surface ?? segment.text;
		const role = fusedPieceAt(germanFusionTable, segments, index)?.role;
		pieces.push({
			id: pieces.length + 1,
			segment: index,
			text: segment.text,
			surface,
			word:
				role === "Verb" || role === "Pronoun" ? surface : segment.text,
			clause,
			span: open[open.length - 1] ?? 0,
		});
	}
	const withFusion = pieces.map((piece) => {
		let start = piece.segment;
		while (segments[start - 1]?.kind === "ResolvableText") start--;
		let end = piece.segment;
		while (segments[end + 1]?.kind === "ResolvableText") end++;
		if (start === end) return piece;
		const fusedWord = segments
			.slice(start, end + 1)
			.map(({ text }) => text)
			.join("");
		return { ...piece, fusedWord };
	});
	return {
		text: segments.map(({ text }) => text).join(""),
		pieces: withFusion,
		segments,
	};
}
