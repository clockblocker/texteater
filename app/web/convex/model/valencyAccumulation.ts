import { routeOf } from "dumling";
import { allowedComplementKinds, selectKnowledge } from "dumrel";
import { parseSupportedReading } from "../../server/operationalParsing";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import {
	type KnownAccumulationTarget,
	shouldScheduleAccumulation,
} from "./knowledgeAccumulation";
import { readingValue } from "./occurrenceAttestations";

/**
 * Schedules post-click valency accumulation for a freshly committed
 * occurrence (ADR 0034): extracts or matches the concrete Valency Pattern
 * realized by this Attestation, records `realizedValencyPattern` on the
 * Attestation, and contributes the pattern to the Reading if new.
 *
 * Skips routes whose Knowledge Policy lacks `valency`, and skips an
 * unauthored Reading's very first Attestation (whose `knowledgeGeneration`
 * run produces its initial valency pattern and records it on the
 * Attestation).
 */
export async function scheduleValencyAccumulation(
	ctx: MutationCtx,
	input: {
		readonly attestationId: Id<"attestations">;
		readonly inspectRequestId?: string;
		readonly known?: KnownAccumulationTarget;
	},
): Promise<void> {
	let reading: Doc<"readings"> | null;
	let lemma: Doc<"lemmas"> | null;
	if (input.known) {
		reading = input.known.reading;
		lemma = input.known.lemma;
	} else {
		const attestation = await ctx.db.get(input.attestationId);
		if (!attestation) return;
		reading = await ctx.db.get(attestation.readingId);
		lemma = reading ? await ctx.db.get(reading.lemmaId) : null;
	}
	if (!reading || !lemma) return;
	const readingVal = parseSupportedReading(readingValue(reading, lemma));
	const selected = selectKnowledge({ route: routeOf(readingVal.lemma) });
	if (
		!selected.success ||
		!("valency" in selected.value) ||
		allowedComplementKinds(readingVal.lemma).length === 0
	)
		return;
	if (!(await shouldScheduleAccumulation(ctx, input))) return;
	await ctx.scheduler.runAfter(
		0,
		internal.valencyAccumulationActions.accumulate,
		{
			attestationId: input.attestationId,
			...(input.inspectRequestId
				? { inspectRequestId: input.inspectRequestId }
				: {}),
		},
	);
}
