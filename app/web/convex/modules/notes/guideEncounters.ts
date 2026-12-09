import { v } from "convex/values";
import { SCROLL_TARGET_LANGUAGE } from "../../../shared/supported-target-language";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { loadCompleteOccurrenceMembers } from "../../model/occurrenceAttestations";
import { projectSentenceViewBatch } from "../scroll/sentenceView";
import {
	assembleOccurrenceSource,
	occurrenceSourceFields,
	projectSourceOrigin,
} from "./sourceContext";

const DEFAULT_GUIDE_ENCOUNTER_LIMIT = 8;
const PER_FACET_SCAN_LIMIT = 24;
const COUNT_PROBE_LIMIT = 50;

export const guideEncounterValidator = v.object({
	attestationId: v.id("attestations"),
	facetKey: v.string(),
	salient: v.boolean(),
	...occurrenceSourceFields,
	memberTexts: v.array(v.string()),
});

async function queryFacetRows(
	ctx: QueryCtx,
	input: {
		readonly visitorId: string;
		readonly language: string;
		readonly facetKey: string;
		readonly salient: boolean;
		readonly limit: number;
	},
): Promise<Doc<"visitorEncounterFacets">[]> {
	return ctx.db
		.query("visitorEncounterFacets")
		.withIndex("by_visitor_lang_facet_salient_time", (q) =>
			q
				.eq("visitorId", input.visitorId)
				.eq("language", input.language)
				.eq("facetKey", input.facetKey)
				.eq("salient", input.salient),
		)
		.order("desc")
		.take(input.limit);
}

/**
 * Selects salient-first, readingKey-deduped facet hits for one facet key
 * (falling back to `salient: false` only when fewer than `target` unique
 * readings exist).
 */
async function collectSalientFirstForFacet(
	ctx: QueryCtx,
	input: {
		readonly visitorId: string;
		readonly language: string;
		readonly facetKey: string;
		readonly target: number;
		readonly seenReadings: Set<string>;
		readonly seenAttestations: Set<Id<"attestations">>;
	},
): Promise<Doc<"visitorEncounterFacets">[]> {
	const picked: Doc<"visitorEncounterFacets">[] = [];
	const pushRows = (rows: readonly Doc<"visitorEncounterFacets">[]) => {
		for (const row of rows) {
			if (picked.length >= input.target) break;
			if (
				input.seenReadings.has(row.readingKey) ||
				input.seenAttestations.has(row.attestationId)
			) {
				continue;
			}
			input.seenReadings.add(row.readingKey);
			input.seenAttestations.add(row.attestationId);
			picked.push(row);
		}
	};

	const salientRows = await queryFacetRows(ctx, {
		visitorId: input.visitorId,
		language: input.language,
		facetKey: input.facetKey,
		salient: true,
		limit: PER_FACET_SCAN_LIMIT,
	});
	pushRows(salientRows);

	if (picked.length < input.target) {
		const nonSalientRows = await queryFacetRows(ctx, {
			visitorId: input.visitorId,
			language: input.language,
			facetKey: input.facetKey,
			salient: false,
			limit: PER_FACET_SCAN_LIMIT,
		});
		pushRows(nonSalientRows);
	}
	return picked;
}

function mergeBalancedBuckets(
	buckets: readonly (readonly Doc<"visitorEncounterFacets">[])[],
	limit: number,
): Doc<"visitorEncounterFacets">[] {
	const chosen: Doc<"visitorEncounterFacets">[] = [];
	const seenReadings = new Set<string>();
	const seenAttestations = new Set<Id<"attestations">>();
	let round = 0;
	while (chosen.length < limit) {
		let addedInRound = false;
		for (const bucket of buckets) {
			const row = bucket[round];
			if (
				!row ||
				seenReadings.has(row.readingKey) ||
				seenAttestations.has(row.attestationId)
			) {
				continue;
			}
			seenReadings.add(row.readingKey);
			seenAttestations.add(row.attestationId);
			chosen.push(row);
			addedInRound = true;
			if (chosen.length >= limit) break;
		}
		if (!addedInRound) break;
		round += 1;
	}
	return chosen;
}

async function selectFacetRows(
	ctx: QueryCtx,
	input: {
		readonly visitorId: string;
		readonly language: string;
		readonly uniqueFacets: readonly string[];
		readonly balanced: boolean;
		readonly limit: number;
	},
): Promise<Doc<"visitorEncounterFacets">[]> {
	if (input.balanced && input.uniqueFacets.length > 1) {
		const perFacetCap = Math.max(
			1,
			Math.ceil(input.limit / input.uniqueFacets.length),
		);
		const buckets = await Promise.all(
			input.uniqueFacets.map((facetKey) =>
				collectSalientFirstForFacet(ctx, {
					visitorId: input.visitorId,
					language: input.language,
					facetKey,
					target: perFacetCap + 2,
					seenReadings: new Set<string>(),
					seenAttestations: new Set<Id<"attestations">>(),
				}),
			),
		);
		return mergeBalancedBuckets(buckets, input.limit);
	}
	const chosen: Doc<"visitorEncounterFacets">[] = [];
	const seenReadings = new Set<string>();
	const seenAttestations = new Set<Id<"attestations">>();
	for (const facetKey of input.uniqueFacets) {
		if (chosen.length >= input.limit) break;
		const rows = await collectSalientFirstForFacet(ctx, {
			visitorId: input.visitorId,
			language: input.language,
			facetKey,
			target: input.limit - chosen.length,
			seenReadings,
			seenAttestations,
		});
		chosen.push(...rows);
	}
	return chosen;
}

/**
 * Loads salient-first, readingKey-deduped `"Your encounters"` for a Feature
 * Guide or Category Hub (with balanced per-facet sampling on Category Hubs and
 * optional single-facet filtering) (ADR 0060).
 */
export async function loadGuideEncounters(
	ctx: QueryCtx,
	input: {
		readonly visitorId: string | undefined;
		readonly language: string;
		readonly facetKeys: readonly string[];
		readonly balanced?: boolean;
		readonly limit?: number;
	},
) {
	if (!input.visitorId || input.facetKeys.length === 0) return [];
	const chosen = await selectFacetRows(ctx, {
		visitorId: input.visitorId,
		language: input.language,
		uniqueFacets: [...new Set(input.facetKeys)],
		balanced: Boolean(input.balanced),
		limit: input.limit ?? DEFAULT_GUIDE_ENCOUNTER_LIMIT,
	});
	if (chosen.length === 0) return [];

	const loaded = await Promise.all(
		chosen.map(async (facetRow) => {
			const [members, sentence, scroll] = await Promise.all([
				loadCompleteOccurrenceMembers(ctx, facetRow.attestationId),
				ctx.db.get(facetRow.sentenceId),
				ctx.db.get(facetRow.scrollId),
			]);
			if (!members || !sentence || !scroll) return null;
			const origin = await projectSourceOrigin(ctx, scroll);
			if (!origin) return null;
			return {
				facetRow,
				members,
				sentence,
				scroll,
				scrollLanguage: scroll.language ?? SCROLL_TARGET_LANGUAGE,
				origin,
			};
		}),
	);
	const surviving = loaded.filter(
		(entry): entry is NonNullable<typeof entry> => entry !== null,
	);
	if (surviving.length === 0) return [];

	const sentenceViews = await projectSentenceViewBatch(
		ctx,
		surviving.map(({ sentence, scrollLanguage }) => ({
			sentence,
			targetLanguage: scrollLanguage,
		})),
		input.visitorId,
	);

	return surviving.flatMap((entry, index) => {
		const view = sentenceViews[index];
		if (!view) return [];
		const source = assembleOccurrenceSource(
			{
				attestationId: entry.facetRow.attestationId,
				sentence: entry.sentence,
				scroll: entry.scroll,
				memberSegmentIndices: entry.members.memberSegmentIndices,
			},
			entry.origin,
			view.segments,
		);
		return [
			{
				attestationId: entry.facetRow.attestationId,
				facetKey: entry.facetRow.facetKey,
				salient: entry.facetRow.salient,
				...source,
				memberTexts: entry.members.memberTexts,
			},
		];
	});
}

/**
 * Bounded encounter counter per facet key (probing salient + non-salient up to
 * 50 distinct encounters per facet) for Sidebar / Category Hub badges.
 */
export async function countVisitorFacetEncounters(
	ctx: QueryCtx,
	visitorId: string | undefined,
	language: string,
	facetKeys: readonly string[],
): Promise<ReadonlyMap<string, number>> {
	const counts = new Map<string, number>();
	if (!visitorId || facetKeys.length === 0) return counts;
	const unique = [...new Set(facetKeys)];
	const results = await Promise.all(
		unique.map(async (facetKey) => {
			const [salientRows, nonSalientRows] = await Promise.all([
				queryFacetRows(ctx, {
					visitorId,
					language,
					facetKey,
					salient: true,
					limit: COUNT_PROBE_LIMIT,
				}),
				queryFacetRows(ctx, {
					visitorId,
					language,
					facetKey,
					salient: false,
					limit: COUNT_PROBE_LIMIT,
				}),
			]);
			const distinctAtts = new Set([
				...salientRows.map((r) => r.attestationId),
				...nonSalientRows.map((r) => r.attestationId),
			]);
			return [facetKey, distinctAtts.size] as const;
		}),
	);
	for (const [facetKey, count] of results) {
		counts.set(facetKey, count);
	}
	return counts;
}
