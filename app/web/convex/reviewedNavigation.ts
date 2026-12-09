import { v } from "convex/values";
import { parseSupportedReading } from "../server/operationalParsing";
import { type MutationCtx, mutation } from "./_generated/server";
import { requireSignedInOrAnonymous } from "./model/actor";
import { convexAuthoredCatalogPort } from "./model/authoredCatalog";
import { visitorError } from "./model/coreValidators";
import { createDumdictTransaction } from "./model/dumdictTransaction";
import { readingValue } from "./model/occurrenceAttestations";

async function destination(ctx: MutationCtx, readingKey: string) {
	return (
		(
			await ctx.db
				.query("readings")
				.withIndex("by_reading_key", (q) =>
					q.eq("readingKey", readingKey),
				)
				.unique()
		)?._id ?? null
	);
}

/** Materializes only the reviewed Reading selected by this navigation request. */
export const followGrammaticalAlternative = mutation({
	args: { sourceReadingId: v.id("readings"), readingKey: v.string() },
	returns: v.id("readings"),
	handler: async (ctx, { sourceReadingId, readingKey }) => {
		await requireSignedInOrAnonymous(ctx);
		const reading = await ctx.db.get(sourceReadingId);
		const lemma = reading ? await ctx.db.get(reading.lemmaId) : null;
		if (!reading || !lemma) throw new Error("Reading not found.");
		const source = parseSupportedReading(readingValue(reading, lemma));
		const [alternatives, existing] = await Promise.all([
			convexAuthoredCatalogPort(ctx).reviewedAlternatives(source.lemma),
			destination(ctx, readingKey),
		]);
		const selected = alternatives.find(
			(alternative) => alternative.readingKey === readingKey,
		);
		if (!selected)
			throw visitorError(
				"InvalidInput",
				"This Reading is not a reviewed grammatical alternative.",
			);
		if (existing) return existing;
		const stored = await createDumdictTransaction(ctx, {
			language: source.lemma.language,
		}).ensureReadingEntry({
			entry: {
				reading: selected.reading,
				attestedTranslations: [],
				attestationLinks: [],
				notes: "",
			},
		});
		if (stored.status !== "committed")
			throw new Error("Grammatical alternative could not be stored.");
		const created =
			stored.createdReadings?.find(
				(entry) => entry.readingKey === readingKey,
			)?.readingId ?? (await destination(ctx, readingKey));
		if (!created)
			throw new Error("Grammatical alternative could not be stored.");
		return created;
	},
});
