import { canonicalJson } from "common-utils";
import type { ReadingEntry } from "dumdict/planning";
import type { SupportedTargetLanguage } from "../../shared/supported-target-language";
import type { MutationCtx } from "../_generated/server";
import { convexAuthoredCatalogPort } from "../model/authoredCatalog";
import { optionalRecord, requireRecord } from "../model/readingKnowledge";
import { replaceAccumulatedKnowledge } from "../model/shadows";
import { findReadingRowByKey, withoutSemanticRelationTargets } from "./storage";

/**
 * Completes reviewed component entries outside a planned commit, without
 * replacing existing Knowledge or creating encounters.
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
