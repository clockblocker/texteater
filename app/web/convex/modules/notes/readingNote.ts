import { isRecord, type Prettify } from "common-utils";
import { type Infer, v } from "convex/values";
import { normalizeForm } from "dumling";
import type * as Dumling from "dumling/types";
import type * as Dumrel from "dumrel/types";
import {
	breakdownConstituentsKey,
	breakdownConstituentsOf,
	isPhrasemeFamily,
} from "../../../server/breakdownSentence";
import type { ExpletiveSlot } from "../../../shared/expletive-slot";
import type { SupportedTargetLanguage } from "../../../shared/supported-target-language";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { findBreakdownText } from "../../model/breakdownTexts";
import {
	explanationLanguageValidator,
	structuralShadowAspectValidator,
} from "../../model/coreValidators";
import { findDefinitionText } from "../../model/definitionTexts";
import {
	parseStoredShadowDescriptor,
	shadowIsCompatible,
	structuralShadowLocatorKey,
	warnMalformedStoredRow,
} from "../../model/shadows";
import { loadPersonalAnnotation } from "../../personalAnnotations";
import {
	projectSentenceViewBatch,
	type SentenceViewRequest,
	sentenceViewValidator,
} from "../scroll/sentenceView";
import { breakdownViewValidator, loadBreakdownView } from "./breakdown";
import {
	loadReadingConceptChips,
	projectedConceptChipValidator,
} from "./conceptChips";
import {
	projectedGuideCueValidator,
	projectedUsageTipValidator,
} from "./guideProjection";
import { memoized } from "./noteHelpers";
import {
	pendingRelationProjectionValidator,
	projectPendingRelations,
} from "./pendingRelations";
import {
	isUnitReadingFamily,
	projectReadingKnowledge,
	projectReadingValue,
} from "./projections";
import { expletiveSlotValidator, loadExpletiveSlot } from "./readingExpletive";
import { readingKnowledgeValidator } from "./readingKnowledgeValidator";
import {
	formatGuideProjectionFields,
	loadReadingGuidesAndTip,
	loadReflexiveDrillDown,
} from "./readingNoteGuides";
import {
	encounterSummaryValidator,
	finalizeSourceContextPage,
	loadSourceContextPage,
	loadVisitorEncounterHistory,
	prepareSourceContextPage,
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
	/** The Reading's Expletive Slot, for its Citation (`es geben`, `(es) fehlen`, `es regnen`). */
	expletive: v.optional(expletiveSlotValidator),
	/** Stored Reading for the language's reflexive grammar unit (`🪞 sich`), when materialized. */
	reflexiveDrillDown: v.optional(
		v.object({
			canonicalForm: v.string(),
			emojiDescription: v.string(),
			target: v.object({
				kind: v.literal("Reading"),
				readingId: v.id("readings"),
			}),
		}),
	),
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
	/** Visitor's resolved Explanation Language for Guide and Usage Tip copy (ADR 0058). */
	explanationLanguage: v.optional(explanationLanguageValidator),
	/** Layer-2a closed-class Usage Tip on reviewed AuthoredMembers (ADR 0058). */
	usageTip: v.optional(projectedUsageTipValidator),
	/** Layer-2b matched Authored Guides for this Reading & active Deck context (ADR 0058). */
	guides: v.optional(v.array(projectedGuideCueValidator)),
	/** Passive Grammar Reference Graph concept chips for Reading metadata, Valency, and ADP cases (ADR 0060). */
	concepts: v.optional(v.array(projectedConceptChipValidator)),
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
	activeContext?: {
		readonly activeSurfaceId?: Id<"surfaces">;
		readonly activeAttestationId?: Id<"attestations">;
	},
) {
	const unit = await loadUnitReading(ctx, readingIdValue);
	if (!unit) return null;
	const { reading, lemma } = unit;
	const readingValue = projectReadingValue(reading, lemma);
	const getAttestation = memoized((id: Id<"attestations">) => ctx.db.get(id));
	const readingKnowledgePromise = ctx.db
		.query("accumulatedKnowledge")
		.withIndex("by_owner_reading_key", (q) =>
			q.eq("ownerReadingKey", reading.readingKey),
		)
		.unique();

	const [
		readingKnowledge,
		relationProjections,
		grammaticalAlternatives,
		pendingRelations,
		structuralReferencesResult,
		preparedSourceContexts,
		personalAnnotation,
		definitionLoad,
		breakdownLoad,
		visitorHistory,
	] = await Promise.all([
		readingKnowledgePromise,
		loadRelationProjections(ctx, reading, lemma, {
			sourceReading: readingValue,
			sourceKnowledge: readingKnowledgePromise,
		}),
		loadGrammaticalAlternatives(ctx, reading, lemma, readingValue.lemma),
		ctx.db
			.query("pendingSemanticRelations")
			.withIndex("by_source_reading_key", (q) =>
				q.eq("sourceReadingKey", reading.readingKey),
			)
			.take(MAX_PENDING_RELATIONS + 1),
		loadStructuralReferencesForReading(ctx, reading.readingKey),
		prepareSourceContextPage(
			ctx,
			reading._id,
			reading.readingKey,
			visitorId,
			{
				getAttestation,
			},
		),
		loadPersonalAnnotation(ctx, visitorId, reading._id),
		findDefinitionText(ctx, reading.readingKey).then(async (row) => ({
			row,
			sentence:
				row?.state === "Ready" && row.sentenceId
					? await ctx.db.get(row.sentenceId)
					: null,
		})),
		isPhrasemeFamily(lemma.family)
			? findBreakdownText(ctx, reading.readingKey).then(async (row) => ({
					row,
					sentence:
						row && row.pendingConstituentsKey === undefined
							? await ctx.db.get(row.sentenceId)
							: null,
				}))
			: Promise.resolve({ row: null, sentence: null }),
		loadVisitorEncounterHistory(ctx, reading._id, visitorId, {
			getAttestation,
		}),
	]);
	if (pendingRelations.length > MAX_PENDING_RELATIONS) {
		throw new Error(
			`A Reading Note supports at most ${MAX_PENDING_RELATIONS} pending Semantic Relations.`,
		);
	}

	// Project only the Valency Patterns this Visitor has encountered when
	// recorded on their Attestations, falling back to the Reading's stored
	// patterns otherwise (ADR 0034).
	const rawKnowledge =
		visitorHistory.realizedValency.length > 0 &&
		(readingKnowledge?.knowledge === undefined ||
			isRecord(readingKnowledge.knowledge))
			? {
					...readingKnowledge?.knowledge,
					valency: visitorHistory.realizedValency,
				}
			: readingKnowledge?.knowledge;
	const knowledge = projectReadingKnowledge(readingValue, rawKnowledge);

	const sentenceBatch: SentenceViewRequest[] =
		preparedSourceContexts.entries.map(({ sentence, scrollLanguage }) => ({
			sentence,
			targetLanguage: scrollLanguage,
		}));
	const definitionReadySentence = readyDefinitionSentence(
		knowledge.definition,
		definitionLoad.row,
		definitionLoad.sentence,
	);
	const definitionSentenceIndex = definitionReadySentence
		? sentenceBatch.push({
				sentence: definitionReadySentence,
				targetLanguage: readingValue.lemma.language,
			}) - 1
		: -1;
	const breakdownReadySentence = readyBreakdownSentence(
		knowledge,
		breakdownLoad.row,
		breakdownLoad.sentence,
	);
	const breakdownSentenceIndex = breakdownReadySentence
		? sentenceBatch.push({
				sentence: breakdownReadySentence,
				targetLanguage: readingValue.lemma.language,
			}) - 1
		: -1;

	const [
		sourceLinks,
		breakdown,
		sentenceViews,
		attempts,
		expletive,
		reflexiveDrillDown,
		guideProjection,
	] = await Promise.all([
		loadSourceLinks(
			ctx,
			reading,
			lemma,
			knowledge.source,
			structuralReferencesResult.raw,
			readingValue,
		),
		loadBreakdownView(ctx, readingValue, knowledge),
		projectSentenceViewBatch(ctx, sentenceBatch, visitorId, {
			getAttestation,
			readings: new Map([[reading._id, reading]]),
			lemmas: new Map([[lemma._id, lemma]]),
		}),
		readingKnowledge?.status === "Full"
			? Promise.resolve([])
			: ctx.db
					.query("knowledgeGenerationAttempts")
					.withIndex("by_owner_reading_key_and_updated_at", (q) =>
						q.eq("ownerReadingKey", reading.readingKey),
					)
					.order("desc")
					.take(20),
		loadExpletiveSlot(ctx, {
			readingId: reading._id,
			lemmaId: lemma._id,
			language: readingValue.lemma.language,
			kind: readingValue.lemma.kind,
			canonicalForm: readingValue.lemma.canonicalForm,
			valency: knowledge.valency,
		}),
		loadReflexiveDrillDown(
			ctx,
			reading.readingKey,
			readingValue.lemma.language,
			knowledge.valency,
			reading.emojiDescription,
		),
		loadReadingGuidesAndTip(ctx, {
			reading,
			lemma,
			readingValue,
			valency: knowledge.valency,
			visitorId,
			activeContext,
		}),
	]);
	const sourceContexts = finalizeSourceContextPage(
		preparedSourceContexts,
		sentenceViews.slice(0, preparedSourceContexts.entries.length),
	);
	const definitionText = buildDefinitionTextView(
		knowledge.definition,
		definitionLoad.row,
		definitionSentenceIndex >= 0
			? sentenceViews[definitionSentenceIndex]
			: undefined,
	);
	const breakdownText =
		breakdownSentenceIndex >= 0
			? sentenceViews[breakdownSentenceIndex]
			: undefined;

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

	const readingConcepts = await loadReadingConceptChips(ctx, {
		language: readingValue.lemma.language,
		family: readingValue.lemma.family,
		kind: readingValue.lemma.kind,
		canonicalForm: readingValue.lemma.canonicalForm,
		coreFeatures: readingValue.lemma.coreFeatures as Readonly<
			Record<string, unknown>
		>,
		valency: knowledge.valency,
		explanationLanguage: guideProjection.explanationLanguage,
	});

	return {
		kind: "Reading" as const,
		target: {
			kind: "Reading" as const,
			readingId: reading._id,
		},
		reading: projectReadingIdentity(reading, lemma, readingValue),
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
		...optionalExpletiveSlot(expletive),
		...(reflexiveDrillDown ? { reflexiveDrillDown } : {}),
		...formatGuideProjectionFields(guideProjection),
		...(readingConcepts.length > 0 ? { concepts: readingConcepts } : {}),
	};
}

function optionalExpletiveSlot(slot: ExpletiveSlot | null): {
	expletive?: ExpletiveSlot | null;
} {
	return { expletive: slot };
}

/** Keeps `encounterSummary` optional in inferred types while always populating it. */
function optionalEncounterSummary(
	summary: Infer<typeof encounterSummaryValidator>,
): { encounterSummary?: Infer<typeof encounterSummaryValidator> } {
	return { encounterSummary: summary };
}

function readyDefinitionSentence(
	definition: string | undefined,
	row: Awaited<ReturnType<typeof findDefinitionText>>,
	sentence: Doc<"sentences"> | null,
): Doc<"sentences"> | null {
	if (
		definition === undefined ||
		!row ||
		row.state !== "Ready" ||
		row.materializedDefinition !== normalizeForm(definition) ||
		!row.sentenceId
	) {
		return null;
	}
	return sentence;
}

function buildDefinitionTextView(
	definition: string | undefined,
	row: Awaited<ReturnType<typeof findDefinitionText>>,
	projectedSentence:
		| Awaited<ReturnType<typeof projectSentenceViewBatch>>[number]
		| undefined,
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
	if (!projectedSentence) return { state: "Pending" as const };
	return { state: "Ready" as const, sentence: projectedSentence };
}

function readyBreakdownSentence(
	knowledge: Dumrel.ReadingKnowledge,
	row: Awaited<ReturnType<typeof findBreakdownText>>,
	sentence: Doc<"sentences"> | null,
): Doc<"sentences"> | null {
	if (!row || row.pendingConstituentsKey !== undefined) return null;
	const constituents = breakdownConstituentsOf(knowledge);
	if (!constituents) return null;
	if (row.constituentsKey !== breakdownConstituentsKey(constituents)) {
		return null;
	}
	return sentence;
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
	parsedValue?: Dumling.Reading<SupportedTargetLanguage>,
): ReadingNoteIdentity<SupportedUnitReading> {
	if (!isUnitReadingFamily(lemma.family)) {
		throw new Error(`Unsupported Unit Reading family: ${lemma.family}.`);
	}
	const value = (parsedValue ??
		projectReadingValue(reading, lemma)) as SupportedUnitReading;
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
