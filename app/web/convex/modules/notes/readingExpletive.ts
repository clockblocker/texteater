import { isRecord } from "common-utils";
import { v } from "convex/values";
import {
	type ExpletiveSlot,
	expletiveSlotFromFiniteSurfaces,
	expletiveSlotFromValency,
	supportsExpletiveSubject,
} from "../../../shared/expletive-slot";
import type { Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";

const MAX_EXPLETIVE_SURFACE_SAMPLE = 50;

/**
 * The subject Expletive Slot of a verbal Reading (`es geben`, `(es) fehlen`,
 * `es regnen`). Null for personal verbs, non-verbs, or unsupported languages.
 */
export const expletiveSlotValidator = v.union(
	v.null(),
	v.object({
		status: v.union(v.literal("Required"), v.literal("Optional")),
		pronoun: v.string(),
	}),
);

type StoredValencyPattern = readonly {
	readonly kind: string;
	readonly governedCase?: string;
}[];

/** Reads accumulated valency patterns from stored Knowledge without re-parsing. */
export function storedValencyPatterns(
	knowledge: unknown,
): readonly StoredValencyPattern[] | null {
	if (!isRecord(knowledge) || !Array.isArray(knowledge.valency)) return null;
	return knowledge.valency as readonly StoredValencyPattern[];
}

/**
 * Loads a verbal Reading's Expletive Slot: uses non-empty valency patterns when
 * present (0 extra reads), or falls back to committed finite Surfaces for
 * complementless impersonal verbs (`es regnet` / `het regent`).
 */
export async function loadExpletiveSlot(
	ctx: QueryCtx,
	input: {
		readonly readingId: Id<"readings">;
		readonly lemmaId: Id<"lemmas">;
		readonly language: string;
		readonly kind: string;
		readonly canonicalForm: string;
		readonly valency?: readonly StoredValencyPattern[] | null;
	},
): Promise<ExpletiveSlot | null> {
	if (input.kind !== "VERB" || !supportsExpletiveSubject(input.language)) {
		return null;
	}
	const lemma = {
		language: input.language,
		kind: input.kind,
		canonicalForm: input.canonicalForm,
	};
	const nonEmpty = (input.valency ?? []).filter(
		(pattern) => pattern.length > 0,
	);
	if (nonEmpty.length > 0) {
		return expletiveSlotFromValency(nonEmpty, lemma);
	}
	const attestations = await ctx.db
		.query("attestations")
		.withIndex("by_reading_id", (q) => q.eq("readingId", input.readingId))
		.take(MAX_EXPLETIVE_SURFACE_SAMPLE);
	if (attestations.length > 0) {
		const uniqueSurfaceIds = [
			...new Set(
				attestations.map((attestation) => attestation.surfaceId),
			),
		];
		const loaded = await Promise.all(
			uniqueSurfaceIds.map((surfaceId) => ctx.db.get(surfaceId)),
		);
		const surfaces = loaded.filter((surface) => surface !== null);
		return expletiveSlotFromFiniteSurfaces(surfaces, lemma);
	}
	const lemmaSurfaces = await ctx.db
		.query("surfaces")
		.withIndex("by_lemma_id", (q) => q.eq("lemmaId", input.lemmaId))
		.take(MAX_EXPLETIVE_SURFACE_SAMPLE);
	return expletiveSlotFromFiniteSurfaces(lemmaSurfaces, lemma);
}
