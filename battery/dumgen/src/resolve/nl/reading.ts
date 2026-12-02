/**
 * Dutch Reading resolution wiring: Dutch target-in-sentence marking (expanding
 * partial fused words like `zo'n` → `zo` + `een`, `Zo’n` → `Zo` + `een`, `da's`
 * → `dat` + `is`, `gaat-ie` → `gaat` + `hij`), Dutch judge/generation prompts,
 * and Dutch's 🪞 lexical-reflexive policy (ADR 0052, nl/ADR-0009, nl/ADR-0010).
 */
import { reflexiveMarker } from "dumcorpus/inventories";
import type { ReadingLanguageConfig } from "../../language-module.js";
import { findAdjacentDutchFusion } from "../../segment/nl/normalize.js";
import {
	emojiDescriptionSchemaFor,
	holdsReflexive,
	type MarkTargetSegment,
	markTargetSegments,
} from "../reading-helpers.js";
import {
	dutchGenerationPrompt,
	dutchJudgePolicy,
	dutchJudgeQuestion,
	dutchReadingGeneration,
} from "./reading-prompts.js";

/**
 * Expands a Dutch fused piece (`zo` / `'n` from `zo'n`/`Zo’n`, `da` / `'s`
 * from `da's`, `gaat` / `-ie` from `gaat-ie`) to its full Surface word when
 * only one half of the fusion is marked.
 */
function spelledOutDutchPiece(
	segments: readonly MarkTargetSegment[],
	marked: ReadonlySet<number>,
	index: number,
): string | undefined {
	const fusion = findAdjacentDutchFusion(segments, index);
	if (!fusion) return undefined;
	if (marked.has(fusion.otherIndex)) return undefined;
	return fusion.components[fusion.component].surface;
}

/**
 * Marks a Dutch unit's Segments in a Sentence with `<TARGET>…</TARGET>`,
 * spelling out partial Dutch fusions so Luna and jev see full Dutch words.
 */
export function markDutchTarget(
	segments: readonly MarkTargetSegment[],
	unitSegments: readonly number[],
): string {
	const hasKinds = segments.every(({ kind }) => kind !== undefined);
	if (!hasKinds) return markTargetSegments(segments, unitSegments);
	return markTargetSegments(segments, unitSegments, spelledOutDutchPiece, {
		separateAdjacentOverrides: true,
	});
}

export const dutchEmojiDescriptionSchema = emojiDescriptionSchemaFor(
	dutchReadingGeneration.schema,
);

/** Dutch Reading configuration plugged into `LanguageModule.reading`. */
export const dutchReadingConfig: ReadingLanguageConfig<"nl"> = {
	judgePolicy: dutchJudgePolicy,
	judgeQuestion: dutchJudgeQuestion,
	generationPrompt: dutchGenerationPrompt,
	emojiDescriptionSchemaDescription: dutchReadingGeneration.schema,
	reflexivePolicy: {
		marker: reflexiveMarker,
		holdsReflexive,
	},
};
