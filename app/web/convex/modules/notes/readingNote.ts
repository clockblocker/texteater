import type { Prettify } from "common-utils";
import { type Infer, v } from "convex/values";
import { normalizeForm } from "dumling";
import type * as Dumling from "dumling/types";
import type * as Dumrel from "dumrel/types";
import {
	breakdownConstituentsKey,
	breakdownConstituentsOf,
	isPhrasemeFamily,
} from "../../../server/breakdownSentence";
import type { SupportedTargetLanguage } from "../../../shared/supported-target-language";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { findBreakdownText } from "../../model/breakdownTexts";
import { structuralShadowAspectValidator } from "../../model/coreValidators";
import { findDefinitionText } from "../../model/definitionTexts";
import {
	parseStoredShadowDescriptor,
	shadowIsCompatible,
	structuralShadowLocatorKey,
	warnMalformedStoredRow,
} from "../../model/shadows";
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
import { readingKnowledgeValidator } from "./readingKnowledgeValidator";
import {
	encounterSummaryValidator,
	loadSourceContextPage,
	loadVisitorEncounterHistory,
	sourceContextPageValidator,
} from "./readingSourceContexts";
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
import type { UnitReadingFamily } from "./unitReadingFamilies";

export { loadSourceContextPage, sourceContextPageValidator };

const MAX_PENDING_RELATIONS = 100;
const MAX_STRUCTURAL_REFERENCES = 200;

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
	/**
	 * A phraseme Reading's Constituents as a clickable Sentence so clicking a
	 * part resolves it through the click path (ADR 0050, Dumgen ADR 0007).
	 */
	breakdownText: v.optional(sentenceViewValidator),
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
	/** How many times and across how many Scrolls this Visitor met this Reading. */
	encounterSummary: v.optional(encounterSummaryValidator),
});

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
		breakdownTextRow,
		visitorHistory,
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
			.take(MAX_PENDING_RELATIONS + 1),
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
		isPhrasemeFamily(lemma.family)
			? findBreakdownText(ctx, reading.readingKey)
			: Promise.resolve(null),
		loadVisitorEncounterHistory(ctx, reading._id, visitorId),
	]);
	if (pendingRelations.length > MAX_PENDING_RELATIONS) {
		throw new Error(
			`A Reading Note supports at most ${MAX_PENDING_RELATIONS} pending Semantic Relations.`,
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
		visitorHistory.realizedValency.length > 0
			? projectReadingKnowledge(readingValue, {
					...storedKnowledge,
					valency: visitorHistory.realizedValency,
				})
			: storedKnowledge;
	const [sourceLinks, breakdown, breakdownText, definitionText] =
		await Promise.all([
			loadSourceLinks(
				ctx,
				reading,
				lemma,
				knowledge.source,
				structuralReferencesResult.raw,
			),
			loadBreakdownView(ctx, readingValue, knowledge),
			projectBreakdownText(
				ctx,
				knowledge,
				breakdownTextRow,
				visitorId,
				readingValue.lemma.language,
			),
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
		...(breakdownText ? { breakdownText } : {}),
		pendingRelations: projectPendingRelations(pendingRelations),
		structuralReferences: structuralReferencesResult.projected,
		sourceContexts,
		...optionalEncounterSummary(visitorHistory.encounterSummary),
	};
}

/** Keeps `encounterSummary` optional in inferred types while always populating it. */
function optionalEncounterSummary(
	summary: Infer<typeof encounterSummaryValidator>,
): { encounterSummary?: Infer<typeof encounterSummaryValidator> } {
	return { encounterSummary: summary };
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

/**
 * A phraseme Reading's Breakdown Text as a clickable Sentence once its
 * `breakdownTexts` row matches the stored Constituents; undefined otherwise.
 */
async function projectBreakdownText(
	ctx: QueryCtx,
	knowledge: Dumrel.ReadingKnowledge,
	row: Awaited<ReturnType<typeof findBreakdownText>>,
	visitorId: string,
	ownerLanguage: SupportedTargetLanguage,
) {
	if (!row || row.pendingConstituentsKey !== undefined) return undefined;
	const constituents = breakdownConstituentsOf(knowledge);
	if (!constituents) return undefined;
	if (row.constituentsKey !== breakdownConstituentsKey(constituents)) {
		return undefined;
	}
	const sentence = await ctx.db.get(row.sentenceId);
	if (!sentence) return undefined;
	return projectSentenceView(ctx, sentence, visitorId, ownerLanguage);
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

function projectReadingIdentity(
	reading: Doc<"readings">,
	lemma: Doc<"lemmas">,
): ReadingNoteIdentity<SupportedUnitReading> {
	if (!isUnitReadingFamily(lemma.family)) {
		throw new Error(`Unsupported Unit Reading family: ${lemma.family}.`);
	}
	const value = projectReadingValue(reading, lemma) as SupportedUnitReading;
	return {
		ownerKind: "Reading",
		ownerKey: reading.readingKey,
		readingId: reading._id,
		...value,
		lemma: {
			ownerKind: "Lemma",
			ownerKey: lemma.lemmaKey,
			lemmaId: lemma._id,
			...value.lemma,
		},
	} as unknown as ReadingNoteIdentity<SupportedUnitReading>;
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
		.take(MAX_STRUCTURAL_REFERENCES + 1);
	if (rows.length > MAX_STRUCTURAL_REFERENCES) {
		throw new Error(
			`A Reading Note supports at most ${MAX_STRUCTURAL_REFERENCES} structural Shadow references.`,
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
