import { isRecord } from "common-utils";
import { type Infer, v } from "convex/values";
import type * as Dumling from "dumling/types";
import {
	attitudeValues,
	parseReadingKnowledge,
	projectSources,
	registerValues,
	varietyValues,
} from "dumrel";
import type * as Dumrel from "dumrel/types";
import {
	lemmaIdentityKey,
	readingIdentityKey,
} from "../../../server/linguisticIdentity";
import {
	isSupportedTargetLanguage,
	type SupportedTargetLanguage,
} from "../../../shared/supported-target-language";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { convexAuthoredCatalogPort } from "../../model/authoredCatalog";
import {
	MAX_STRUCTURAL_REFERENCES_PER_READING,
	shadowIsCompatible,
	structuralShadowLocatorKey,
	warnMalformedStoredRow,
} from "../../model/shadows";
import {
	literalUnion,
	semanticRelationValidator,
} from "../../model/validators";
import {
	createReadingOwnerLoader,
	type ReadingOwnerLoader,
} from "./noteHelpers";
import { projectReadingValue } from "./projections";
import { reflexiveSlotValidator } from "./readingReflexive";
import { enrichRelationProjections } from "./relationEnrichment";
import {
	loadTargetedRelationProjections,
	MAX_RELATIONS_PER_NOTE,
	parseStoredLemma,
	type RelationProjectionOptions,
} from "./relationNeighborhood";
import { unitReadingEmojiDescription } from "./unitReadingFamilies";

const MAX_PARTICIPIAL_ADJECTIVES_PER_NOTE = 50;

export const relationProjectionValidator = v.object({
	relation: semanticRelationValidator,
	targetCanonicalForm: v.string(),
	/** A Reading target's Reflexive Slot, for its Citation; null for a Lemma target. */
	targetReflexive: reflexiveSlotValidator,
	provenance: v.union(v.literal("direct"), v.literal("inferred")),
	target: v.union(
		v.object({
			kind: v.literal("Lemma"),
			lemmaId: v.id("lemmas"),
		}),
		v.object({
			kind: v.literal("Reading"),
			readingId: v.id("readings"),
		}),
	),
	targetReadingId: v.optional(v.id("readings")),
	targetEmojiDescription: v.optional(v.string()),
	targetGender: v.optional(v.string()),
	targetKind: v.optional(v.string()),
	targetGloss: v.optional(v.string()),
	targetRegister: v.optional(literalUnion(registerValues)),
	targetAttitude: v.optional(literalUnion(attitudeValues)),
	targetVariety: v.optional(v.array(literalUnion(varietyValues))),
	encounterCount: v.optional(v.number()),
	isEncountered: v.optional(v.boolean()),
	tier: v.optional(v.union(v.literal("tier1"), v.literal("tier2"))),
});

export const grammaticalAlternativeValidator = v.object({
	feature: v.union(
		v.literal("case"),
		v.literal("person"),
		v.literal("number"),
		v.literal("gender"),
	),
	readingKey: v.string(),
	canonicalForm: v.string(),
});
export type GrammaticalAlternative = {
	readonly feature: "case" | "person" | "number" | "gender";
	readonly readingKey: string;
	readonly canonicalForm: string;
};

export interface LoadRelationProjectionsOptions
	extends RelationProjectionOptions {
	readonly visitorId?: string;
	readonly preferredTranslationLanguages?: readonly Dumrel.TranslationLanguage[];
}

function appendPresentedRelation(
	knowledge: PresentedRelations,
	projection: Awaited<
		ReturnType<typeof loadTargetedRelationProjections>
	>["projections"][number],
): void {
	if (knowledge.targetKind === "mixed") {
		const target =
			projection.targetKind === "reading"
				? projection.targetReading
				: projection.targetLemma;
		const bucket = knowledge[projection.relation];
		if (bucket) bucket.push(target);
		else knowledge[projection.relation] = [target];
		return;
	}
	if (knowledge.targetKind === "reading") {
		if (projection.targetKind === "reading") {
			if (projection.relation === "endonym") return;
			const bucket = knowledge[projection.relation];
			if (bucket) bucket.push(projection.targetReading);
			else knowledge[projection.relation] = [projection.targetReading];
			return;
		}
		if (projection.relation === "endonym") {
			const bucket = knowledge.endonym;
			if (bucket) bucket.push(projection.targetLemma);
			else knowledge.endonym = [projection.targetLemma];
		}
		return;
	}
	if (projection.targetKind !== "lemma") return;
	const bucket = knowledge[projection.relation];
	if (bucket) bucket.push(projection.targetLemma);
	else knowledge[projection.relation] = [projection.targetLemma];
}

function buildPresentedRelations(
	projections: readonly Awaited<
		ReturnType<typeof loadTargetedRelationProjections>
	>["projections"][number][],
): PresentedRelations {
	const hasReading = projections.some((p) => p.targetKind === "reading");
	const hasLemma = projections.some((p) => p.targetKind === "lemma");
	const knowledge: PresentedRelations =
		hasReading && hasLemma
			? { targetKind: "mixed" }
			: hasReading
				? { targetKind: "reading" }
				: {};
	for (const projection of projections) {
		appendPresentedRelation(knowledge, projection);
	}
	return knowledge;
}

export async function loadRelationProjections(
	ctx: QueryCtx,
	readingOrId: Doc<"readings"> | Id<"readings">,
	sourceLemma?: Doc<"lemmas">,
	options?: LoadRelationProjectionsOptions,
) {
	const source =
		typeof readingOrId === "string"
			? await ctx.db.get(readingOrId)
			: readingOrId;
	if (!source)
		return {
			knowledge: {},
			resolved: [],
			truncated: false,
		};
	const loaded = await loadTargetedRelationProjections(
		ctx,
		source,
		sourceLemma,
		options,
	);
	const truncated =
		loaded.truncated || loaded.projections.length > MAX_RELATIONS_PER_NOTE;
	const projections = loaded.projections.slice(0, MAX_RELATIONS_PER_NOTE);
	const knowledge = buildPresentedRelations(projections);
	const resolved = await enrichRelationProjections(ctx, projections, loaded, {
		visitorId: options?.visitorId,
		preferredTranslationLanguages: options?.preferredTranslationLanguages,
	});
	return { knowledge, resolved, truncated };
}

/** Whether a Participial Adjective's Reading means a sense of its verb. */
export const participleMeaningValidator = v.union(
	v.literal("Verbal"),
	v.literal("Drifted"),
);

/**
 * The Source link on a Reading Note (ADR 0050): the base Lemma it names, or
 * that base's Unit Shadow while it is not stored. A participle's link also
 * carries its Participle Meaning (ADR 0036).
 */
export const sourceLinkValidator = v.object({
	relation: v.literal("source"),
	/** Drifted: the adjective's form comes from the verb, its meaning does not. */
	meaning: v.optional(participleMeaningValidator),
	targetCanonicalForm: v.string(),
	target: v.union(
		v.object({ kind: v.literal("Lemma"), lemmaId: v.id("lemmas") }),
		v.object({ kind: v.literal("Shadow"), shadowId: v.id("shadows") }),
	),
});

type LoadedStructuralShadowReference = {
	readonly locatorKey: string;
	readonly shadow: Doc<"shadows"> | null;
};

/**
 * Where a Source link leads: the stored Lemma a Lemma target names, matched
 * by its full identity, or the Unit Shadow the Reading's Knowledge refers to
 * while no such Lemma is stored. Null when neither is stored.
 */
async function sourceTarget(
	ctx: QueryCtx,
	ownerReadingKey: string,
	target: Dumrel.LinkTarget,
	loadedStructuralReferences?: readonly LoadedStructuralShadowReference[],
): Promise<Infer<typeof sourceLinkValidator>["target"] | null> {
	if ("unitKind" in target) {
		const lemma = await ctx.db
			.query("lemmas")
			.withIndex("by_lemma_key", (q) =>
				q.eq("lemmaKey", lemmaIdentityKey(target)),
			)
			.unique();
		if (lemma) return { kind: "Lemma", lemmaId: lemma._id };
	}
	const sourceLocator = structuralShadowLocatorKey(
		ownerReadingKey,
		"source",
		"target",
	);
	let shadow: Doc<"shadows"> | null = null;
	if (loadedStructuralReferences) {
		shadow =
			loadedStructuralReferences.find(
				({ locatorKey }) => locatorKey === sourceLocator,
			)?.shadow ?? null;
	} else {
		const references = await ctx.db
			.query("structuralShadowReferences")
			.withIndex("by_owner_reading_key", (q) =>
				q.eq("ownerReadingKey", ownerReadingKey),
			)
			.take(MAX_STRUCTURAL_REFERENCES_PER_READING + 1);
		const reference = references.find(
			({ locatorKey }) => locatorKey === sourceLocator,
		);
		shadow = reference ? await ctx.db.get(reference.shadowId) : null;
	}
	return shadow &&
		shadowIsCompatible(shadow, {
			language: target.language,
			canonicalForm: target.canonicalForm,
			family: target.family,
			kind: target.kind,
		})
		? { kind: "Shadow", shadowId: shadow._id }
		: null;
}

/**
 * The Source link this Reading stores, projected by Dumrel. A verb's side of
 * a participle lives on its Lemma Note ({@link loadParticipialAdjectives}).
 */
export async function loadSourceLinks(
	ctx: QueryCtx,
	source: Doc<"readings">,
	sourceLemma: Doc<"lemmas">,
	stored: Dumrel.Source | undefined,
	loadedStructuralReferences?: readonly LoadedStructuralShadowReference[],
	sourceReading?: Dumling.Reading<SupportedTargetLanguage>,
): Promise<Infer<typeof sourceLinkValidator>[]> {
	if (!stored) return [];
	const projected = projectSources([
		{
			reading: sourceReading ?? projectReadingValue(source, sourceLemma),
			knowledge: { source: stored },
		},
	]);
	if (!projected.success) throw projected.error;
	const sourceEdges = projected.value.filter(
		(edge): edge is Extract<typeof edge, { relation: "source" }> =>
			edge.relation === "source",
	);
	const targets = await Promise.all(
		sourceEdges.map((edge) =>
			sourceTarget(
				ctx,
				source.readingKey,
				edge.target,
				loadedStructuralReferences,
			),
		),
	);
	return sourceEdges.flatMap((edge, index) => {
		const target = targets[index];
		return target
			? [
					{
						relation: edge.relation,
						...(edge.meaning ? { meaning: edge.meaning } : {}),
						targetCanonicalForm: edge.target.canonicalForm,
						target,
					},
				]
			: [];
	});
}

/** One participial adjective on its source verb's Lemma Note. */
export const participialAdjectiveValidator = v.object({
	readingId: v.id("readings"),
	canonicalForm: v.string(),
	emojiDescription: v.string(),
	target: v.object({
		kind: v.literal("Reading"),
		readingId: v.id("readings"),
	}),
});

/**
 * The ADJ Readings that name this VERB Lemma as their Source with a Verbal
 * Participle Meaning, projected by Dumrel as inverse edges from the Lemma. The
 * link targets the Lemma, so it is listed once here and on none of the verb's
 * Readings. A Drifted adjective (`gelassen` 😌 under `lassen`) is not listed.
 */
export async function loadParticipialAdjectives(
	ctx: QueryCtx,
	verb: Doc<"lemmas">,
	ownerLoader?: ReadingOwnerLoader,
): Promise<Infer<typeof participialAdjectiveValidator>[]> {
	if (
		!isSupportedTargetLanguage(verb.language) ||
		verb.family !== "Lexeme" ||
		verb.kind !== "VERB"
	)
		return [];
	const rows = await ctx.db
		.query("accumulatedKnowledge")
		.withIndex("by_source_lemma_key", (q) =>
			q.eq("sourceLemmaKey", verb.lemmaKey),
		)
		.take(MAX_PARTICIPIAL_ADJECTIVES_PER_NOTE);
	if (rows.length === 0) return [];
	const loader = ownerLoader ?? createReadingOwnerLoader(ctx);
	for (const row of rows) loader.seedKnowledge(row.ownerReadingKey, row);
	const owners = await loader.loadMany(
		rows.map((row) => row.ownerReadingKey),
		{ includeKnowledge: false },
	);
	const entries: Dumrel.ReadingWithKnowledge[] = [];
	const readings = new Map<string, Doc<"readings">>();
	for (const row of rows) {
		const owner = owners.get(row.ownerReadingKey);
		const reading = owner?.reading ?? null;
		const lemma = owner?.lemma ?? null;
		if (!reading || !lemma || !isSupportedTargetLanguage(lemma.language))
			continue;
		const value = projectReadingValue(reading, lemma);
		const stored = isRecord(row.knowledge)
			? row.knowledge.source
			: undefined;
		const knowledge = parseReadingKnowledge({
			source: value,
			knowledge: stored === undefined ? {} : { source: stored },
		});
		if (!knowledge.success) {
			warnMalformedStoredRow(
				"accumulatedKnowledge",
				row._id,
				knowledge.error.message,
			);
			continue;
		}
		readings.set(reading.readingKey, reading);
		entries.push({ reading: value, knowledge: knowledge.value });
	}
	const projected = projectSources(entries);
	if (!projected.success) throw projected.error;
	return projected.value.flatMap((edge) => {
		if (
			edge.relation !== "participialAdjective" ||
			lemmaIdentityKey(edge.source) !== verb.lemmaKey
		)
			return [];
		const reading = readings.get(readingIdentityKey(edge.target));
		return reading
			? [
					{
						readingId: reading._id,
						canonicalForm: edge.target.lemma.canonicalForm,
						emojiDescription: unitReadingEmojiDescription(reading),
						target: {
							kind: "Reading" as const,
							readingId: reading._id,
						},
					},
				]
			: [];
	});
}

export async function loadGrammaticalAlternatives(
	ctx: QueryCtx,
	readingOrId: Doc<"readings"> | Id<"readings">,
	loadedLemma?: Doc<"lemmas">,
	parsedLemma?: Dumling.Lemma<SupportedTargetLanguage>,
): Promise<GrammaticalAlternative[]> {
	let lemmaDoc = loadedLemma ?? null;
	if (!lemmaDoc) {
		const source =
			typeof readingOrId === "string"
				? await ctx.db.get(readingOrId)
				: readingOrId;
		if (!source) return [];
		lemmaDoc = await ctx.db.get(source.lemmaId);
	}
	if (!lemmaDoc || !isSupportedTargetLanguage(lemmaDoc.language)) return [];
	const alternatives = await convexAuthoredCatalogPort(
		ctx,
	).reviewedAlternativeSummaries(parsedLemma ?? parseStoredLemma(lemmaDoc));
	return [...alternatives];
}

type LemmaPresentedRelations = {
	targetKind?: "lemma";
} & { [K in Dumrel.SemanticRelation]?: Dumling.Lemma[] };

type ReadingPresentedRelations = {
	targetKind: "reading";
	endonym?: Dumling.Lemma[];
} & {
	[K in Exclude<Dumrel.SemanticRelation, "endonym">]?: Dumling.Reading[];
};

type MixedPresentedRelations = {
	targetKind: "mixed";
} & {
	[K in Dumrel.SemanticRelation]?: (Dumling.Lemma | Dumling.Reading)[];
};

export type PresentedRelations =
	| LemmaPresentedRelations
	| ReadingPresentedRelations
	| MixedPresentedRelations;
