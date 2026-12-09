import { canonicalJson, isRecord } from "common-utils";
import {
	createPendingSemanticRelationRecord,
	unitShadowOf,
} from "dumdict/pending";
import type { ReadingEntry } from "dumdict/planning";
import type * as Dumling from "dumling/types";
import { directSemanticRelationValues } from "dumrel";
import type * as Dumrel from "dumrel/types";
import {
	foldedCanonicalForm,
	lemmaIdentityKey,
	readingIdentityKey,
} from "../../server/linguisticIdentity";
import type { SupportedTargetLanguage } from "../../shared/supported-target-language";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { convexAuthoredCatalogPort } from "../model/authoredCatalog";
import { optionalRecord, requireRecord } from "../model/readingKnowledge";
import {
	attachPendingShadowReference,
	replaceAccumulatedKnowledge,
} from "../model/shadows";
import {
	findLemmaByKey,
	findPendingByLocatorKey,
	findReadingRowByKey,
	pendingLocatorKey,
	withoutSemanticRelationTargets,
} from "./storage";

function isDirectRelation(
	value: string,
): value is Dumrel.DirectSemanticRelation {
	return (directSemanticRelationValues as readonly string[]).includes(value);
}

function coreFeaturesFilterFromLemma(
	lemma: Dumling.Lemma,
): Dumrel.PendingCoreFeaturesFilter | undefined {
	const core = lemma.coreFeatures as Readonly<Record<string, unknown>>;
	const gender = typeof core.gender === "string" ? core.gender : undefined;
	const hasSepPrefix =
		typeof core.hasSepPrefix === "string" ||
		typeof core.hasSepPrefix === "boolean"
			? core.hasSepPrefix
			: undefined;
	if (gender === undefined && hasSepPrefix === undefined) return undefined;
	return {
		...(gender !== undefined ? { gender } : {}),
		...(hasSepPrefix !== undefined ? { hasSepPrefix } : {}),
	};
}

async function ensureDirectEdge(
	ctx: MutationCtx,
	sourceReadingId: Id<"readings">,
	relation: Dumrel.DirectSemanticRelation,
	target:
		| { readonly kind: "reading"; readonly readingId: Id<"readings"> }
		| { readonly kind: "lemma"; readonly lemmaId: Id<"lemmas"> },
): Promise<void> {
	const existing = await ctx.db
		.query("semanticRelationEdges")
		.withIndex("by_source_reading_id_and_relation", (q) =>
			q.eq("sourceReadingId", sourceReadingId).eq("relation", relation),
		)
		.collect();
	const alreadyExists = existing.some((edge) =>
		target.kind === "reading"
			? edge.targetReadingId === target.readingId
			: edge.targetLemmaId === target.lemmaId,
	);
	if (alreadyExists) return;
	await ctx.db.insert(
		"semanticRelationEdges",
		target.kind === "reading"
			? {
					sourceReadingId,
					targetKind: "reading",
					targetReadingId: target.readingId,
					relation,
				}
			: {
					sourceReadingId,
					targetKind: "lemma",
					targetLemmaId: target.lemmaId,
					relation,
				},
	);
}

async function ensurePendingAuthoredShadow(
	ctx: MutationCtx,
	sourceReading: Dumling.Reading,
	relation: Dumrel.DirectSemanticRelation,
	targetLemma: Dumling.Lemma,
): Promise<void> {
	if (lemmaIdentityKey(sourceReading.lemma) === lemmaIdentityKey(targetLemma))
		return;
	const filter = coreFeaturesFilterFromLemma(targetLemma);
	const record = createPendingSemanticRelationRecord(sourceReading, {
		relation,
		target: unitShadowOf(targetLemma),
		...(filter ? { coreFeaturesFilter: filter } : {}),
		displayFormHint: targetLemma.canonicalForm,
	});
	const locatorKey = pendingLocatorKey(record);
	const existing = await findPendingByLocatorKey(ctx, locatorKey);
	if (existing) return;
	const shadowId = await attachPendingShadowReference(ctx, record);
	await ctx.db.insert("pendingSemanticRelations", {
		locatorKey,
		sourceReadingKey: record.locator.sourceReadingKey,
		targetFoldedCanonicalForm: foldedCanonicalForm(record.pending.target),
		shadowId,
		record,
	});
}

/**
 * Safely materializes reviewed authored Semantic Relations (ADR 0059 Inversion
 * #2 fix): if the target Reading/Lemma is already stored in Convex, inserts a
 * direct `semanticRelationEdges` row; otherwise creates an enriched
 * `pendingSemanticRelations` + `shadows` record so unencountered targets never
 * throw and self-promote as soon as the target arrives.
 */
async function materializeSingleAuthoredTarget(
	ctx: MutationCtx,
	stored: {
		readonly canonical: Doc<"readings">;
		readonly lemma: Doc<"lemmas">;
	},
	sourceReading: Dumling.Reading,
	relationName: Dumrel.DirectSemanticRelation,
	target: Record<string, unknown>,
): Promise<void> {
	if (target.unitKind === "Reading") {
		const targetReading = target as unknown as Dumling.Reading;
		const targetRow = await findReadingRowByKey(
			ctx,
			readingIdentityKey(targetReading),
		);
		if (!targetRow) {
			await ensurePendingAuthoredShadow(
				ctx,
				sourceReading,
				relationName,
				targetReading.lemma,
			);
			return;
		}
		if (targetRow.canonical._id !== stored.canonical._id) {
			await ensureDirectEdge(ctx, stored.canonical._id, relationName, {
				kind: "reading",
				readingId: targetRow.canonical._id,
			});
		}
		return;
	}
	if (target.unitKind !== "Lemma") return;
	const targetLemma = target as unknown as Dumling.Lemma;
	const targetRow = await findLemmaByKey(ctx, lemmaIdentityKey(targetLemma));
	if (!targetRow) {
		await ensurePendingAuthoredShadow(
			ctx,
			sourceReading,
			relationName,
			targetLemma,
		);
		return;
	}
	if (targetRow.canonical._id !== stored.lemma._id) {
		await ensureDirectEdge(ctx, stored.canonical._id, relationName, {
			kind: "lemma",
			lemmaId: targetRow.canonical._id,
		});
	}
}

async function materializeAuthoredSemanticRelations(
	ctx: MutationCtx,
	stored: {
		readonly canonical: Doc<"readings">;
		readonly lemma: Doc<"lemmas">;
	},
	authoredReadingValue: unknown,
	authoredKnowledge: unknown,
): Promise<void> {
	if (
		!isRecord(authoredKnowledge) ||
		!isRecord(authoredKnowledge.semanticRelations)
	) {
		return;
	}
	const sourceReading = authoredReadingValue as Dumling.Reading;
	const relations = authoredKnowledge.semanticRelations;
	for (const [relationName, targets] of Object.entries(relations)) {
		if (
			relationName === "targetKind" ||
			!isDirectRelation(relationName) ||
			!Array.isArray(targets)
		) {
			continue;
		}
		for (const target of targets) {
			if (!isRecord(target)) continue;
			await materializeSingleAuthoredTarget(
				ctx,
				stored,
				sourceReading,
				relationName,
				target,
			);
		}
	}
}

/**
 * Completes reviewed component entries outside a planned commit, without
 * replacing existing Knowledge or creating encounters. Materializes authored
 * Semantic Relations safely via direct edges or pending Shadows (ADR 0059).
 */
export async function completeAuthoredComponentKnowledge(
	ctx: MutationCtx,
	reading: unknown,
	options: { readonly inspectRequestId?: string } = {},
) {
	const authored =
		await convexAuthoredCatalogPort(ctx).authoredReading(reading);
	if (!authored) return false;
	const [stored, accumulated] = await Promise.all([
		findReadingRowByKey(ctx, authored.readingKey),
		ctx.db
			.query("accumulatedKnowledge")
			.withIndex("by_owner_reading_key", (q) =>
				q.eq("ownerReadingKey", authored.readingKey),
			)
			.unique(),
	]);
	if (!stored) return false;

	await materializeAuthoredSemanticRelations(
		ctx,
		stored,
		authored.reading,
		authored.knowledge,
	);

	const record = requireRecord(stored.entry.record, "Reading Entry record");
	const knowledge = {
		...optionalRecord(withoutSemanticRelationTargets(authored.knowledge)),
		...optionalRecord(record.knowledge),
		...accumulated?.knowledge,
	};
	const knowledgeJson = canonicalJson(knowledge);
	if (
		record.knowledge !== undefined &&
		canonicalJson(record.knowledge) === knowledgeJson &&
		accumulated !== null &&
		canonicalJson(accumulated.knowledge) === knowledgeJson
	)
		return false;
	await ctx.db.patch(stored.entry._id, {
		record: { ...record, knowledge },
	});
	// An authored member stores all its Knowledge (ADR 0021).
	await replaceAccumulatedKnowledge(
		ctx,
		stored.canonical.readingKey,
		knowledge,
		{
			status: "Full",
			...(options.inspectRequestId
				? { inspectRequestId: options.inspectRequestId }
				: {}),
		},
	);
	return true;
}

/** A reviewed article's Reading Entry starts with its authored Knowledge. */
export async function withAuthoredArticleKnowledge<
	L extends SupportedTargetLanguage = SupportedTargetLanguage,
>(ctx: MutationCtx, entry: ReadingEntry<L>): Promise<ReadingEntry<L>> {
	const authored = await convexAuthoredCatalogPort(ctx).selectAuthoredArticle(
		entry.reading,
	);
	if (!authored) return entry;
	return {
		...entry,
		// Authored Knowledge is Dumdict Knowledge for its own Reading.
		knowledge: {
			...optionalRecord(
				withoutSemanticRelationTargets(authored.knowledge),
			),
			...entry.knowledge,
		} as ReadingEntry<L>["knowledge"],
	};
}
