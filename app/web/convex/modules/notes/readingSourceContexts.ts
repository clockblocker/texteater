import { canonicalJson } from "common-utils";
import { type Infer, v } from "convex/values";
import type * as Dumrel from "dumrel/types";

import type { Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { loadCompleteOccurrenceMembers } from "../../model/occurrenceAttestations";
import { governedCaseValidator } from "./readingKnowledgeValidator";
import {
	occurrenceSourceFields,
	projectOccurrenceSource,
} from "./sourceContext";

const MAX_VISITOR_ENCOUNTERS = 100;
const SOURCE_CONTEXT_PAGE_SIZE = 6;

export const encounterSummaryValidator = v.object({
	count: v.number(),
	scrollCount: v.number(),
	capped: v.boolean(),
});

/** One page of a Reading's Source Contexts, loaded apart from the Note body. */
export const sourceContextPageValidator = v.object({
	page: v.array(
		v.object({
			attestationId: v.id("attestations"),
			...occurrenceSourceFields,
			memberTexts: v.array(v.string()),
			/** The case an ADP occurrence's complement took (ADR 0053). */
			realizedCase: v.optional(governedCaseValidator),
		}),
	),
	continueCursor: v.string(),
	isDone: v.boolean(),
});

type SourceContextProjection = Infer<
	typeof sourceContextPageValidator
>["page"][number];

/**
 * This Visitor's encounter summary (deduplicated by occurrence) and realized
 * Valency Patterns (ADR 0034) for one Reading, read in one bounded scan.
 */
export async function loadVisitorEncounterHistory(
	ctx: QueryCtx,
	readingId: Id<"readings">,
	visitorId: string,
) {
	const encounters = await ctx.db
		.query("visitorEncounters")
		.withIndex("by_visitor_id_and_reading_id", (q) =>
			q.eq("visitorId", visitorId).eq("readingId", readingId),
		)
		.order("asc")
		.take(MAX_VISITOR_ENCOUNTERS + 1);
	const capped = encounters.length > MAX_VISITOR_ENCOUNTERS;
	const sampled = capped
		? encounters.slice(0, MAX_VISITOR_ENCOUNTERS)
		: encounters;
	const occurrenceKeys = new Set<string>();
	const scrollIds = new Set<Id<"scrolls">>();
	const attestationIds = new Set<Id<"attestations">>();
	for (const encounter of sampled) {
		occurrenceKeys.add(encounter.attestationId ?? encounter.segmentId);
		scrollIds.add(encounter.scrollId);
		if (encounter.attestationId)
			attestationIds.add(encounter.attestationId);
	}
	const encounterSummary = {
		count: occurrenceKeys.size,
		scrollCount: scrollIds.size,
		capped,
	};
	if (attestationIds.size === 0) {
		return { encounterSummary, realizedValency: [] as unknown[] };
	}
	const attestations = await Promise.all(
		[...attestationIds].map((id) => ctx.db.get(id)),
	);
	const realizedValency: unknown[] = [];
	const seen = new Set<string>();
	for (const attestation of attestations) {
		const pattern = attestation?.realizedValencyPattern;
		if (!Array.isArray(pattern) || pattern.length === 0) continue;
		const key = canonicalJson(pattern);
		if (seen.has(key)) continue;
		seen.add(key);
		realizedValency.push(pattern);
	}
	return { encounterSummary, realizedValency };
}

/**
 * One page of the Source Contexts this Visitor has encountered, newest
 * Encounter first. It pages the Visitor's own Encounters of the Reading, so
 * other Visitors' occurrences never leave a page empty.
 */
export async function loadSourceContextPage(
	ctx: QueryCtx,
	readingId: Id<"readings">,
	readingKey: string,
	visitorId: string,
	contextCursor?: string,
) {
	const result = await ctx.db
		.query("visitorEncounters")
		.withIndex("by_visitor_id_and_reading_id", (q) =>
			q.eq("visitorId", visitorId).eq("readingId", readingId),
		)
		.order("desc")
		.paginate({
			cursor: contextCursor ?? null,
			numItems: SOURCE_CONTEXT_PAGE_SIZE,
		});
	// Encounters of several members of one occurrence quote it once.
	const attestationIds = [
		...new Set(
			result.page.flatMap(({ attestationId }) =>
				attestationId ? [attestationId] : [],
			),
		),
	];
	const projected = await Promise.all(
		attestationIds.map((attestationId) =>
			projectSourceContext(ctx, attestationId, visitorId, readingKey),
		),
	);
	return {
		page: projected.filter((context) => context !== null),
		continueCursor: result.continueCursor,
		isDone: result.isDone,
	};
}

/**
 * One occurrence inside its source Sentence. A Reading's own Definition
 * Scroll never counts as a Source Context for that Reading, so a definition
 * that mentions its headword does not cite itself.
 */
async function projectSourceContext(
	ctx: QueryCtx,
	attestationId: Id<"attestations">,
	visitorId: string,
	ownerReadingKey: string,
): Promise<SourceContextProjection | null> {
	const members = await loadCompleteOccurrenceMembers(ctx, attestationId);
	if (!members) return null;
	const sentence = await ctx.db.get(members.sentenceId);
	if (!sentence) return null;
	const scroll = await ctx.db.get(sentence.scrollId);
	if (!scroll) return null;
	if (scroll.origin?.readingKey === ownerReadingKey) return null;
	const [source, attestation] = await Promise.all([
		projectOccurrenceSource(
			ctx,
			{
				attestationId,
				sentence,
				scroll,
				memberSegmentIndices: members.memberSegmentIndices,
			},
			visitorId,
		),
		ctx.db.get(attestationId),
	]);
	if (!source) return null;
	const realizedCase = occurrenceRealizedCase(attestation?.valencyEvidence);
	return {
		attestationId,
		...source,
		memberTexts: members.memberTexts,
		...(realizedCase ? { realizedCase } : {}),
	};
}

/**
 * The case an occurrence's own complement took: the one bare-case slot no
 * member marks, which only an ADP Attestation records.
 */
function occurrenceRealizedCase(
	valencyEvidence: unknown,
): Dumrel.GovernedCase | undefined {
	if (!Array.isArray(valencyEvidence)) return undefined;
	for (const slot of valencyEvidence as {
		member?: unknown;
		complement?: { kind?: unknown };
		realizedCase?: unknown;
	}[])
		if (
			slot.member === null &&
			slot.complement?.kind === "Case" &&
			(slot.realizedCase === "Acc" ||
				slot.realizedCase === "Dat" ||
				slot.realizedCase === "Gen")
		)
			return slot.realizedCase;
	return undefined;
}
