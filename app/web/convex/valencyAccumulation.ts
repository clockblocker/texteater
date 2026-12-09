import { isRecord } from "common-utils";
import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";
import {
	loadOccurrenceKnowledge,
	publishAccumulatedContribution,
} from "./model/knowledgeAccumulation";

/**
 * Valency accumulation (ADR 0034): a Reading's concrete Valency Patterns
 * grow click by click, and each Attestation records the concrete pattern it
 * realized (`realizedValencyPattern`) so each Visitor sees only the
 * patterns they have met.
 */

function isValencyPattern(value: unknown): boolean {
	return (
		Array.isArray(value) &&
		value.length > 0 &&
		value.every(
			(complement) =>
				isRecord(complement) && typeof complement.kind === "string",
		)
	);
}

export const begin = internalQuery({
	args: {
		attestationId: v.id("attestations"),
	},
	returns: v.union(
		v.null(),
		v.object({
			readingId: v.id("readings"),
			reading: v.any(),
			encounter: v.any(),
			attestation: v.any(),
			valency: v.any(),
		}),
	),
	handler: async (ctx, args) => {
		const loaded = await loadOccurrenceKnowledge(ctx, args.attestationId);
		if (!loaded) return null;
		const { occurrence, knowledge } = loaded;
		const storedValency =
			isRecord(knowledge) && Array.isArray(knowledge.valency)
				? knowledge.valency.filter(isValencyPattern)
				: [];
		return {
			readingId: occurrence.reading._id,
			reading: occurrence.publicReading,
			encounter: occurrence.encounter,
			attestation: occurrence.publicAttestation,
			valency: storedValency,
		};
	},
});

/**
 * Records `realizedPattern` on the Attestation and, when `changes` is
 * non-empty, contributes the newly discovered Valency Pattern to the
 * Reading's stored Knowledge through Dumdict.
 */
export const publish = internalMutation({
	args: {
		attestationId: v.id("attestations"),
		readingId: v.id("readings"),
		reading: v.any(),
		changes: v.array(v.any()),
		realizedPattern: v.union(v.null(), v.any()),
	},
	returns: v.union(
		v.object({ status: v.literal("Committed") }),
		v.object({ status: v.literal("Rejected"), message: v.string() }),
	),
	handler: async (ctx, args) => {
		const committed = await publishAccumulatedContribution(ctx, {
			readingId: args.readingId,
			reading: args.reading,
			changes: args.changes,
			aspect: "valency",
			requireNonEmpty: false,
			invalidChangesMessage:
				"Valency accumulation publishes valency Contributes only.",
			rejectedMessage: "The valency pattern could not be planned.",
		});
		if (committed.status !== "Committed") return committed;
		if (
			args.realizedPattern !== null &&
			isValencyPattern(args.realizedPattern)
		) {
			const attestation = await ctx.db.get(args.attestationId);
			if (attestation && attestation.readingId === args.readingId) {
				await ctx.db.patch(args.attestationId, {
					realizedValencyPattern: args.realizedPattern,
				});
			}
		}
		return committed;
	},
});
