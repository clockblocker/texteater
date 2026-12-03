/**
 * Shared state and answer-reading helpers for Step 3 segmentation assembly.
 */
import type { Answers } from "../ask.js";

export function choiceProbs(
	answers: Answers,
	id: string,
): Readonly<Record<string, number>> | undefined {
	const ans = answers[id];
	return ans?.type === "choice" ? ans.probabilities : undefined;
}

export function noulVal(answers: Answers, id: string): number | undefined {
	const ans = answers[id];
	return ans?.type === "noul" ? ans.noul : undefined;
}

export function sumShares(
	probs: Readonly<Record<string, number>> | undefined,
	...keys: string[]
): number {
	if (!probs) return 0;
	let total = 0;
	for (const key of keys) total += probs[key] ?? 0;
	return total;
}

export type AssemblyState = {
	readonly edges: [number, number][];
	readonly sayingPieces: Set<number>;
	readonly hardLocked: Set<number>;
	readonly locutionPieces: Set<number>;
	readonly verbComplexPieces: Set<number>;
	readonly fixedRoutes: Map<string, string>;
	readonly namePieceSets: Set<number>[];
	readonly forcedPronounIds: Set<number>;
	readonly isOpen: (id: number) => boolean;
};

export function createAssemblyState(): AssemblyState {
	const sayingPieces = new Set<number>();
	const hardLocked = new Set<number>();
	return {
		edges: [],
		sayingPieces,
		hardLocked,
		locutionPieces: new Set(),
		verbComplexPieces: new Set(),
		fixedRoutes: new Map(),
		namePieceSets: [],
		forcedPronounIds: new Set(),
		isOpen: (id) => !sayingPieces.has(id) && !hardLocked.has(id),
	};
}
