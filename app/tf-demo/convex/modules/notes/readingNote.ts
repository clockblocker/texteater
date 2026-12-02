import { canonicalJson, type Prettify } from "common-utils";
import { type Infer, v } from "convex/values";
import { normalizeForm } from "dumling";
import type * as Dumling from "dumling/types";
import type * as Dumrel from "dumrel/types";
import type { SupportedTargetLanguage } from "../../../shared/supported-target-language";
import type { Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { findDefinitionText } from "../../model/definitionTexts";
import { loadCompleteOccurrenceMembers } from "../../model/occurrenceAttestations";
import {
	parseStoredShadowDescriptor,
	shadowIsCompatible,
	structuralShadowLocatorKey,
	warnMalformedStoredRow,
} from "../../model/shadows";
import { structuralShadowAspectValidator } from "../../model/validators";
import { loadPersonalAnnotation } from "../../personalAnnotations";
import {
	projectSentenceView,
	sentenceViewValidator,
} from "../scroll/sentenceView";
import { breakdownViewValidator, loadBreakdownView } from "./breakdown";
import {
	pendingRelationProjectionValidator,
	projectPendingRelations,
} from "./pendingRelations";
import {
	isUnitReadingFamily,
	projectReadingKnowledge,
	projectReadingValue,
} from "./projections";
import {
	governedCaseValidator,
	readingKnowledgeValidator,
} from "./readingKnowledgeValidator";
import type { PresentedRelations } from "./relations";
import {
	grammaticalAlternativeValidator,
	loadGrammaticalAlternatives,
	loadRelationProjections,
	loadSourceLinks,
	relationProjectionValidator,
	sourceLinkValidator,
} from "./relations";
import { unitShadowProjectionValidator } from "./shadowNote";
import {
	projectOccurrenceSource,
	type SourceOrigin,
	type SourceTarget,
	sourceOriginValidator,
	sourceSegmentValidator,
	sourceTargetValidator,
} from "./sourceContext";
import type { UnitReadingFamily } from "./unitReadingFamilies";

const MAX_PENDING_RELATIONS_PER_READING_NOTE = 100;
const MAX_STRUCTURAL_REFERENCES_PER_READING_NOTE = 200;
const MAX_VISITOR_ENCOUNTERS_FOR_VALENCY = 100;
const SOURCE_CONTEXT_PAGE_SIZE = 6;

const readingNoteLemmaValidator = v.object({
	unitKind: v.literal("Lemma"),
	ownerKind: v.literal("Lemma"),
	ownerKey: v.string(),
	lemmaId: v.id("lemmas"),
	language: v.string(),
	family: v.string(),
	kind: v.string(),
	canonicalForm: v.string(),
	coreFeatures: v.any(),
});

const readingNoteReadingValidator = v.object({
	unitKind: v.literal("Reading"),
	ownerKind: v.literal("Reading"),
	ownerKey: v.string(),
	readingId: v.id("readings"),
	lemma: readingNoteLemmaValidator,
	emojiDescription: v.string(),
});

const structuralShadowProjectionValidator = v.object({
	aspect: structuralShadowAspectValidator,
	path: v.string(),
	descriptor: unitShadowProjectionValidator,
	target: v.object({
		kind: v.literal("Shadow"),
		shadowId: v.id("shadows"),
	}),
});

/** One page of a Reading's Source Contexts, loaded apart from the Note body. */
export const sourceContextPageValidator = v.object({
	page: v.array(
		v.object({
			attestationId: v.id("attestations"),
			scrollId: v.id("scrolls"),
			sentencePosition: v.number(),
			sentenceSnippet: v.string(),
			segments: v.array(sourceSegmentValidator),
			memberSegmentIndices: v.array(v.number()),
			memberTexts: v.array(v.string()),
			origin: sourceOriginValidator,
			target: sourceTargetValidator,
			/** The case an ADP occurrence's complement took (ADR 0053). */
			realizedCase: v.optional(governedCaseValidator),
		}),
	),
	continueCursor: v.string(),
	isDone: v.boolean(),
});

export const readingNoteValidator = v.object({
	kind: v.literal("Reading"),
	target: v.object({
		kind: v.literal("Reading"),
		readingId: v.id("readings"),
	}),
	reading: readingNoteReadingValidator,
	knowledgeState: v.object({
		status: v.union(
			v.literal("Absent"),
			v.literal("Partial"),
			v.literal("Full"),
		),
		activity: v.union(
			v.literal("Idle"),
			v.literal("Loading"),
			v.literal("Failed"),
		),
		failureMessage: v.optional(v.string()),
	}),
	knowledge: readingKnowledgeValidator,
	personalAnnotation: v.string(),
	knowledgeUpdatedAt: v.union(v.null(), v.number()),
	relations: v.array(relationProjectionValidator),
	/** The relation neighbourhood passed a cap; more relations exist. */
	relationsTruncated: v.boolean(),
	grammaticalAlternatives: v.array(grammaticalAlternativeValidator),
	/** Source links: stored on the Reading; a participle's is projected on its verb. */
	sourceLinks: v.optional(v.array(sourceLinkValidator)),
	/** Constituents and morphemes resolved to the Notes they open (ADR 0050). */
	breakdown: v.optional(breakdownViewValidator),
	pendingRelations: v.array(pendingRelationProjectionValidator),
	structuralReferences: v.array(structuralShadowProjectionValidator),
	definitionText: v.union(
		v.object({ state: v.literal("Absent") }),
		v.object({ state: v.literal("Pending") }),
		v.object({ state: v.literal("Plain") }),
		v.object({
			state: v.literal("Failed"),
			failureMessage: v.optional(v.string()),
		}),
		v.object({
			state: v.literal("Ready"),
			sentence: sentenceViewValidator,
		}),
	),
	sourceContexts: sourceContextPageValidator,
});

export type SourceContextProjection = {
	readonly attestationId: Id<"attestations">;
	readonly scrollId: Id<"scrolls">;
	readonly sentencePosition: number;
	readonly sentenceSnippet: string;
	/** Every Segment of the source Sentence, in order, so members render by index. */
	readonly segments: Infer<typeof sourceSegmentValidator>[];
	readonly memberSegmentIndices: number[];
	/** Attested text of each member Segment, in sentence order. */
	readonly memberTexts: string[];
	readonly origin: SourceOrigin;
	readonly target: SourceTarget;
	/** The case an ADP occurrence's complement took (ADR 0053). */
	readonly realizedCase?: Infer<typeof governedCaseValidator>;
};

async function loadUnitReading(ctx: QueryCtx, readingIdValue: string) {
	const readingId = ctx.db.normalizeId("readings", readingIdValue);
	if (!readingId) return null;
	const reading = await ctx.db.get(readingId);
	if (!reading) return null;
	const lemma = await ctx.db.get(reading.lemmaId);
	if (!lemma || !isUnitReadingFamily(lemma.family)) return null;
	return { reading, lemma };
}

/** The Reading Note body with the first page of its Source Contexts. */
export async function loadUnitReadingNote(
	ctx: QueryCtx,
	readingIdValue: string,
	visitorId: string,
) {
	const unit = await loadUnitReading(ctx, readingIdValue);
	if (!unit) return null;
	const { reading, lemma } = unit;

	const [
		readingKnowledge,
		relationProjections,
		grammaticalAlternatives,
		pendingRelations,
		structuralReferencesResult,
		sourceContexts,
		attempts,
		personalAnnotation,
		definitionTextRow,
		visitorValency,
	] = await Promise.all([
		ctx.db
			.query("accumulatedKnowledge")
			.withIndex("by_owner_reading_key", (q) =>
				q.eq("ownerReadingKey", reading.readingKey),
			)
			.unique(),
		loadRelationProjections(ctx, reading, lemma),
		loadGrammaticalAlternatives(ctx, reading, lemma),
		ctx.db
			.query("pendingSemanticRelations")
			.withIndex("by_source_reading_key", (q) =>
				q.eq("sourceReadingKey", reading.readingKey),
			)
			.take(MAX_PENDING_RELATIONS_PER_READING_NOTE + 1),
		loadStructuralReferencesForReading(ctx, reading.readingKey),
		loadSourceContextPage(ctx, reading._id, reading.readingKey, visitorId),
		ctx.db
			.query("knowledgeGenerationAttempts")
			.withIndex("by_owner_reading_key_and_updated_at", (q) =>
				q.eq("ownerReadingKey", reading.readingKey),
			)
			.order("desc")
			.take(20),
		loadPersonalAnnotation(ctx, visitorId, reading._id),
		findDefinitionText(ctx, reading.readingKey),
		loadVisitorRealizedValency(ctx, reading._id, visitorId),
	]);
	if (pendingRelations.length > MAX_PENDING_RELATIONS_PER_READING_NOTE) {
		throw new Error(
			`A Reading Note supports at most ${MAX_PENDING_RELATIONS_PER_READING_NOTE} pending Semantic Relations.`,
		);
	}

	const readingValue = projectReadingValue(reading, lemma);
	const storedKnowledge = projectReadingKnowledge(
		readingValue,
		readingKnowledge?.knowledge,
	);
	// Project only the Valency Patterns this Visitor has encountered when
	// recorded on their Attestations, falling back to the Reading's stored
	// patterns otherwise (ADR 0034).
	const knowledge =
		visitorValency.length > 0
			? projectReadingKnowledge(readingValue, {
					...storedKnowledge,
					valency: visitorValency,
				})
			: storedKnowledge;
	const [sourceLinks, breakdown, definitionText] = await Promise.all([
		loadSourceLinks(
			ctx,
			reading,
			lemma,
			knowledge.source,
			structuralReferencesResult.raw,
		),
		loadBreakdownView(ctx, readingValue, knowledge),
		projectDefinitionText(
			ctx,
			knowledge.definition,
			definitionTextRow,
			visitorId,
			readingValue.lemma.language,
		),
	]);
	const activeAttempt = attempts.find(
		({ state }) =>
			state === "Waiting" || state === "Scheduled" || state === "Running",
	);
	const failedAttempt = attempts.find(({ state }) => state === "Failed");
	const status: "Absent" | "Partial" | "Full" =
		readingKnowledge?.status ?? "Absent";
	const activity: "Idle" | "Loading" | "Failed" =
		status === "Full"
			? "Idle"
			: activeAttempt
				? "Loading"
				: failedAttempt
					? "Failed"
					: "Idle";

	return {
		kind: "Reading" as const,
		target: {
			kind: "Reading" as const,
			readingId: reading._id,
		},
		reading: projectReadingIdentity(reading, lemma),
		knowledgeState: {
			status,
			activity,
			...(activity === "Failed" && failedAttempt?.failureMessage
				? { failureMessage: failedAttempt.failureMessage }
				: {}),
		},
		knowledge: withResolvedSemanticRelations(
			knowledge,
			relationProjections.knowledge,
		),
		personalAnnotation,
		definitionText,
		knowledgeUpdatedAt: readingKnowledge?.updatedAt ?? null,
		relations: relationProjections.resolved,
		relationsTruncated: relationProjections.truncated,
		grammaticalAlternatives,
		sourceLinks,
		...(breakdown ? { breakdown } : {}),
		pendingRelations: projectPendingRelations(pendingRelations),
		structuralReferences: structuralReferencesResult.projected,
		sourceContexts,
	};
}

/**
 * Distinct concrete Valency Patterns realized across this Visitor's own
 * Encounters of the Reading, in encounter arrival order (ADR 0034).
 */
async function loadVisitorRealizedValency(
	ctx: QueryCtx,
	readingId: Id<"readings">,
	visitorId: string,
): Promise<unknown[]> {
	const encounters = await ctx.db
		.query("visitorEncounters")
		.withIndex("by_visitor_id_and_reading_id", (q) =>
			q.eq("visitorId", visitorId).eq("readingId", readingId),
		)
		.order("asc")
		.take(MAX_VISITOR_ENCOUNTERS_FOR_VALENCY);
	const attestationIds = [
		...new Set(
			encounters.flatMap(({ attestationId }) =>
				attestationId ? [attestationId] : [],
			),
		),
	];
	if (attestationIds.length === 0) return [];
	const attestations = await Promise.all(
		attestationIds.map((attestationId) => ctx.db.get(attestationId)),
	);
	const patterns: unknown[] = [];
	const seen = new Set<string>();
	for (const attestation of attestations) {
		const pattern = attestation?.realizedValencyPattern;
		if (!Array.isArray(pattern) || pattern.length === 0) continue;
		const key = canonicalJson(pattern);
		if (seen.has(key)) continue;
		seen.add(key);
		patterns.push(pattern);
	}
	return patterns;
}

/**
 * The Definition block's data: the definition as a clickable Sentence once
 * its Definition Text exists, a pending state while it is generated or
 * segmented, and the bare string when segmentation failed or never ran.
 */
async function projectDefinitionText(
	ctx: QueryCtx,
	definition: string | undefined,
	row: Awaited<ReturnType<typeof findDefinitionText>>,
	visitorId: string,
	ownerLanguage: SupportedTargetLanguage,
) {
	if (definition === undefined) return { state: "Absent" as const };
	if (!row) return { state: "Plain" as const };
	if (row.state === "Failed") {
		return {
			state: "Failed" as const,
			...(row.failureMessage
				? { failureMessage: row.failureMessage }
				: {}),
		};
	}
	if (
		row.state !== "Ready" ||
		row.materializedDefinition !== normalizeForm(definition) ||
		!row.sentenceId
	) {
		return { state: "Pending" as const };
	}
	const sentence = await ctx.db.get(row.sentenceId);
	if (!sentence) return { state: "Pending" as const };
	return {
		state: "Ready" as const,
		sentence: await projectSentenceView(
			ctx,
			sentence,
			visitorId,
			ownerLanguage,
		),
	};
}

/** A later page of a Reading's Source Contexts; the body is not recomputed. */
export async function loadReadingSourceContexts(
	ctx: QueryCtx,
	readingIdValue: string,
	visitorId: string,
	cursor: string,
) {
	const unit = await loadUnitReading(ctx, readingIdValue);
	if (!unit) return null;
	return loadSourceContextPage(
		ctx,
		unit.reading._id,
		unit.reading.readingKey,
		visitorId,
		cursor,
	);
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

type SupportedUnitReading = Extract<
	Dumling.Reading<SupportedTargetLanguage>,
	{ lemma: { family: UnitReadingFamily } }
>;

type ReadingNoteIdentity<Value extends SupportedUnitReading> =
	Value extends unknown
		? Prettify<{
				lemma: Prettify<{
					unitKind: "Lemma";
					language: Value["lemma"]["language"];
					family: Value["lemma"]["family"];
					kind: Value["lemma"]["kind"];
					canonicalForm: Value["lemma"]["canonicalForm"];
					coreFeatures: Value["lemma"]["coreFeatures"];
					ownerKind: "Lemma";
					ownerKey: string;
					lemmaId: Id<"lemmas">;
				}>;
				unitKind: "Reading";
				emojiDescription: Value["emojiDescription"];
				ownerKind: "Reading";
				ownerKey: string;
				readingId: Id<"readings">;
			}>
		: never;

function withReadingNoteIdentity<Value extends SupportedUnitReading>(
	value: Value,
	identity: {
		readonly readingId: Id<"readings">;
		readonly readingKey: string;
		readonly lemmaKey: string;
		readonly lemmaId: Id<"lemmas">;
	},
): ReadingNoteIdentity<Value> {
	return {
		ownerKind: "Reading",
		ownerKey: identity.readingKey,
		readingId: identity.readingId,
		...value,
		lemma: {
			ownerKind: "Lemma",
			ownerKey: identity.lemmaKey,
			lemmaId: identity.lemmaId,
			...value.lemma,
		},
	} as unknown as ReadingNoteIdentity<Value>;
}

function projectReadingIdentity(
	reading: {
		readonly _id: Id<"readings">;
		readonly readingKey: string;
		readonly emojiDescription?: string;
	},
	lemma: {
		readonly _id: Id<"lemmas">;
		readonly lemmaKey: string;
		readonly language: string;
		readonly family: string;
		readonly kind: string;
		readonly canonicalForm: string;
		readonly coreFeatures: unknown;
	},
): ReadingNoteIdentity<SupportedUnitReading> {
	if (!isUnitReadingFamily(lemma.family)) {
		throw new Error(`Unsupported Unit Reading family: ${lemma.family}.`);
	}
	const readingValue = projectReadingValue(reading, lemma);
	return withReadingNoteIdentity(readingValue as SupportedUnitReading, {
		readingId: reading._id,
		readingKey: reading.readingKey,
		lemmaKey: lemma.lemmaKey,
		lemmaId: lemma._id,
	});
}

function withResolvedSemanticRelations(
	knowledge: Dumrel.ReadingKnowledge,
	semanticRelations: PresentedRelations,
): Omit<Dumrel.ReadingKnowledge, "semanticRelations"> & {
	semanticRelations?: PresentedRelations;
} {
	return Object.keys(semanticRelations).length === 0
		? knowledge
		: { ...knowledge, semanticRelations };
}

async function loadStructuralReferencesForReading(
	ctx: QueryCtx,
	ownerReadingKey: string,
) {
	const rows = await ctx.db
		.query("structuralShadowReferences")
		.withIndex("by_owner_reading_key", (q) =>
			q.eq("ownerReadingKey", ownerReadingKey),
		)
		.take(MAX_STRUCTURAL_REFERENCES_PER_READING_NOTE + 1);
	if (rows.length > MAX_STRUCTURAL_REFERENCES_PER_READING_NOTE) {
		throw new Error(
			`A Reading Note supports at most ${MAX_STRUCTURAL_REFERENCES_PER_READING_NOTE} structural Shadow references.`,
		);
	}
	const shadows = await Promise.all(
		rows.map((reference) => ctx.db.get(reference.shadowId)),
	);
	const raw = rows.map((reference, index) => ({
		locatorKey: reference.locatorKey,
		shadow: shadows[index] ?? null,
	}));
	const projected = rows.flatMap((reference, index) => {
		const shadow = shadows[index];
		if (
			!shadow ||
			reference.locatorKey !==
				structuralShadowLocatorKey(
					ownerReadingKey,
					reference.aspect,
					reference.path,
				)
		) {
			return [];
		}
		const parsed = parseStoredShadowDescriptor(shadow);
		if (!parsed.ok) {
			warnMalformedStoredRow("shadows", shadow._id, parsed.error);
			return [];
		}
		const descriptor = parsed.value;
		if (!shadowIsCompatible(shadow, descriptor)) return [];
		return [
			{
				aspect: reference.aspect,
				path: reference.path,
				descriptor,
				target: {
					kind: "Shadow" as const,
					shadowId: shadow._id,
				},
			},
		];
	});
	return { projected, raw };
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
): Infer<typeof governedCaseValidator> | undefined {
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
