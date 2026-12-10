"use node";

import { v } from "convex/values";
import {
	type ContrastExplanation,
	type ExplainContrastInput,
	operations,
} from "dumgen";
import type * as Dumrel from "dumrel/types";
import * as Effect from "effect/Effect";
import { isSupportedTargetLanguage } from "../shared/supported-target-language";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { type ActionCtx, action } from "./_generated/server";
import {
	type ContrastView,
	contrastViewValidator,
} from "./contrastExplanations";
import { requireActionActorId } from "./model/actor";
import { knowledgeDumgen, modelTransports } from "./model/deploymentDumgen";

export type ContrastGenerator = (
	input: ExplainContrastInput,
) => Promise<ContrastExplanation>;

type ContrastActionCtx = {
	readonly runQuery: ActionCtx["runQuery"];
	readonly runMutation: ActionCtx["runMutation"];
};

async function defaultGenerateContrast(
	input: ExplainContrastInput,
): Promise<ContrastExplanation> {
	const { luna } = modelTransports();
	if (!luna) {
		throw new Error(
			"Contrast explanations require a configured Luna model key in this deployment.",
		);
	}
	return Effect.runPromise(
		operations.explain
			.contrast(input)
			.pipe(Effect.provide(knowledgeDumgen)),
	);
}

/**
 * Executes an on-demand, explicitly user-triggered `explain.contrast` comparison
 * (ADR 0023, ADR 0059):
 * 1. Short-circuits at `$0` to a matching ADR 0058 `Contrast` Guide if present.
 * 2. Returns a globally cached result (with fresh `$0` Visitor source quotes) on hit.
 * 3. Calls `operations.explain.contrast` once, caches globally, and hydrates Visitor quotes.
 */
export async function runContrastExplanation(
	ctx: ContrastActionCtx,
	input: {
		readonly readingIds: readonly Id<"readings">[];
		readonly visitorId: string;
	},
	generate: ContrastGenerator = defaultGenerateContrast,
): Promise<ContrastView> {
	const prepared = await ctx.runQuery(
		internal.contrastExplanations.prepareContrastRequest,
		{
			readingIds: [...input.readingIds],
			visitorId: input.visitorId,
		},
	);
	if (prepared.status === "Resolved") {
		return prepared.view;
	}
	if (!isSupportedTargetLanguage(prepared.language)) {
		return {
			kind: "Invalid",
			message: `Contrast explanations are not enabled for language "${prepared.language}".`,
		};
	}

	const generated = await generate({
		language: prepared.language,
		into: prepared.explanationLanguage,
		entries: prepared.entriesForDumgen.map((entry) => ({
			readingKey: entry.readingKey,
			canonicalForm: entry.canonicalForm,
			...(entry.emojiDescription
				? { emojiDescription: entry.emojiDescription }
				: {}),
			...(entry.kind ? { kind: entry.kind } : {}),
			...(entry.definition ? { definition: entry.definition } : {}),
			...(entry.translations ? { translations: entry.translations } : {}),
			...(entry.valency ? { valency: entry.valency } : {}),
			...(entry.register
				? { register: entry.register as Dumrel.Register }
				: {}),
			...(entry.attitude
				? { attitude: entry.attitude as Dumrel.Attitude }
				: {}),
			...(entry.variety
				? { variety: entry.variety as readonly Dumrel.Variety[] }
				: {}),
		})),
	});

	if (generated.kind === "LinkedGuide") {
		return {
			kind: "LinkedGuide",
			guideId: generated.guideId,
			readings: prepared.hydration.map((entry) => ({
				readingId: entry.readingId,
				canonicalForm: entry.canonicalForm,
				...(entry.emojiDescription
					? { emojiDescription: entry.emojiDescription }
					: {}),
				...(entry.gender ? { gender: entry.gender } : {}),
				kind: entry.kind,
				...(entry.gloss ? { gloss: entry.gloss } : {}),
				pragmatics: entry.pragmatics,
			})),
		};
	}

	const payloadToCache = {
		headline: generated.headline,
		summary: generated.summary,
		...(generated.valencyComparison
			? { valencyComparison: generated.valencyComparison }
			: {}),
		items: generated.items,
		minimalPairs: generated.minimalPairs,
	};
	await ctx.runMutation(
		internal.contrastExplanations.saveContrastExplanation,
		{
			cacheKey: prepared.cacheKey,
			language: prepared.language,
			explanationLanguage: prepared.explanationLanguage,
			readingKeys: prepared.sortedReadingKeys,
			knowledgeFingerprint: prepared.knowledgeFingerprint,
			resultJson: JSON.stringify(payloadToCache),
		},
	);

	const hydrationByKey = new Map(
		prepared.hydration.map((h) => [h.readingKey, h] as const),
	);
	const itemByKey = new Map(
		generated.items.map((item) => [item.readingKey, item] as const),
	);

	return {
		kind: "Contrasted",
		cached: false,
		language: prepared.language,
		explanationLanguage: prepared.explanationLanguage,
		headline: generated.headline,
		summary: generated.summary,
		...(generated.valencyComparison
			? { valencyComparison: generated.valencyComparison }
			: {}),
		items: prepared.hydration.map((entry) => {
			const gen = itemByKey.get(entry.readingKey);
			return {
				readingId: entry.readingId,
				canonicalForm: entry.canonicalForm,
				...(entry.emojiDescription
					? { emojiDescription: entry.emojiDescription }
					: {}),
				...(entry.gender ? { gender: entry.gender } : {}),
				kind: entry.kind,
				...(entry.gloss ? { gloss: entry.gloss } : {}),
				pragmatics: entry.pragmatics,
				coreDistinction: gen?.coreDistinction ?? "",
				...(gen?.registerNote
					? { registerNote: gen.registerNote }
					: {}),
				...(gen?.valencyNote ? { valencyNote: gen.valencyNote } : {}),
				visitorQuotes: entry.visitorQuotes,
			};
		}),
		minimalPairs: generated.minimalPairs.map((pair) => {
			const matched = hydrationByKey.get(pair.readingKey);
			return {
				...(matched ? { readingId: matched.readingId } : {}),
				...(matched ? { canonicalForm: matched.canonicalForm } : {}),
				sentence: pair.sentence,
				translation: pair.translation,
				...(pair.highlight ? { highlight: pair.highlight } : {}),
			};
		}),
	};
}

/** Public user-triggered action for comparing 2–4 Readings side by side (ADR 0059). */
export const explainContrast = action({
	args: {
		readingIds: v.array(v.id("readings")),
		visitorId: v.optional(v.string()),
	},
	returns: contrastViewValidator,
	handler: async (ctx, { readingIds, visitorId }) => {
		const actorId = await requireActionActorId(ctx, visitorId);
		return runContrastExplanation(ctx, {
			readingIds,
			visitorId: actorId,
		});
	},
});
