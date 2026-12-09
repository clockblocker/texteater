import { isRecord } from "common-utils";
import type { PendingSemanticRelationRecord } from "dumdict/pending";
import type { ReadingEntry } from "dumdict/planning";
import type * as Dumling from "dumling/types";
import {
	foldedCanonicalForm,
	lemmaIdentityKey,
	readingIdentityKey,
} from "../../server/linguisticIdentity";
import type { SupportedTargetLanguage } from "../../shared/supported-target-language";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { pendingRecordLocatorIndexKey } from "../model/dumdictPendingIndexes";
import {
	lemmaValue,
	readingValue,
	surfaceValue,
} from "../model/occurrenceAttestations";
import {
	type AnyRecord,
	optionalRecord,
	requireRecord,
	withoutKeys,
} from "../model/readingKnowledge";

export const MAX_PLANNED_CHANGES = 50;
export const MAX_PATCH_OPS = 50;
export const MAX_READING_CANDIDATES = 40;
const MAX_CONTEXT_KEYS = 50;
export const MAX_PENDING_RELATIONS_PER_SLICE = 100;
const MAX_CLEANUP_CANDIDATE_LEMMAS = 100;
const MAX_RELATION_NEIGHBOURHOOD_LEMMAS = 100;
const MAX_RELATION_NEIGHBOURHOOD_READINGS = 200;
export const MAX_RELATIONS_PER_READING = 200;

export type ServerCtx = QueryCtx | MutationCtx;
export type CompactReadingEntry = AnyRecord & {
	reading: unknown;
	knowledge?: AnyRecord;
};

/**
 * The store revision every Dumdict slice and commit reports. Dumdict's storage
 * contract versions each slice so a plan built across transactions can be
 * checked when it commits. tf-demo plans and commits every dictionary change
 * in one Convex mutation, whose optimistic concurrency already retries a plan
 * whose reads changed; the action-side adapter only reads. So the revision
 * never advances and `revisionMatches` always holds.
 */
export const DICTIONARY_REVISION = "convex";

export function withoutSemanticRelationTargets(value: unknown): unknown {
	const knowledge =
		value === undefined
			? undefined
			: requireRecord(value, "Reading Knowledge");
	if (!knowledge) return undefined;
	const result = withoutKeys(knowledge, ["semanticRelations"]);
	const relations = knowledge.semanticRelations;
	if (isRecord(relations) && relations.targetKind === "reading")
		result.semanticRelations = { targetKind: "reading" };
	return Object.keys(result).length === 0 ? undefined : result;
}

/**
 * A stored Reading Entry as Dumdict's type. Entries are written only from
 * planned changes parsed at the write boundary, and every Knowledge Change
 * revalidates the Knowledge it extends against its Reading.
 */
export function storedReadingEntry<
	L extends SupportedTargetLanguage = SupportedTargetLanguage,
>(stored: { readonly entry: CompactReadingEntry }): ReadingEntry<L> {
	return structuredClone(stored.entry) as unknown as ReadingEntry<L>;
}

export function pendingLocatorKey(recordValue: unknown): string {
	const record = requireRecord(recordValue, "Pending Semantic Relation");
	return pendingRecordLocatorIndexKey(
		record as unknown as PendingSemanticRelationRecord<Dumling.Language>,
	);
}

export function uniqueBoundedKeys(
	values: readonly string[],
	context: string,
): string[] {
	if (values.length > MAX_CONTEXT_KEYS) {
		throw new Error(
			`${context} supports at most ${MAX_CONTEXT_KEYS} raw keys.`,
		);
	}
	const unique = [...new Set(values)];
	return unique;
}

export function assertPlanBudget(
	estimatedChanges: number,
	context: string,
): void {
	if (estimatedChanges > MAX_PLANNED_CHANGES) {
		throw new Error(
			`${context} can produce at most ${MAX_PLANNED_CHANGES} planned changes; this request can produce ${estimatedChanges}.`,
		);
	}
}

export async function findCanonicalLemmaByKey(
	ctx: ServerCtx,
	lemmaKey: string,
) {
	return ctx.db
		.query("lemmas")
		.withIndex("by_lemma_key", (q) => q.eq("lemmaKey", lemmaKey))
		.unique();
}

export async function findCanonicalLemma(ctx: ServerCtx, lemma: unknown) {
	return findCanonicalLemmaByKey(ctx, lemmaIdentityKey(lemma));
}

export async function findLemma(ctx: ServerCtx, lemma: unknown) {
	return findLemmaByKey(ctx, lemmaIdentityKey(lemma));
}

export async function findLemmaByKey(ctx: ServerCtx, lemmaKey: string) {
	const canonical = await findCanonicalLemmaByKey(ctx, lemmaKey);
	if (!canonical) return null;
	const dictionary = await ctx.db
		.query("dictionaryLemmas")
		.withIndex("by_lemma_id", (q) => q.eq("lemmaId", canonical._id))
		.unique();
	return dictionary ? { canonical, dictionary } : null;
}

export async function findCanonicalReadingByKey(
	ctx: ServerCtx,
	readingKey: string,
) {
	return ctx.db
		.query("readings")
		.withIndex("by_reading_key", (q) => q.eq("readingKey", readingKey))
		.unique();
}

export async function findCanonicalReading(
	ctx: ServerCtx,
	readingInput: unknown,
) {
	return findCanonicalReadingByKey(ctx, readingIdentityKey(readingInput));
}

export async function findReadingRowByKey(ctx: ServerCtx, readingKey: string) {
	const canonical = await findCanonicalReadingByKey(ctx, readingKey);
	if (!canonical) return null;
	const [entry, lemma] = await Promise.all([
		ctx.db
			.query("readingEntries")
			.withIndex("by_reading_id", (q) => q.eq("readingId", canonical._id))
			.unique(),
		ctx.db.get(canonical.lemmaId),
	]);
	return entry && lemma ? { canonical, entry, lemma } : null;
}

export async function findReadingRow(ctx: ServerCtx, readingInput: unknown) {
	return findReadingRowByKey(ctx, readingIdentityKey(readingInput));
}

export async function readingEntryExistsByKey(
	ctx: ServerCtx,
	readingKey: string,
): Promise<boolean> {
	return (await findReadingRowByKey(ctx, readingKey)) !== null;
}

export async function readingEntryExists(
	ctx: ServerCtx,
	readingInput: unknown,
): Promise<boolean> {
	return readingEntryExistsByKey(ctx, readingIdentityKey(readingInput));
}

export async function findReadingEntryWithoutRelationsByKey(
	ctx: ServerCtx,
	readingKey: string,
) {
	const row = await findReadingRowByKey(ctx, readingKey);
	if (!row) return null;
	const { canonical, entry, lemma } = row;
	const record = requireRecord(entry.record, "Reading Entry record");
	return {
		...canonical,
		lemma,
		entry: {
			// A row never holds occurrences, which tf-demo's host graph keeps
			// (tf-demo ADR 0001); a version 1 row's empty list is dropped.
			...withoutKeys(record, ["knowledge", "attestations"]),
			...(record.knowledge === undefined
				? {}
				: { knowledge: record.knowledge }),
			reading: readingValue(canonical, lemma),
			attestationLinks: [],
		},
		entryId: entry._id,
	};
}

export async function findReading(ctx: ServerCtx, readingInput: unknown) {
	const canonical = await findCanonicalReading(ctx, readingInput);
	return canonical ? loadReading(ctx, canonical) : null;
}

export async function findReadingByKey(ctx: ServerCtx, readingKey: string) {
	const canonical = await findCanonicalReadingByKey(ctx, readingKey);
	return canonical ? loadReading(ctx, canonical) : null;
}

export async function assembleReadingEntry(
	ctx: ServerCtx,
	canonical: Doc<"readings">,
	entry: Doc<"readingEntries">,
	lemma: Doc<"lemmas">,
) {
	const record = requireRecord(entry.record, "Reading Entry record");
	const knowledge = await loadCanonicalReadingKnowledge(
		ctx,
		canonical._id,
		record.knowledge,
	);
	return {
		...canonical,
		lemma,
		entry: {
			// A row never holds occurrences, which tf-demo's host graph keeps
			// (tf-demo ADR 0001); a version 1 row's empty list is dropped.
			...withoutKeys(record, ["knowledge", "attestations"]),
			...(knowledge === undefined ? {} : { knowledge }),
			reading: readingValue(canonical, lemma),
			attestationLinks: [],
		},
		entryId: entry._id,
	};
}

async function loadReading(ctx: ServerCtx, canonical: Doc<"readings">) {
	const [entry, lemma] = await Promise.all([
		ctx.db
			.query("readingEntries")
			.withIndex("by_reading_id", (q) => q.eq("readingId", canonical._id))
			.unique(),
		ctx.db.get(canonical.lemmaId),
	]);
	if (!entry || !lemma) return null;
	return assembleReadingEntry(ctx, canonical, entry, lemma);
}

export function edgeTargetKind(
	edge: Pick<Doc<"semanticRelationEdges">, "targetKind" | "targetReadingId">,
): "reading" | "lemma" {
	return edge.targetKind === "reading" || edge.targetReadingId !== undefined
		? "reading"
		: "lemma";
}

async function loadCanonicalReadingKnowledge(
	ctx: ServerCtx,
	readingId: Id<"readings">,
	storedKnowledge: unknown,
): Promise<AnyRecord | undefined> {
	const edges = await ctx.db
		.query("semanticRelationEdges")
		.withIndex("by_source_reading_id_and_relation", (q) =>
			q.eq("sourceReadingId", readingId),
		)
		.take(MAX_RELATIONS_PER_READING + 1);
	if (edges.length > MAX_RELATIONS_PER_READING) {
		throw new Error(
			`A Reading supports at most ${MAX_RELATIONS_PER_READING} Semantic Relation edges.`,
		);
	}
	// The index orders edges by relation first; targets keep insertion order.
	edges.sort((a, b) => a._creationTime - b._creationTime);
	const targetKinds = new Set(edges.map(edgeTargetKind));
	if (targetKinds.size > 1)
		throw new Error(
			"One Reading Knowledge value cannot mix Lemma- and Reading-targeted Semantic Relations.",
		);
	const preserved = withoutSemanticRelationTargets(storedKnowledge);
	const previousRelations = isRecord(preserved)
		? preserved.semanticRelations
		: undefined;
	const targetKind =
		targetKinds.has("reading") ||
		(isRecord(previousRelations) &&
			previousRelations.targetKind === "reading")
			? "reading"
			: "lemma";
	const semanticRelations: AnyRecord = {};
	if (targetKind === "reading") semanticRelations.targetKind = "reading";
	const resolvedTargets = await Promise.all(
		edges.map(async (edge) => {
			if (targetKind === "reading") {
				if (!edge.targetReadingId) return null;
				const targetReading = await ctx.db.get(edge.targetReadingId);
				if (!targetReading) return null;
				const targetLemma = await ctx.db.get(targetReading.lemmaId);
				return targetLemma
					? {
							edge,
							targetValue: readingValue(
								targetReading,
								targetLemma,
							),
						}
					: null;
			}
			if (!edge.targetLemmaId) return null;
			const targetLemma = await ctx.db.get(edge.targetLemmaId);
			return targetLemma
				? { edge, targetValue: lemmaValue(targetLemma) }
				: null;
		}),
	);
	for (const resolved of resolvedTargets) {
		if (!resolved) continue;
		const { edge, targetValue } = resolved;
		const bucket = (semanticRelations[edge.relation] ?? []) as unknown[];
		bucket.push(targetValue);
		semanticRelations[edge.relation] = bucket;
	}
	const knowledge =
		preserved === undefined
			? {}
			: requireRecord(preserved, "Reading Knowledge");
	if (Object.keys(semanticRelations).length > 0) {
		knowledge.semanticRelations = semanticRelations;
	}
	return Object.keys(knowledge).length === 0 ? undefined : knowledge;
}

/**
 * Dictionary Lemmas a Unit Shadow with this folded canonical form could
 * resolve to, matched without letter case (system ADR 0002).
 */
async function dictionaryLemmasWithFoldedForm(
	ctx: ServerCtx,
	folded: string,
	language: SupportedTargetLanguage,
) {
	const lemmas = await ctx.db
		.query("lemmas")
		.withIndex("by_shadow_descriptor", (q) =>
			q.eq("language", language).eq("foldedCanonicalForm", folded),
		)
		.take(MAX_CLEANUP_CANDIDATE_LEMMAS + 1);
	if (lemmas.length > MAX_CLEANUP_CANDIDATE_LEMMAS)
		throw new Error(
			`Relation planning supports at most ${MAX_CLEANUP_CANDIDATE_LEMMAS} Lemmas per canonical form.`,
		);
	const memberships = await Promise.all(
		lemmas.map((lemma) =>
			ctx.db
				.query("dictionaryLemmas")
				.withIndex("by_lemma_id", (q) => q.eq("lemmaId", lemma._id))
				.unique(),
		),
	);
	return lemmas.filter((_lemma, index) => memberships[index]);
}

/**
 * Loads the closed relation inventory one plan checks, not the whole
 * dictionary: the Readings and Lemmas its relations start from, their direct
 * targets, every dictionary Lemma a target Shadow's canonical form could
 * resolve to, and each loaded Reading's Lemma and own relation targets. A plan
 * that names no target reads nothing.
 */
// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: complexity baseline (#994): decompose to remove
export async function loadRelationNeighbourhood(
	ctx: ServerCtx,
	seeds: {
		readonly language: SupportedTargetLanguage;
		readonly sourceReadingKeys?: readonly string[];
		readonly sourceLemmaKeys?: readonly string[];
		readonly targetReadingKeys?: readonly string[];
		readonly targetLemmaKeys?: readonly string[];
		readonly targetCanonicalForms: readonly string[];
	},
) {
	const { language } = seeds;
	const targetReadingKeys = seeds.targetReadingKeys ?? [];
	const targetLemmaKeys = seeds.targetLemmaKeys ?? [];
	const lemmas = new Map<Id<"lemmas">, Doc<"lemmas">>();
	const loadedLemmaKeys = new Set<string>();
	const readings = new Map<string, CompactReadingEntry>();
	if (
		targetReadingKeys.length +
			targetLemmaKeys.length +
			seeds.targetCanonicalForms.length ===
		0
	)
		return { lemmas: [], readings: [] };
	const addLemma = (lemma: Doc<"lemmas"> | null | undefined) => {
		if (!lemma || lemmas.has(lemma._id)) return;
		if (lemmas.size >= MAX_RELATION_NEIGHBOURHOOD_LEMMAS)
			throw new Error(
				`Relation planning supports at most ${MAX_RELATION_NEIGHBOURHOOD_LEMMAS} neighbourhood Lemmas.`,
			);
		lemmas.set(lemma._id, lemma);
		loadedLemmaKeys.add(lemma.lemmaKey);
	};
	const uniqueFoldedForms = [
		...new Set(
			uniqueBoundedKeys(
				seeds.targetCanonicalForms,
				"Relation neighbourhood Shadow loading",
			).map((canonicalForm) =>
				foldedCanonicalForm({ language, canonicalForm }),
			),
		),
	];
	const [keyed, byForm] = await Promise.all([
		Promise.all(
			[
				...new Set([
					...(seeds.sourceLemmaKeys ?? []),
					...targetLemmaKeys,
				]),
			].map((key) => findLemmaByKey(ctx, key)),
		),
		Promise.all(
			uniqueFoldedForms.map((folded) =>
				dictionaryLemmasWithFoldedForm(ctx, folded, language),
			),
		),
	]);
	for (const lemma of keyed) addLemma(lemma?.canonical);
	for (const lemma of byForm.flat()) addLemma(lemma);
	let frontier = [
		...new Set([...(seeds.sourceReadingKeys ?? []), ...targetReadingKeys]),
	];
	while (frontier.length > 0) {
		const loaded = await Promise.all(
			frontier.map((key) => findReadingByKey(ctx, key)),
		);
		const next = new Set<string>();
		const targetLemmaKeysToLoad = new Set<string>();
		for (const reading of loaded) {
			if (!reading || readings.has(reading.readingKey)) continue;
			if (readings.size >= MAX_RELATION_NEIGHBOURHOOD_READINGS)
				throw new Error(
					`Relation planning supports at most ${MAX_RELATION_NEIGHBOURHOOD_READINGS} neighbourhood Readings.`,
				);
			readings.set(reading.readingKey, reading.entry);
			addLemma(reading.lemma);
			const relations = optionalRecord(
				optionalRecord(reading.entry.knowledge)?.semanticRelations,
			);
			for (const [relation, targets] of Object.entries(relations ?? {}))
				if (relation !== "targetKind" && Array.isArray(targets))
					for (const target of targets)
						if (relations?.targetKind === "reading")
							next.add(readingIdentityKey(target));
						else {
							const lemmaKey = lemmaIdentityKey(target);
							if (!loadedLemmaKeys.has(lemmaKey))
								targetLemmaKeysToLoad.add(lemmaKey);
						}
		}
		if (targetLemmaKeysToLoad.size > 0) {
			const loadedLemmas = await Promise.all(
				[...targetLemmaKeysToLoad].map((key) =>
					findCanonicalLemmaByKey(ctx, key),
				),
			);
			for (const lemma of loadedLemmas) addLemma(lemma);
		}
		frontier = [...next].filter((key) => !readings.has(key));
	}
	return {
		lemmas: [...lemmas.values()].map((lemma) => ({
			lemma: lemmaValue(lemma),
		})),
		readings: [...readings.values()],
	};
}

export async function findCanonicalSurface(ctx: ServerCtx, surfaceKey: string) {
	return ctx.db
		.query("surfaces")
		.withIndex("by_surface_key", (q) => q.eq("surfaceKey", surfaceKey))
		.unique();
}

export async function ownedSurfaceExists(
	ctx: ServerCtx,
	surfaceKey: string,
): Promise<boolean> {
	const canonical = await findCanonicalSurface(ctx, surfaceKey);
	if (!canonical) return false;
	const [entry, lemma] = await Promise.all([
		ctx.db
			.query("ownedSurfaces")
			.withIndex("by_surface_id", (q) => q.eq("surfaceId", canonical._id))
			.unique(),
		ctx.db.get(canonical.lemmaId),
	]);
	return Boolean(entry && lemma);
}

export async function findSurface(ctx: ServerCtx, surfaceKey: string) {
	const canonical = await findCanonicalSurface(ctx, surfaceKey);
	if (!canonical) return null;
	const [entry, lemma] = await Promise.all([
		ctx.db
			.query("ownedSurfaces")
			.withIndex("by_surface_id", (q) => q.eq("surfaceId", canonical._id))
			.unique(),
		ctx.db.get(canonical.lemmaId),
	]);
	if (!entry || !lemma) return null;
	return {
		...canonical,
		entry: {
			...requireRecord(entry.record, "Owned Surface record"),
			id: canonical.surfaceKey,
			ownerLemma: lemmaValue(lemma),
			surface: surfaceValue(canonical, lemma),
			attestations: [],
		},
		entryId: entry._id,
	};
}

export async function findPendingByLocatorKey(
	ctx: ServerCtx,
	locatorKey: string,
) {
	return ctx.db
		.query("pendingSemanticRelations")
		.withIndex("by_locator_key", (q) => q.eq("locatorKey", locatorKey))
		.unique();
}

export async function findPending(ctx: ServerCtx, record: unknown) {
	return findPendingByLocatorKey(ctx, pendingLocatorKey(record));
}
