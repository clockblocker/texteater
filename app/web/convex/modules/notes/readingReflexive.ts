import { isRecord } from "common-utils";
import { v } from "convex/values";
import {
	type ReflexiveSlot,
	reflexiveSlotOf,
	supportsLexicalReflexive,
} from "../../../shared/reflexive-slot";
import type { QueryCtx } from "../../_generated/server";
import { findAccumulatedKnowledge } from "../../model/knowledgeCoverage";

/**
 * The Reflexive Slot of a Reading a Note names (ADR 0052), so the Note can
 * print that Reading's Citation. Null when its patterns have none, or while
 * no Knowledge has given it patterns yet.
 */
export const reflexiveSlotValidator = v.union(
	v.null(),
	v.object({
		status: v.union(v.literal("Required"), v.literal("Optional")),
		governedCase: v.union(v.null(), v.literal("Acc"), v.literal("Dat")),
		/** The preposition the reflexive follows: `außer` in `außer sich sein`. */
		preposition: v.union(v.null(), v.string()),
	}),
);

/**
 * The Reflexive Slot in stored Knowledge. The stored value was checked by
 * Dumrel when it was written, so its patterns are read as they stand.
 */
export function storedReflexiveSlot(
	knowledge: unknown,
	language: string,
	emojiDescription?: string,
): ReflexiveSlot | null {
	if (!supportsLexicalReflexive(language)) return null;
	if (!isRecord(knowledge) || !Array.isArray(knowledge.valency)) return null;
	return reflexiveSlotOf(knowledge.valency, emojiDescription, language);
}

/** The Reflexive Slot of a stored Reading, from its accumulated Knowledge. */
export async function loadReflexiveSlot(
	ctx: QueryCtx,
	readingKey: string,
	language: string,
	emojiDescription?: string,
): Promise<ReflexiveSlot | null> {
	if (!supportsLexicalReflexive(language)) return null;
	const row = await findAccumulatedKnowledge(ctx, readingKey);
	return storedReflexiveSlot(row?.knowledge, language, emojiDescription);
}
