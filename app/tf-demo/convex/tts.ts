import { v } from "convex/values";
import {
	isTtsLanguage,
	normalizeTtsText,
	ttsCacheKey,
} from "../shared/spoken-citation";
import { internalMutation, internalQuery, query } from "./_generated/server";
import { ttsScopeValidator } from "./model/tables/tts";
import { languageValidator } from "./model/validators";

const cachedTtsEntryValidator = v.object({
	url: v.string(),
	mimeType: v.string(),
	storageId: v.id("_storage"),
});

/** Looks up a cached TTS audio entry and resolves its signed storage URL. */
export const lookupCached = internalQuery({
	args: { cacheKey: v.string() },
	returns: v.union(v.null(), cachedTtsEntryValidator),
	handler: async (ctx, { cacheKey }) => {
		const existing = await ctx.db
			.query("ttsAudio")
			.withIndex("by_cache_key", (q) => q.eq("cacheKey", cacheKey))
			.first();
		if (!existing) return null;
		const url = await ctx.storage.getUrl(existing.storageId);
		if (!url) return null;
		return {
			url,
			mimeType: existing.mimeType,
			storageId: existing.storageId,
		};
	},
});

/**
 * Persists a newly synthesized TTS audio blob, deduplicating concurrent
 * inserts for the same `cacheKey` by deleting the duplicate storage object.
 */
export const storeCached = internalMutation({
	args: {
		cacheKey: v.string(),
		language: languageValidator,
		scope: ttsScopeValidator,
		spokenText: v.string(),
		voice: v.string(),
		model: v.string(),
		storageId: v.id("_storage"),
		mimeType: v.string(),
	},
	returns: v.object({
		url: v.string(),
		mimeType: v.string(),
		deduplicated: v.boolean(),
	}),
	handler: async (ctx, args) => {
		const existing = await ctx.db
			.query("ttsAudio")
			.withIndex("by_cache_key", (q) => q.eq("cacheKey", args.cacheKey))
			.first();

		if (existing) {
			const existingUrl = await ctx.storage.getUrl(existing.storageId);
			if (existingUrl) {
				if (args.storageId !== existing.storageId) {
					await ctx.storage.delete(args.storageId);
				}
				return {
					url: existingUrl,
					mimeType: existing.mimeType,
					deduplicated: true,
				};
			}

			await ctx.db.patch(existing._id, {
				language: args.language,
				scope: args.scope,
				spokenText: args.spokenText,
				voice: args.voice,
				model: args.model,
				storageId: args.storageId,
				mimeType: args.mimeType,
				createdAt: Date.now(),
			});
			const replacementUrl = await ctx.storage.getUrl(args.storageId);
			if (!replacementUrl) {
				throw new Error("Stored TTS audio URL could not be resolved.");
			}
			return {
				url: replacementUrl,
				mimeType: args.mimeType,
				deduplicated: false,
			};
		}

		const insertedId = await ctx.db.insert("ttsAudio", {
			cacheKey: args.cacheKey,
			language: args.language,
			scope: args.scope,
			spokenText: args.spokenText,
			voice: args.voice,
			model: args.model,
			storageId: args.storageId,
			mimeType: args.mimeType,
			createdAt: Date.now(),
		});
		const url = await ctx.storage.getUrl(args.storageId);
		if (!url) {
			await ctx.db.delete(insertedId);
			await ctx.storage.delete(args.storageId);
			throw new Error("Stored TTS audio URL could not be resolved.");
		}
		return {
			url,
			mimeType: args.mimeType,
			deduplicated: false,
		};
	},
});

/** Public read-only cache lookup so clients can check for already-cached audio. */
export const getCachedUrl = query({
	args: {
		language: v.string(),
		scope: ttsScopeValidator,
		text: v.string(),
	},
	returns: v.union(
		v.null(),
		v.object({
			url: v.string(),
			mimeType: v.string(),
		}),
	),
	handler: async (ctx, { language, scope, text }) => {
		if (!isTtsLanguage(language)) return null;
		const normalized = normalizeTtsText(text);
		if (normalized.length === 0) return null;
		const cacheKey = ttsCacheKey(language, scope, normalized);
		const existing = await ctx.db
			.query("ttsAudio")
			.withIndex("by_cache_key", (q) => q.eq("cacheKey", cacheKey))
			.first();
		if (!existing) return null;
		const url = await ctx.storage.getUrl(existing.storageId);
		if (!url) return null;
		return {
			url,
			mimeType: existing.mimeType,
		};
	},
});
