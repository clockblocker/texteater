import { defineTable } from "convex/server";
import { v } from "convex/values";
import { languageValidator } from "../coreValidators";

export const ttsScopeValidator = v.union(
	v.literal("citation"),
	v.literal("sentence"),
);

/**
 * Shared synthesized speech audio cached by normalized `(language, scope, text)`.
 * Intentionally unowned by any Visitor or Reading so audio is reused universally.
 */
export const ttsTables = {
	ttsAudio: defineTable({
		cacheKey: v.string(),
		language: languageValidator,
		scope: ttsScopeValidator,
		spokenText: v.string(),
		voice: v.string(),
		model: v.string(),
		storageId: v.id("_storage"),
		mimeType: v.string(),
		createdAt: v.number(),
	}).index("by_cache_key", ["cacheKey"]),
};
