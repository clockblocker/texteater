import { isRecord } from "common-utils";
import { parseUnit } from "dumling";
import type * as Dumling from "dumling/types";
import { extractGovernmentFacets } from "dumrel";
import type * as Dumrel from "dumrel/types";
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { readingValue } from "./occurrenceAttestations";

const MAX_GOVERNMENT_EDGES_PER_READING = 64;

function isValencyFrame(value: unknown): value is Dumrel.ValencyFrame {
	return Array.isArray(value);
}

function buildGovernmentEdgeRow(
	lemma: Doc<"lemmas">,
	ownerReadingKey: string,
	facet: Dumrel.GovernmentFacet,
	patternCount: number,
) {
	return {
		language: lemma.language,
		facetKey: facet.facetKey,
		facetKind: facet.facetKind,
		...(facet.preposition !== undefined
			? { prepositionForm: facet.preposition.canonicalForm }
			: {}),
		...(facet.governedCase !== undefined && facet.governedCase !== null
			? { governedCase: facet.governedCase }
			: {}),
		...(facet.clauseForm !== undefined
			? { clauseForm: facet.clauseForm }
			: {}),
		label: facet.label,
		ownerReadingKey,
		ownerLemmaKey: lemma.lemmaKey,
		ownerCanonicalForm: lemma.canonicalForm,
		ownerKind: lemma.kind,
		patternCount,
	};
}

function countPatternsByFacet(
	readingVal: Dumling.Reading,
	valency: Dumrel.ValencyFrame,
): Map<string, number> {
	const counts = new Map<string, number>();
	for (const pattern of valency) {
		for (const facet of extractGovernmentFacets(readingVal, [pattern])) {
			counts.set(facet.facetKey, (counts.get(facet.facetKey) ?? 0) + 1);
		}
	}
	return counts;
}

/**
 * Syncs the inverse `governmentEdges` index rows for `ownerReadingKey` from
 * `knowledge.valency` (ADR 0059). Idempotent and diff-based so unchanged
 * valency frames perform zero writes.
 */
export async function syncGovernmentEdges(
	ctx: MutationCtx,
	ownerReadingKey: string,
	knowledge: unknown,
): Promise<void> {
	const existing = await ctx.db
		.query("governmentEdges")
		.withIndex("by_owner_reading_key", (q) =>
			q.eq("ownerReadingKey", ownerReadingKey),
		)
		.take(MAX_GOVERNMENT_EDGES_PER_READING + 1);

	const valency = isRecord(knowledge) ? knowledge.valency : undefined;
	if (!isValencyFrame(valency) || valency.length === 0) {
		if (existing.length > 0) {
			await Promise.all(existing.map((row) => ctx.db.delete(row._id)));
		}
		return;
	}

	const reading = await ctx.db
		.query("readings")
		.withIndex("by_reading_key", (q) => q.eq("readingKey", ownerReadingKey))
		.unique();
	if (!reading) return;
	const lemma = await ctx.db.get(reading.lemmaId);
	if (!lemma) return;

	const parsedReading = parseUnit(readingValue(reading, lemma));
	if (!parsedReading.success || parsedReading.chain.unitKind !== "Reading") {
		return;
	}
	const readingVal = parsedReading.chain.value;
	const desiredFacets = extractGovernmentFacets(readingVal, valency);
	const patternCountByKey = countPatternsByFacet(readingVal, valency);

	const existingByKey = new Map(
		existing.map((row) => [row.facetKey, row] as const),
	);
	const writes: Promise<unknown>[] = [];

	for (const facet of desiredFacets.slice(
		0,
		MAX_GOVERNMENT_EDGES_PER_READING,
	)) {
		const patternCount = patternCountByKey.get(facet.facetKey) ?? 1;
		const stored = existingByKey.get(facet.facetKey);
		if (stored) {
			existingByKey.delete(facet.facetKey);
			if (
				stored.patternCount !== patternCount ||
				stored.label !== facet.label ||
				stored.ownerCanonicalForm !== lemma.canonicalForm
			) {
				writes.push(
					ctx.db.patch(stored._id, {
						patternCount,
						label: facet.label,
						ownerCanonicalForm: lemma.canonicalForm,
					}),
				);
			}
			continue;
		}
		writes.push(
			ctx.db.insert(
				"governmentEdges",
				buildGovernmentEdgeRow(
					lemma,
					ownerReadingKey,
					facet,
					patternCount,
				),
			),
		);
	}

	for (const obsolete of existingByKey.values()) {
		writes.push(ctx.db.delete(obsolete._id));
	}
	if (writes.length > 0) await Promise.all(writes);
}
