import { type Infer, v } from "convex/values";
import { internalMutation, internalQuery, query } from "./_generated/server";
import { requireQueryActorId } from "./model/actor";
import { explanationLanguageValidator } from "./model/coreValidators";
import {
	buildContrastCacheKey,
	type ContrastView,
	contrastQuoteValidator,
	contrastViewValidator,
	findMatchingContrastGuide,
	hydrateContrastView,
	loadContrastReadings,
	parseStoredContrastPayload,
	summarizeContrastReading,
} from "./modules/lenses/contrastHelpers";
import { pragmaticBadgesValidator } from "./modules/lenses/types";
import { loadVisitorExplanationLanguage } from "./modules/notes/guideProjection";

export { type ContrastView, contrastViewValidator };

/**
 * Pure read-only query checking `$0` Contrast Guide short-circuit and global
 * cache hits (hydrating `$0` per-Visitor quotes at render time).
 */
export const getCachedContrast = query({
	args: {
		readingIds: v.array(v.id("readings")),
		visitorId: v.optional(v.string()),
	},
	returns: contrastViewValidator,
	handler: async (
		ctx,
		{ readingIds, visitorId: rawVisitorId },
	): Promise<ContrastView> => {
		const visitorId = await requireQueryActorId(ctx, rawVisitorId);
		const explanationLanguage = await loadVisitorExplanationLanguage(
			ctx,
			visitorId,
		);
		const readings = await loadContrastReadings(
			ctx,
			readingIds,
			visitorId,
			explanationLanguage,
		);
		if (!readings) {
			return {
				kind: "Invalid",
				message:
					"Select 2 to 4 Readings in the same language to compare.",
			};
		}
		const language = readings[0]?.language ?? "de";
		const guideMatch = await findMatchingContrastGuide(
			ctx,
			language,
			readings,
			explanationLanguage,
		);
		if (guideMatch) {
			return {
				kind: "LinkedGuide",
				...guideMatch,
				readings: readings.map(summarizeContrastReading),
			};
		}
		const { cacheKey } = buildContrastCacheKey(
			language,
			explanationLanguage,
			readings,
		);
		const cached = await ctx.db
			.query("contrastExplanations")
			.withIndex("by_cache_key", (q) => q.eq("cacheKey", cacheKey))
			.unique();
		if (cached) {
			const payload = parseStoredContrastPayload(cached.resultJson);
			if (payload) {
				return hydrateContrastView(
					payload,
					readings,
					language,
					explanationLanguage,
					true,
				);
			}
		}
		return {
			kind: "Uncached",
			language,
			explanationLanguage,
			readings: readings.map(summarizeContrastReading),
		};
	},
});

const dumgenEntryValidator = v.object({
	readingKey: v.string(),
	canonicalForm: v.string(),
	emojiDescription: v.optional(v.string()),
	kind: v.optional(v.string()),
	definition: v.optional(v.string()),
	translations: v.optional(v.array(v.string())),
	valency: v.optional(v.array(v.string())),
	register: v.optional(v.string()),
	attitude: v.optional(v.string()),
	variety: v.optional(v.array(v.string())),
});

const prepareContrastReturnValidator = v.union(
	v.object({
		status: v.literal("Resolved"),
		view: contrastViewValidator,
	}),
	v.object({
		status: v.literal("NeedGeneration"),
		language: v.string(),
		explanationLanguage: explanationLanguageValidator,
		cacheKey: v.string(),
		sortedReadingKeys: v.array(v.string()),
		knowledgeFingerprint: v.string(),
		entriesForDumgen: v.array(dumgenEntryValidator),
		hydration: v.array(
			v.object({
				readingKey: v.string(),
				readingId: v.id("readings"),
				canonicalForm: v.string(),
				emojiDescription: v.optional(v.string()),
				gender: v.optional(v.string()),
				kind: v.string(),
				gloss: v.optional(v.string()),
				pragmatics: pragmaticBadgesValidator,
				visitorQuotes: v.array(contrastQuoteValidator),
			}),
		),
	}),
);

type PrepareContrastResult = Infer<typeof prepareContrastReturnValidator>;

/** Prepares inputs for `contrastExplanationActions.explainContrast` with `$0` short-circuits. */
export const prepareContrastRequest = internalQuery({
	args: {
		readingIds: v.array(v.id("readings")),
		visitorId: v.string(),
	},
	returns: prepareContrastReturnValidator,
	handler: async (
		ctx,
		{ readingIds, visitorId },
	): Promise<PrepareContrastResult> => {
		const explanationLanguage = await loadVisitorExplanationLanguage(
			ctx,
			visitorId,
		);
		const readings = await loadContrastReadings(
			ctx,
			readingIds,
			visitorId,
			explanationLanguage,
		);
		if (!readings) {
			return {
				status: "Resolved",
				view: {
					kind: "Invalid",
					message:
						"Select 2 to 4 Readings in the same language to compare.",
				},
			};
		}
		const language = readings[0]?.language ?? "de";
		const guideMatch = await findMatchingContrastGuide(
			ctx,
			language,
			readings,
			explanationLanguage,
		);
		if (guideMatch) {
			return {
				status: "Resolved",
				view: {
					kind: "LinkedGuide",
					...guideMatch,
					readings: readings.map(summarizeContrastReading),
				},
			};
		}
		const { cacheKey, sortedReadingKeys, knowledgeFingerprint } =
			buildContrastCacheKey(language, explanationLanguage, readings);
		const cached = await ctx.db
			.query("contrastExplanations")
			.withIndex("by_cache_key", (q) => q.eq("cacheKey", cacheKey))
			.unique();
		if (cached) {
			const payload = parseStoredContrastPayload(cached.resultJson);
			if (payload) {
				return {
					status: "Resolved",
					view: hydrateContrastView(
						payload,
						readings,
						language,
						explanationLanguage,
						true,
					),
				};
			}
		}

		return {
			status: "NeedGeneration",
			language,
			explanationLanguage,
			cacheKey,
			sortedReadingKeys,
			knowledgeFingerprint,
			entriesForDumgen: readings.map((r) => ({
				readingKey: r.readingKey,
				canonicalForm: r.canonicalForm,
				...(r.emojiDescription
					? { emojiDescription: r.emojiDescription }
					: {}),
				kind: r.kind,
				...(r.definition ? { definition: r.definition } : {}),
				...(r.translations
					? { translations: [...r.translations] }
					: {}),
				...(r.valencySummary.length > 0
					? { valency: [...r.valencySummary] }
					: {}),
				...(r.register ? { register: r.register } : {}),
				...(r.attitude ? { attitude: r.attitude } : {}),
				...(r.variety ? { variety: [...r.variety] } : {}),
			})),
			hydration: readings.map((r) => ({
				readingKey: r.readingKey,
				readingId: r.readingId,
				canonicalForm: r.canonicalForm,
				...(r.emojiDescription
					? { emojiDescription: r.emojiDescription }
					: {}),
				...(r.gender ? { gender: r.gender } : {}),
				kind: r.kind,
				...(r.gloss ? { gloss: r.gloss } : {}),
				pragmatics: r.pragmatics,
				visitorQuotes: [...r.visitorQuotes],
			})),
		};
	},
});

/** Globally caches a validated `ContrastExplanation` by `(sorted readingKeys, L1, knowledgeFingerprint)`. */
export const saveContrastExplanation = internalMutation({
	args: {
		cacheKey: v.string(),
		language: v.string(),
		explanationLanguage: explanationLanguageValidator,
		readingKeys: v.array(v.string()),
		knowledgeFingerprint: v.string(),
		resultJson: v.string(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const now = Date.now();
		const existing = await ctx.db
			.query("contrastExplanations")
			.withIndex("by_cache_key", (q) => q.eq("cacheKey", args.cacheKey))
			.unique();
		if (existing) {
			await ctx.db.patch(existing._id, {
				resultJson: args.resultJson,
				updatedAt: now,
			});
			return null;
		}
		await ctx.db.insert("contrastExplanations", {
			cacheKey: args.cacheKey,
			language: args.language,
			explanationLanguage: args.explanationLanguage,
			readingKeys: args.readingKeys,
			knowledgeFingerprint: args.knowledgeFingerprint,
			resultJson: args.resultJson,
			createdAt: now,
			updatedAt: now,
		});
		return null;
	},
});
