import { isRecord } from "common-utils";
import { v } from "convex/values";
import { parseUnit } from "dumling";
import type * as Dumling from "dumling/types";
import {
	directSemanticRelationValues,
	isDisplayFormCompatible,
	matchesCoreFeaturesFilter,
} from "dumrel";
import type * as Dumrel from "dumrel/types";
import { readingIdentityKey } from "../server/linguisticIdentity";
import type { Doc, Id } from "./_generated/dataModel";
import {
	internalMutation,
	internalQuery,
	type MutationCtx,
	type QueryCtx,
} from "./_generated/server";
import { convexAuthoredCatalogPort } from "./model/authoredCatalog";
import { lemmaValue } from "./model/occurrenceAttestations";
import { isResolvedPendingRecord, shadowKeyFor } from "./model/shadows";
import { directSemanticRelationValidator } from "./model/validators";
import {
	countVisitorReadingEncounters,
	extractOneLineGloss,
	formatTranslationText,
	summarizeValency,
} from "./modules/notes/knowledgeGloss";
import { unitReadingEmojiDescription } from "./modules/notes/unitReadingFamilies";

/** Bounded Step-3 verification cap per arrival (ADR 0059). */
export const MAX_SHADOW_PROMOTION_BATCH = 10;
const MAX_PENDING_SCAN = 60;

export const promotionPairValidator = v.object({
	id: v.string(),
	relation: directSemanticRelationValidator,
	source: v.object({
		canonicalForm: v.string(),
		emojiDescription: v.optional(v.string()),
		kind: v.string(),
		definition: v.optional(v.string()),
		translations: v.optional(v.array(v.string())),
		valency: v.optional(v.array(v.string())),
	}),
	candidate: v.object({
		readingKey: v.string(),
		canonicalForm: v.string(),
		emojiDescription: v.optional(v.string()),
		kind: v.string(),
		definition: v.optional(v.string()),
		translations: v.optional(v.array(v.string())),
		valency: v.optional(v.array(v.string())),
	}),
	senseGlossHint: v.optional(v.string()),
	displayFormHint: v.optional(v.string()),
});

export const promotionBatchValidator = v.object({
	language: v.string(),
	readingId: v.id("readings"),
	readingKey: v.string(),
	autoPromoteLocatorKeys: v.array(v.string()),
	autoRejectLocatorKeys: v.array(v.string()),
	verifyPairs: v.array(promotionPairValidator),
	remainingCount: v.number(),
});

function isDirectRelation(
	value: unknown,
): value is Dumrel.DirectSemanticRelation {
	return (
		typeof value === "string" &&
		(directSemanticRelationValues as readonly string[]).includes(value)
	);
}

function extractPendingDetails(record: unknown): {
	readonly relation: Dumrel.DirectSemanticRelation;
	readonly coreFeaturesFilter?: Dumrel.PendingCoreFeaturesFilter;
	readonly displayFormHint?: string;
	readonly senseGlossHint?: string;
	readonly rejectedReadingKeys: readonly string[];
} | null {
	if (!isRecord(record) || !isRecord(record.pending)) return null;
	const pending = record.pending;
	if (!isDirectRelation(pending.relation)) return null;
	const rawFilter = isRecord(pending.coreFeaturesFilter)
		? pending.coreFeaturesFilter
		: undefined;
	const filter: Dumrel.PendingCoreFeaturesFilter | undefined = rawFilter
		? {
				...(typeof rawFilter.gender === "string"
					? { gender: rawFilter.gender }
					: {}),
				...(typeof rawFilter.hasSepPrefix === "string" ||
				typeof rawFilter.hasSepPrefix === "boolean"
					? { hasSepPrefix: rawFilter.hasSepPrefix }
					: {}),
			}
		: undefined;
	const rejectedReadingKeys = Array.isArray(pending.rejectedReadingKeys)
		? pending.rejectedReadingKeys.filter(
				(key): key is string => typeof key === "string",
			)
		: [];
	return {
		relation: pending.relation,
		...(filter && Object.keys(filter).length > 0
			? { coreFeaturesFilter: filter }
			: {}),
		...(typeof pending.displayFormHint === "string"
			? { displayFormHint: pending.displayFormHint }
			: {}),
		...(typeof pending.senseGlossHint === "string"
			? { senseGlossHint: pending.senseGlossHint }
			: {}),
		rejectedReadingKeys,
	};
}

function extractTranslationStrings(knowledge: unknown): string[] | undefined {
	if (!isRecord(knowledge) || !isRecord(knowledge.translations))
		return undefined;
	const out: string[] = [];
	for (const lang of ["en", "ru"] as const) {
		const list = knowledge.translations[lang];
		if (!Array.isArray(list)) continue;
		for (const item of list.slice(0, 2)) {
			const text = formatTranslationText(item);
			if (text) out.push(text);
		}
	}
	return out.length > 0 ? out : undefined;
}

function extractDefinitionString(knowledge: unknown): string | undefined {
	if (!isRecord(knowledge) || typeof knowledge.definition !== "string")
		return undefined;
	const trimmed = knowledge.definition.trim();
	return trimmed.length > 0 ? trimmed : undefined;
}

function extractStoredDisplayForm(
	knowledge: unknown,
	fallback: string,
): string {
	if (isRecord(knowledge) && typeof knowledge.displayForm === "string") {
		const trimmed = knowledge.displayForm.trim();
		if (trimmed.length > 0) return trimmed;
	}
	return fallback;
}

async function isAuthoredFixedPopulationExactMatch(
	ctx: QueryCtx,
	sourceReadingKey: string,
	relation: Dumrel.DirectSemanticRelation,
	targetReadingKey: string,
): Promise<boolean> {
	const catalog = convexAuthoredCatalogPort(ctx);
	if (!catalog.authoredReadingByKey) return false;
	const authored = await catalog.authoredReadingByKey(sourceReadingKey);
	if (!authored || !isRecord(authored.knowledge)) return false;
	const sem = authored.knowledge.semanticRelations;
	if (!isRecord(sem)) return false;
	const targets = sem[relation];
	if (!Array.isArray(targets)) return false;
	for (const target of targets) {
		if (!isRecord(target) || target.unitKind !== "Reading") continue;
		if (
			readingIdentityKey(target as unknown as Dumling.Reading) ===
			targetReadingKey
		) {
			return true;
		}
	}
	return false;
}

type PendingCandidateContext = {
	readonly row: Doc<"pendingSemanticRelations">;
	readonly details: NonNullable<ReturnType<typeof extractPendingDetails>>;
	readonly sourceReading: Doc<"readings">;
	readonly sourceLemma: Doc<"lemmas">;
	readonly sourceKnowledge: unknown;
};

async function loadSourceContextForPending(
	ctx: QueryCtx,
	row: Doc<"pendingSemanticRelations">,
	details: NonNullable<ReturnType<typeof extractPendingDetails>>,
): Promise<PendingCandidateContext | null> {
	const sourceReading = await ctx.db
		.query("readings")
		.withIndex("by_reading_key", (q) =>
			q.eq("readingKey", row.sourceReadingKey),
		)
		.unique();
	if (!sourceReading) return null;
	const [sourceLemma, sourceKnow] = await Promise.all([
		ctx.db.get(sourceReading.lemmaId),
		ctx.db
			.query("accumulatedKnowledge")
			.withIndex("by_owner_reading_key", (q) =>
				q.eq("ownerReadingKey", sourceReading.readingKey),
			)
			.unique(),
	]);
	if (!sourceLemma) return null;
	return {
		row,
		details,
		sourceReading,
		sourceLemma,
		sourceKnowledge: sourceKnow?.knowledge,
	};
}

function buildVerifyPair(
	candidate: {
		readonly reading: Doc<"readings">;
		readonly lemma: Doc<"lemmas">;
		readonly knowledge: unknown;
	},
	sourceCtx: PendingCandidateContext,
) {
	const sourceDef =
		extractDefinitionString(sourceCtx.sourceKnowledge) ??
		extractOneLineGloss(sourceCtx.sourceKnowledge);
	const sourceTrans = extractTranslationStrings(sourceCtx.sourceKnowledge);
	const sourceVal = summarizeValency(sourceCtx.sourceKnowledge, 2);
	const candDef =
		extractDefinitionString(candidate.knowledge) ??
		extractOneLineGloss(candidate.knowledge);
	const candTrans = extractTranslationStrings(candidate.knowledge);
	const candVal = summarizeValency(candidate.knowledge, 3);
	return {
		id: sourceCtx.row.locatorKey,
		relation: sourceCtx.details.relation,
		source: {
			canonicalForm: sourceCtx.sourceLemma.canonicalForm,
			emojiDescription: unitReadingEmojiDescription(
				sourceCtx.sourceReading,
			),
			kind: sourceCtx.sourceLemma.kind,
			...(sourceDef ? { definition: sourceDef } : {}),
			...(sourceTrans ? { translations: sourceTrans } : {}),
			...(sourceVal ? { valency: sourceVal } : {}),
		},
		candidate: {
			readingKey: candidate.reading.readingKey,
			canonicalForm: candidate.lemma.canonicalForm,
			emojiDescription: unitReadingEmojiDescription(candidate.reading),
			kind: candidate.lemma.kind,
			...(candDef ? { definition: candDef } : {}),
			...(candTrans ? { translations: candTrans } : {}),
			...(candVal ? { valency: candVal } : {}),
		},
		...(sourceCtx.details.senseGlossHint
			? { senseGlossHint: sourceCtx.details.senseGlossHint }
			: {}),
		...(sourceCtx.details.displayFormHint
			? { displayFormHint: sourceCtx.details.displayFormHint }
			: {}),
	};
}

/**
 * Steps 1 & 2 of the Bounded Shadow Promotion Funnel (ADR 0059):
 * - Step 1 (`$0`): Fixed-Population authored exact `ReadingId` matches -> `autoPromoteLocatorKeys`.
 * - Step 2 (`$0`): Deterministic `coreFeaturesFilter` + script-aware `isDisplayFormCompatible`
 *   mismatches -> `autoRejectLocatorKeys`.
 * - Step 3 prep: Prioritizes Visitor-encountered sources and caps verification batch at `K = 10`.
 */
export const preparePromotionBatch = internalQuery({
	args: {
		readingId: v.id("readings"),
		visitorId: v.optional(v.string()),
	},
	returns: v.union(v.null(), promotionBatchValidator),
	handler: async (ctx, { readingId, visitorId }) => {
		const reading = await ctx.db.get(readingId);
		if (!reading) return null;
		const [lemma, candidateKnow] = await Promise.all([
			ctx.db.get(reading.lemmaId),
			ctx.db
				.query("accumulatedKnowledge")
				.withIndex("by_owner_reading_key", (q) =>
					q.eq("ownerReadingKey", reading.readingKey),
				)
				.unique(),
		]);
		if (!lemma) return null;

		const key = shadowKeyFor({
			language: lemma.language,
			canonicalForm: lemma.canonicalForm,
			family: lemma.family,
			kind: lemma.kind,
		});
		const shadow = await ctx.db
			.query("shadows")
			.withIndex("by_shadow_key", (q) => q.eq("shadowKey", key))
			.unique();
		if (!shadow) {
			return {
				language: lemma.language,
				readingId: reading._id,
				readingKey: reading.readingKey,
				autoPromoteLocatorKeys: [],
				autoRejectLocatorKeys: [],
				verifyPairs: [],
				remainingCount: 0,
			};
		}

		const rows = await ctx.db
			.query("pendingSemanticRelations")
			.withIndex("by_shadow_id", (q) => q.eq("shadowId", shadow._id))
			.take(MAX_PENDING_SCAN);

		const storedDisplayForm = extractStoredDisplayForm(
			candidateKnow?.knowledge,
			lemma.canonicalForm,
		);
		const parsedLemmaRes = parseUnit(lemmaValue(lemma));
		const parsedLemma =
			parsedLemmaRes.success && parsedLemmaRes.chain.unitKind === "Lemma"
				? parsedLemmaRes.chain.value
				: null;

		const autoPromoteLocatorKeys: string[] = [];
		const autoRejectLocatorKeys: string[] = [];
		const step2Survivors: {
			readonly row: Doc<"pendingSemanticRelations">;
			readonly details: NonNullable<
				ReturnType<typeof extractPendingDetails>
			>;
		}[] = [];

		for (const row of rows) {
			if (row.sourceReadingKey === reading.readingKey) continue;
			if (isResolvedPendingRecord(row.record)) continue;
			const details = extractPendingDetails(row.record);
			if (!details) continue;
			if (details.rejectedReadingKeys.includes(reading.readingKey))
				continue;

			// Step 1 ($0): Authored Fixed-Population exact ReadingId auto-promotion
			if (
				await isAuthoredFixedPopulationExactMatch(
					ctx,
					row.sourceReadingKey,
					details.relation,
					reading.readingKey,
				)
			) {
				autoPromoteLocatorKeys.push(row.locatorKey);
				continue;
			}

			// Step 2 ($0): Deterministic coreFeaturesFilter + script-aware displayForm check
			const featuresMatch =
				parsedLemma === null ||
				matchesCoreFeaturesFilter(
					parsedLemma,
					details.coreFeaturesFilter,
				);
			const formMatch =
				details.displayFormHint === undefined ||
				isDisplayFormCompatible(
					lemma.language as Dumling.Language,
					details.displayFormHint,
					storedDisplayForm,
				);
			if (!featuresMatch || !formMatch) {
				autoRejectLocatorKeys.push(row.locatorKey);
				continue;
			}

			step2Survivors.push({ row, details });
		}

		const loadedContexts = (
			await Promise.all(
				step2Survivors.map(({ row, details }) =>
					loadSourceContextForPending(ctx, row, details),
				),
			)
		).filter((item): item is PendingCandidateContext => item !== null);

		const encounters = visitorId
			? await countVisitorReadingEncounters(
					ctx,
					visitorId,
					loadedContexts.map((c) => c.sourceReading._id),
				)
			: new Map<Id<"readings">, number>();

		loadedContexts.sort((left, right) => {
			const leftEnc = encounters.get(left.sourceReading._id) ?? 0;
			const rightEnc = encounters.get(right.sourceReading._id) ?? 0;
			if (leftEnc !== rightEnc) return rightEnc - leftEnc;
			return left.row.locatorKey.localeCompare(right.row.locatorKey);
		});

		const batch = loadedContexts.slice(0, MAX_SHADOW_PROMOTION_BATCH);
		const remainingCount = Math.max(
			0,
			loadedContexts.length - batch.length,
		);

		return {
			language: lemma.language,
			readingId: reading._id,
			readingKey: reading.readingKey,
			autoPromoteLocatorKeys,
			autoRejectLocatorKeys,
			verifyPairs: batch.map((sourceCtx) =>
				buildVerifyPair(
					{ reading, lemma, knowledge: candidateKnow?.knowledge },
					sourceCtx,
				),
			),
			remainingCount,
		};
	},
});

async function promoteSinglePending(
	ctx: MutationCtx,
	locatorKey: string,
	targetReading: Doc<"readings">,
	resolvedLemma: ReturnType<typeof lemmaValue>,
): Promise<boolean> {
	const pendingRow = await ctx.db
		.query("pendingSemanticRelations")
		.withIndex("by_locator_key", (q) => q.eq("locatorKey", locatorKey))
		.unique();
	if (!pendingRow || isResolvedPendingRecord(pendingRow.record)) return false;
	const details = extractPendingDetails(pendingRow.record);
	if (!details) return false;
	const sourceReading = await ctx.db
		.query("readings")
		.withIndex("by_reading_key", (q) =>
			q.eq("readingKey", pendingRow.sourceReadingKey),
		)
		.unique();
	if (!sourceReading || sourceReading._id === targetReading._id) return false;

	const existingEdges = await ctx.db
		.query("semanticRelationEdges")
		.withIndex("by_source_reading_id_and_relation", (q) =>
			q
				.eq("sourceReadingId", sourceReading._id)
				.eq("relation", details.relation),
		)
		.collect();
	if (!existingEdges.some((e) => e.targetReadingId === targetReading._id)) {
		await ctx.db.insert("semanticRelationEdges", {
			sourceReadingId: sourceReading._id,
			targetKind: "reading",
			targetReadingId: targetReading._id,
			relation: details.relation,
		});
	}
	if (isRecord(pendingRow.record)) {
		await ctx.db.patch(pendingRow._id, {
			record: {
				...pendingRow.record,
				resolvedLemma,
				resolvedReadingKey: targetReading.readingKey,
			},
		});
	}
	return true;
}

async function rejectSinglePending(
	ctx: MutationCtx,
	locatorKey: string,
	targetReadingKey: string,
): Promise<boolean> {
	const pendingRow = await ctx.db
		.query("pendingSemanticRelations")
		.withIndex("by_locator_key", (q) => q.eq("locatorKey", locatorKey))
		.unique();
	if (!pendingRow || isResolvedPendingRecord(pendingRow.record)) return false;
	if (!isRecord(pendingRow.record) || !isRecord(pendingRow.record.pending)) {
		return false;
	}
	const pending = pendingRow.record.pending;
	const existingRejected = Array.isArray(pending.rejectedReadingKeys)
		? pending.rejectedReadingKeys.filter(
				(key): key is string => typeof key === "string",
			)
		: [];
	if (existingRejected.includes(targetReadingKey)) return false;
	await ctx.db.patch(pendingRow._id, {
		record: {
			...pendingRow.record,
			pending: {
				...pending,
				rejectedReadingKeys: [...existingRejected, targetReadingKey],
			},
		},
	});
	return true;
}

/**
 * Commits Step-1/Step-3 promotion verdicts to `semanticRelationEdges` and
 * persists Step-2/Step-3 rejections in `pending.rejectedReadingKeys` (ADR 0059).
 */
export const applyPromotionDecisions = internalMutation({
	args: {
		readingId: v.id("readings"),
		promoteLocatorKeys: v.array(v.string()),
		rejectLocatorKeys: v.array(v.string()),
	},
	returns: v.object({
		promotedCount: v.number(),
		rejectedCount: v.number(),
	}),
	handler: async (
		ctx,
		{ readingId, promoteLocatorKeys, rejectLocatorKeys },
	) => {
		const targetReading = await ctx.db.get(readingId);
		if (!targetReading) return { promotedCount: 0, rejectedCount: 0 };
		const targetLemma = await ctx.db.get(targetReading.lemmaId);
		if (!targetLemma) return { promotedCount: 0, rejectedCount: 0 };
		const resolvedLemma = lemmaValue(targetLemma);

		let promotedCount = 0;
		for (const locatorKey of promoteLocatorKeys) {
			if (
				await promoteSinglePending(
					ctx,
					locatorKey,
					targetReading,
					resolvedLemma,
				)
			) {
				promotedCount += 1;
			}
		}

		let rejectedCount = 0;
		for (const locatorKey of rejectLocatorKeys) {
			if (
				await rejectSinglePending(
					ctx,
					locatorKey,
					targetReading.readingKey,
				)
			) {
				rejectedCount += 1;
			}
		}

		return { promotedCount, rejectedCount };
	},
});
