/**
 * Legacy `#762` German judge state (`judgeState`, `joinRefs`, `Reference`)
 * moved out of `src/segment/de/sentence.ts` when `segment.inUnits` adopted
 * the unified Syntactic Proposer + Rule-Auditor engine (Dumgen ADR 0010).
 */
import type { EntryType } from "@typesafe-ai/sdk";
import type { Piece, Sentence } from "../../../../src/segment/de/sentence.js";
import { unitGuide } from "./unit-guide.js";

function pieceGloss(piece: Piece): string {
	const parts = [piece.text];
	if (piece.surface !== piece.text)
		parts.push(`stands for "${piece.surface}"`);
	if (piece.fusedWord)
		parts.push(`part of the written word "${piece.fusedWord}"`);
	return parts.join(", ");
}

/** How a question names a piece, matching the state's rendering. */
export type Reference = (piece: Piece) => string;

/** The legacy `#762` judge state with the German `unitGuide`. */
export function judgeState(sentence: Sentence): {
	readonly state: Record<string, EntryType>;
	readonly ref: Reference;
} {
	const state: Record<string, EntryType> = {
		sentence: sentence.text,
		pieces: Object.fromEntries(
			sentence.pieces.map((piece) => [`p${piece.id}`, pieceGloss(piece)]),
		),
	};
	state.units = unitGuide;
	return {
		state,
		ref: (piece) => `\`pieces.p${piece.id}\` ("${piece.text}")`,
	};
}

export const joinRefs = (
	sentence: Sentence,
	ref: Reference,
	group: readonly number[],
): string =>
	group
		.map((id) => {
			const piece = sentence.pieces[id - 1];
			if (!piece) throw Error(`No piece p${id}`);
			return ref(piece);
		})
		.join(", ");
