import { isRecord } from "common-utils";
import type * as Dumling from "dumling/types";
import { parseReadingKnowledge, projectSemanticRelations } from "dumrel";
import type * as Dumrel from "dumrel/types";
import { readingIdentityKey } from "../../../server/linguisticIdentity";
import {
	parseSupportedLemma,
	parseSupportedReading,
} from "../../../server/operationalParsing";
import type { SupportedTargetLanguage } from "../../../shared/supported-target-language";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { memoized } from "./noteHelpers";
import { projectReadingValue } from "./projections";

export const MAX_RELATIONS_PER_NOTE = 50;
const MAX_READINGS = 50;
const MAX_EDGES = 250;

type RelationEdge = Doc<"semanticRelationEdges">;
type SupportedReading = Dumling.Reading<SupportedTargetLanguage>;
type SupportedLemma = Dumling.Lemma<SupportedTargetLanguage>;
type KnowledgeMap = Map<string, Doc<"accumulatedKnowledge"> | null>;
type MaybeKnowledge =
	| Promise<Doc<"accumulatedKnowledge"> | null>
	| Doc<"accumulatedKnowledge">
	| null;

type RelationNeighborhood = {
	readings: Map<Id<"readings">, Doc<"readings">>;
	lemmas: Map<Id<"lemmas">, Doc<"lemmas">>;
	edges: Map<Id<"semanticRelationEdges">, RelationEdge>;
};

type ProjectedSemanticRelation = Extract<
	ReturnType<typeof projectSemanticRelations>,
	{ success: true }
>["value"][number];

type NeighborhoodLoader = ReturnType<typeof createRelationNeighborhoodLoader>;

type TargetedRelationProjection =
	| {
			relation: Dumrel.SemanticRelation;
			targetKind: "lemma";
			targetLemma: SupportedLemma;
			provenance: "direct" | "inferred";
	  }
	| {
			relation: Dumrel.SemanticRelation;
			targetKind: "reading";
			targetReading: SupportedReading;
			provenance: "direct" | "inferred";
	  };

type StoredLemmaFields = {
	readonly language: string;
	readonly family: string;
	readonly kind: string;
	readonly canonicalForm: string;
	readonly coreFeatures: unknown;
};

type StoredRelationEdge<ReadingId extends string, LemmaId extends string> = {
	readonly sourceReadingId: ReadingId;
	readonly relation: string;
	readonly targetKind?: "lemma" | "reading";
	readonly targetLemmaId?: LemmaId;
	readonly targetReadingId?: ReadingId;
};

export function parseStoredLemma(lemma: StoredLemmaFields): SupportedLemma {
	return parseSupportedLemma({
		unitKind: "Lemma",
		language: lemma.language,
		family: lemma.family,
		kind: lemma.kind,
		canonicalForm: lemma.canonicalForm,
		coreFeatures: lemma.coreFeatures,
	});
}

function createRelationNeighborhoodLoader(
	ctx: QueryCtx,
	source: Doc<"readings">,
	sourceLemma?: Doc<"lemmas">,
) {
	let truncated = false;
	const neighborhood: RelationNeighborhood = {
		readings: new Map([[source._id, source]]),
		lemmas: sourceLemma
			? new Map([[sourceLemma._id, sourceLemma]])
			: new Map(),
		edges: new Map(),
	};
	const lemmaReadingCounts = new Map<Id<"lemmas">, number>();

	function rememberEdge(edge: RelationEdge): boolean {
		if (neighborhood.edges.has(edge._id)) return true;
		if (neighborhood.edges.size >= MAX_EDGES) {
			truncated = true;
			return false;
		}
		neighborhood.edges.set(edge._id, edge);
		return true;
	}

	function admitReading(reading: Doc<"readings">): boolean {
		if (neighborhood.readings.has(reading._id)) return true;
		if (neighborhood.readings.size >= MAX_READINGS) {
			truncated = true;
			return false;
		}
		neighborhood.readings.set(reading._id, reading);
		return true;
	}

	const readingCache = new Map<
		Id<"readings">,
		Promise<Doc<"readings"> | null>
	>([[source._id, Promise.resolve(source)]]);
	const lemmaCache = new Map<Id<"lemmas">, Promise<Doc<"lemmas"> | null>>(
		sourceLemma ? [[sourceLemma._id, Promise.resolve(sourceLemma)]] : [],
	);

	function fetchReading(readingId: Id<"readings">) {
		let promise = readingCache.get(readingId);
		if (promise === undefined) {
			const known = neighborhood.readings.get(readingId);
			promise = known ? Promise.resolve(known) : ctx.db.get(readingId);
			readingCache.set(readingId, promise);
		}
		return promise;
	}

	function rememberLemma(lemmaId: Id<"lemmas">) {
		let promise = lemmaCache.get(lemmaId);
		if (promise === undefined) {
			promise = ctx.db.get(lemmaId).then((lemma) => {
				if (lemma) neighborhood.lemmas.set(lemmaId, lemma);
				return lemma;
			});
			lemmaCache.set(lemmaId, promise);
		}
		return promise;
	}

	const fetchReadingsByLemma = memoized(async (lemmaId: Id<"lemmas">) => {
		const rows = await ctx.db
			.query("readings")
			.withIndex("by_lemma_id", (q) => q.eq("lemmaId", lemmaId))
			.take(MAX_READINGS + 1);
		lemmaReadingCounts.set(lemmaId, rows.length);
		if (rows.length > MAX_READINGS) truncated = true;
		const capped = rows.slice(0, MAX_READINGS);
		for (const row of capped) {
			if (!readingCache.has(row._id)) {
				readingCache.set(row._id, Promise.resolve(row));
			}
		}
		return capped;
	});

	function capIncident(rows: RelationEdge[]) {
		if (rows.length <= MAX_RELATIONS_PER_NOTE) return rows;
		truncated = true;
		return rows.slice(0, MAX_RELATIONS_PER_NOTE);
	}

	const loadOutgoing = memoized((readingId: Id<"readings">) =>
		ctx.db
			.query("semanticRelationEdges")
			.withIndex("by_source_reading_id_and_relation", (q) =>
				q.eq("sourceReadingId", readingId),
			)
			.take(MAX_RELATIONS_PER_NOTE + 1)
			.then((edges) =>
				capIncident(
					edges.sort((a, b) => a._creationTime - b._creationTime),
				),
			),
	);
	const loadIncomingReading = memoized((readingId: Id<"readings">) =>
		ctx.db
			.query("semanticRelationEdges")
			.withIndex("by_target_reading_id", (q) =>
				q.eq("targetReadingId", readingId),
			)
			.take(MAX_RELATIONS_PER_NOTE + 1)
			.then(capIncident),
	);
	const loadIncomingLemma = memoized((lemmaId: Id<"lemmas">) =>
		ctx.db
			.query("semanticRelationEdges")
			.withIndex("by_target_lemma_id", (q) =>
				q.eq("targetLemmaId", lemmaId),
			)
			.take(MAX_RELATIONS_PER_NOTE + 1)
			.then(capIncident),
	);

	async function loadIncident(reading: Doc<"readings">) {
		const [outgoing, incomingReading, incomingLemma] = await Promise.all([
			loadOutgoing(reading._id),
			loadIncomingReading(reading._id),
			loadIncomingLemma(reading.lemmaId),
		]);
		return [...outgoing, ...incomingReading, ...incomingLemma];
	}

	return {
		neighborhood,
		lemmaReadingCounts,
		truncated: () => truncated,
		markTruncated: () => {
			truncated = true;
		},
		rememberEdge,
		admitReading,
		fetchReading,
		rememberLemma,
		fetchReadingsByLemma,
		loadIncident,
	};
}

async function resolveAdmittedEdgeTargets(
	loader: NeighborhoodLoader,
	edges: readonly RelationEdge[],
	includeSources: boolean,
): Promise<Id<"readings">[]> {
	const [sources, targetsPerEdge] = await Promise.all([
		includeSources
			? Promise.all(
					edges.map((e) => loader.fetchReading(e.sourceReadingId)),
				)
			: Promise.resolve([] as (Doc<"readings"> | null)[]),
		Promise.all(
			edges.map(async (edge): Promise<readonly Doc<"readings">[]> => {
				if (edge.targetKind === "reading" || edge.targetReadingId) {
					if (!edge.targetReadingId) return [];
					const target = await loader.fetchReading(
						edge.targetReadingId,
					);
					return target ? [target] : [];
				}
				if (!edge.targetLemmaId) return [];
				const [, readings] = await Promise.all([
					loader.rememberLemma(edge.targetLemmaId),
					loader.fetchReadingsByLemma(edge.targetLemmaId),
				]);
				return readings;
			}),
		),
	]);
	const discovered: Id<"readings">[] = [];
	for (const [index, edge] of edges.entries()) {
		const src = sources[index];
		if (includeSources && src) loader.admitReading(src);
		discovered.push(edge.sourceReadingId);
		for (const target of targetsPerEdge[index] ?? []) {
			if (loader.admitReading(target)) discovered.push(target._id);
		}
	}
	return discovered;
}

async function expandSynonymComponent(
	loader: NeighborhoodLoader,
	seedIds: readonly Id<"readings">[],
	alreadyVisited?: ReadonlySet<Id<"readings">>,
) {
	const component = new Set<Id<"readings">>();
	let frontier = [
		...new Set(seedIds.filter((id) => !alreadyVisited?.has(id))),
	];
	while (frontier.length > 0) {
		const fetched = await Promise.all(
			frontier.map((readingId) => {
				if (
					!loader.neighborhood.readings.has(readingId) &&
					loader.neighborhood.readings.size >= MAX_READINGS
				) {
					loader.markTruncated();
					return Promise.resolve(null);
				}
				return loader.fetchReading(readingId);
			}),
		);
		const newlyAdded: Doc<"readings">[] = [];
		for (const reading of fetched) {
			if (!reading || component.has(reading._id)) continue;
			if (!loader.admitReading(reading)) continue;
			component.add(reading._id);
			newlyAdded.push(reading);
		}
		if (newlyAdded.length === 0) break;
		const waveIncidents = await Promise.all(
			newlyAdded.map(async (reading) => {
				const [, incident] = await Promise.all([
					loader.rememberLemma(reading.lemmaId),
					loader.loadIncident(reading),
				]);
				return incident.filter((edge) => edge.relation === "synonym");
			}),
		);
		const admittedEdges: RelationEdge[] = [];
		for (const edges of waveIncidents) {
			for (const edge of edges) {
				if (loader.rememberEdge(edge)) admittedEdges.push(edge);
			}
		}
		const discovered = await resolveAdmittedEdgeTargets(
			loader,
			admittedEdges,
			false,
		);
		frontier = [
			...new Set(
				discovered.filter(
					(id) => !component.has(id) && !alreadyVisited?.has(id),
				),
			),
		];
	}
	return component;
}

async function walkRelationNeighborhood(
	loader: NeighborhoodLoader,
	source: Doc<"readings">,
) {
	const sourceComponent = await expandSynonymComponent(loader, [source._id]);
	const sourceReadings = [...sourceComponent]
		.map((id) => loader.neighborhood.readings.get(id))
		.filter((r): r is Doc<"readings"> => r !== undefined);
	const incidents = await Promise.all(
		sourceReadings.map((reading) => loader.loadIncident(reading)),
	);
	const admittedEdges: RelationEdge[] = [];
	for (const edges of incidents) {
		for (const edge of edges) {
			if (loader.rememberEdge(edge)) admittedEdges.push(edge);
		}
	}
	const targetSeeds = await resolveAdmittedEdgeTargets(
		loader,
		admittedEdges,
		true,
	);
	await expandSynonymComponent(loader, targetSeeds, sourceComponent);
	await Promise.all(
		[...loader.neighborhood.readings.values()].map((reading) =>
			loader.rememberLemma(reading.lemmaId),
		),
	);
}

function relationTarget<ReadingId extends string, LemmaId extends string>(
	edge: StoredRelationEdge<ReadingId, LemmaId>,
	units: ReadonlyMap<ReadingId, SupportedReading>,
	lemmas: ReadonlyMap<LemmaId, StoredLemmaFields>,
	parsedLemmas?: ReadonlyMap<LemmaId, SupportedLemma>,
): SupportedReading | SupportedLemma | undefined {
	if (edge.targetReadingId) return units.get(edge.targetReadingId);
	if (!edge.targetLemmaId) return undefined;
	const cached = parsedLemmas?.get(edge.targetLemmaId);
	if (cached) return cached;
	const lemma = lemmas.get(edge.targetLemmaId);
	return lemma ? parseStoredLemma(lemma) : undefined;
}

export function relationsOf<
	ReadingId extends string,
	LemmaId extends string,
>(input: {
	readonly readingId: ReadingId;
	readonly storedTargetKind: "lemma" | "reading" | "mixed" | undefined;
	readonly hasIncomingReadingEdge?: boolean;
	readonly edges: readonly StoredRelationEdge<ReadingId, LemmaId>[];
	readonly units: ReadonlyMap<ReadingId, SupportedReading>;
	readonly lemmas: ReadonlyMap<LemmaId, StoredLemmaFields>;
	readonly parsedLemmas?: ReadonlyMap<LemmaId, SupportedLemma>;
	readonly truncated: boolean;
}): Record<string, unknown> {
	const own = input.edges.filter(
		(edge) => edge.sourceReadingId === input.readingId,
	);
	const resolved: {
		readonly relation: string;
		readonly value: SupportedReading | SupportedLemma;
	}[] = [];
	for (const edge of own) {
		const value = relationTarget(
			edge,
			input.units,
			input.lemmas,
			input.parsedLemmas,
		);
		if (!value) {
			if (input.truncated) continue;
			throw new Error("Relation neighborhood has a missing target.");
		}
		resolved.push({ relation: edge.relation, value });
	}
	const hasReadingTarget = resolved.some(
		(r) => r.value.unitKind === "Reading",
	);
	const hasLemmaTarget = resolved.some((r) => r.value.unitKind === "Lemma");
	const mixedMode =
		input.storedTargetKind === "mixed" ||
		(hasReadingTarget && hasLemmaTarget) ||
		(input.hasIncomingReadingEdge === true && hasLemmaTarget);
	const readingMode =
		!mixedMode &&
		(input.storedTargetKind === "reading" ||
			hasReadingTarget ||
			input.hasIncomingReadingEdge === true);
	const relations: Record<string, unknown> = mixedMode
		? { targetKind: "mixed" }
		: readingMode
			? { targetKind: "reading" }
			: {};
	for (const { relation, value } of resolved) {
		const bucket = relations[relation];
		if (Array.isArray(bucket)) bucket.push(value);
		else relations[relation] = [value];
	}
	return relations;
}

function storedSemanticRelationTargetKind(
	knowledge: unknown,
): "lemma" | "reading" | "mixed" | undefined {
	if (!isRecord(knowledge) || !isRecord(knowledge.semanticRelations))
		return undefined;
	const { targetKind } = knowledge.semanticRelations;
	return targetKind === "reading" ||
		targetKind === "lemma" ||
		targetKind === "mixed"
		? targetKind
		: undefined;
}

async function loadRelationEntries(
	ctx: QueryCtx,
	neighborhood: RelationNeighborhood,
	units: ReadonlyMap<Id<"readings">, SupportedReading>,
	parsedLemmas: ReadonlyMap<Id<"lemmas">, SupportedLemma>,
	truncated: boolean,
	sourceId: Id<"readings">,
	sourceKnowledge?: MaybeKnowledge,
): Promise<{
	entries: Dumrel.ReadingWithKnowledge[];
	accumulatedKnowledge: KnowledgeMap;
}> {
	const edgesBySource = new Map<Id<"readings">, RelationEdge[]>();
	const incomingTargets = new Set<Id<"readings">>();
	for (const edge of neighborhood.edges.values()) {
		const list = edgesBySource.get(edge.sourceReadingId);
		if (list) list.push(edge);
		else edgesBySource.set(edge.sourceReadingId, [edge]);
		if (edge.targetReadingId) incomingTargets.add(edge.targetReadingId);
	}
	const accumulatedKnowledge: KnowledgeMap = new Map();
	const entries = await Promise.all(
		[...units].map(async ([readingId, reading]) => {
			const key =
				neighborhood.readings.get(readingId)?.readingKey ??
				readingIdentityKey(reading);
			const accumulated =
				readingId === sourceId && sourceKnowledge !== undefined
					? await sourceKnowledge
					: await ctx.db
							.query("accumulatedKnowledge")
							.withIndex("by_owner_reading_key", (q) =>
								q.eq("ownerReadingKey", key),
							)
							.unique();
			accumulatedKnowledge.set(key, accumulated);
			const relations = relationsOf({
				readingId,
				storedTargetKind: storedSemanticRelationTargetKind(
					accumulated?.knowledge,
				),
				hasIncomingReadingEdge: incomingTargets.has(readingId),
				edges: edgesBySource.get(readingId) ?? [],
				units,
				lemmas: neighborhood.lemmas,
				parsedLemmas,
				truncated,
			});
			const knowledge = parseReadingKnowledge({
				source: reading,
				knowledge: { semanticRelations: relations },
			});
			if (!knowledge.success) throw knowledge.error;
			return { reading, knowledge: knowledge.value };
		}),
	);
	return { entries, accumulatedKnowledge };
}

async function countLemmaReadings(
	ctx: QueryCtx,
	loader: NeighborhoodLoader,
	parsedLemmas: ReadonlyMap<Id<"lemmas">, SupportedLemma>,
) {
	const { neighborhood, lemmaReadingCounts } = loader;
	const loaded = new Map<Id<"lemmas">, number>();
	for (const reading of neighborhood.readings.values())
		loaded.set(reading.lemmaId, (loaded.get(reading.lemmaId) ?? 0) + 1);
	return Promise.all(
		[...neighborhood.lemmas.values()]
			.filter((lemma) => (loaded.get(lemma._id) ?? 0) < 2)
			.map(async (lemma) => {
				const parsedLemma =
					parsedLemmas.get(lemma._id) ?? parseStoredLemma(lemma);
				const known = lemmaReadingCounts.get(lemma._id);
				if (known !== undefined) {
					return {
						lemma: parsedLemma,
						readingCount: Math.min(known, 2),
					};
				}
				const rows = await ctx.db
					.query("readings")
					.withIndex("by_lemma_id", (q) => q.eq("lemmaId", lemma._id))
					.take(2);
				return { lemma: parsedLemma, readingCount: rows.length };
			}),
	);
}

function toTargetedProjection(
	item: ProjectedSemanticRelation,
	readingDocsByUnit: ReadonlyMap<unknown, Doc<"readings">>,
	lemmaDocsByValue: ReadonlyMap<unknown, Doc<"lemmas">>,
): TargetedRelationProjection {
	return item.target.unitKind === "Reading"
		? {
				relation: item.relation,
				targetKind: "reading",
				targetReading: readingDocsByUnit.has(item.target)
					? (item.target as SupportedReading)
					: parseSupportedReading(item.target),
				provenance: item.provenance,
			}
		: {
				relation: item.relation,
				targetKind: "lemma",
				targetLemma: lemmaDocsByValue.has(item.target)
					? (item.target as SupportedLemma)
					: parseSupportedLemma(item.target),
				provenance: item.provenance,
			};
}

export type RelationProjectionOptions = {
	readonly sourceReading?: SupportedReading;
	readonly sourceKnowledge?: MaybeKnowledge;
};

/**
 * Loads the Reading's relation neighbourhood up to its caps. Past a cap it
 * stops adding and marks the result truncated, so an oversized neighbourhood
 * still yields the relations it loaded, in index order.
 */
export async function loadTargetedRelationProjections(
	ctx: QueryCtx,
	source: Doc<"readings">,
	sourceLemma?: Doc<"lemmas">,
	options?: RelationProjectionOptions,
): Promise<{
	projections: TargetedRelationProjection[];
	truncated: boolean;
	readingsByKey: ReadonlyMap<string, Doc<"readings">>;
	lemmasByKey: ReadonlyMap<string, Doc<"lemmas">>;
	readingDocsByUnit: ReadonlyMap<unknown, Doc<"readings">>;
	lemmaDocsByValue: ReadonlyMap<unknown, Doc<"lemmas">>;
	accumulatedKnowledge: ReadonlyMap<
		string,
		Doc<"accumulatedKnowledge"> | null
	>;
}> {
	const loader = createRelationNeighborhoodLoader(ctx, source, sourceLemma);
	await walkRelationNeighborhood(loader, source);
	const { neighborhood } = loader;
	const truncated = loader.truncated();

	const parsedLemmas = new Map<Id<"lemmas">, SupportedLemma>();
	const lemmaDocsByValue = new Map<unknown, Doc<"lemmas">>();
	for (const lemma of neighborhood.lemmas.values()) {
		const parsed =
			options?.sourceReading && lemma._id === source.lemmaId
				? options.sourceReading.lemma
				: parseStoredLemma(lemma);
		parsedLemmas.set(lemma._id, parsed);
		lemmaDocsByValue.set(parsed, lemma);
	}

	const units = new Map<Id<"readings">, SupportedReading>();
	const readingDocsByUnit = new Map<unknown, Doc<"readings">>();
	for (const reading of neighborhood.readings.values()) {
		const lemma = neighborhood.lemmas.get(reading.lemmaId);
		if (!lemma)
			throw new Error("Relation neighborhood has a missing Lemma.");
		const unit =
			options?.sourceReading && reading._id === source._id
				? options.sourceReading
				: projectReadingValue(reading, lemma);
		units.set(reading._id, unit);
		readingDocsByUnit.set(unit, reading);
	}

	const [{ entries, accumulatedKnowledge }, readingCounts] =
		await Promise.all([
			loadRelationEntries(
				ctx,
				neighborhood,
				units,
				parsedLemmas,
				truncated,
				source._id,
				options?.sourceKnowledge,
			),
			countLemmaReadings(ctx, loader, parsedLemmas),
		]);
	const sourceReading = units.get(source._id);
	if (!sourceReading)
		throw new Error("Relation neighborhood is missing its source Reading.");
	const projected = projectSemanticRelations(entries, {
		source: sourceReading,
		readingCounts,
	});
	if (!projected.success) throw projected.error;
	return {
		projections: projected.value.map((item) =>
			toTargetedProjection(item, readingDocsByUnit, lemmaDocsByValue),
		),
		truncated,
		readingsByKey: new Map(
			[...neighborhood.readings.values()].map((r) => [r.readingKey, r]),
		),
		lemmasByKey: new Map(
			[...neighborhood.lemmas.values()].map((l) => [l.lemmaKey, l]),
		),
		readingDocsByUnit,
		lemmaDocsByValue,
		accumulatedKnowledge,
	};
}
