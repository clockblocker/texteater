"use node";

import { v } from "convex/values";
import {
	type DictionaryLookupResolution,
	type MorphemeRootResolution,
	operations,
	type ResolveDictionaryLookupInput,
	type ResolveMorphemeRootInput,
	type ShadowPromotionDecision,
	type VerifyShadowPromotionsInput,
} from "dumgen";
import type * as Dumling from "dumling/types";
import * as Effect from "effect/Effect";
import {
	isSupportedTargetLanguage,
	type SupportedTargetLanguage,
} from "../shared/supported-target-language";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { type ActionCtx, action, env } from "./_generated/server";
import { requireActionActorId } from "./model/actor";
import { knowledgeDumgen, modelTransports } from "./model/deploymentDumgen";

export type ShadowPromotionVerifier = (
	input: VerifyShadowPromotionsInput,
) => Promise<readonly ShadowPromotionDecision[]>;

type ShadowPromotionActionCtx = {
	readonly runQuery: ActionCtx["runQuery"];
	readonly runMutation: ActionCtx["runMutation"];
};

async function defaultVerifyShadowPromotions(
	input: VerifyShadowPromotionsInput,
): Promise<readonly ShadowPromotionDecision[]> {
	if (env.TF_KNOWLEDGE_PRODUCTION !== "1") return [];
	const { jev } = modelTransports();
	if (!jev) return [];
	const dumgen = knowledgeDumgen;
	try {
		return await Effect.runPromise(
			operations.knowledge
				.verifyShadowPromotions(input)
				.pipe(Effect.provide(dumgen)),
		);
	} catch {
		return [];
	}
}

/**
 * Executes the 3-Step Bounded Shadow Promotion Funnel (ADR 0059) for a target
 * Reading. Idempotent and safe under concurrent calls:
 * - Step 1 (`$0`): Auto-promotes authored Fixed-Population exact matches.
 * - Step 2 (`$0`): Auto-rejects deterministic `coreFeaturesFilter` / display-form mismatches.
 * - Step 3 (`K <= 10`): Runs ONE batched `jev` verification call on open-route survivors,
 *   committing `Promote` edges and persisting `Reject` readingKeys so rejects never re-run.
 */
export async function runShadowPromotion(
	ctx: ShadowPromotionActionCtx,
	input: {
		readonly readingId: Id<"readings">;
		readonly visitorId?: string;
	},
	verify: ShadowPromotionVerifier = defaultVerifyShadowPromotions,
): Promise<{
	readonly promotedCount: number;
	readonly rejectedCount: number;
	readonly remainingCount: number;
}> {
	const batch = await ctx.runQuery(
		internal.shadowPromotion.preparePromotionBatch,
		{
			readingId: input.readingId,
			...(input.visitorId ? { visitorId: input.visitorId } : {}),
		},
	);
	if (!batch) {
		return { promotedCount: 0, rejectedCount: 0, remainingCount: 0 };
	}

	const promoteKeys = new Set<string>(batch.autoPromoteLocatorKeys);
	const rejectKeys = new Set<string>(batch.autoRejectLocatorKeys);

	if (
		batch.verifyPairs.length > 0 &&
		isSupportedTargetLanguage(batch.language)
	) {
		const decisions = await verify({
			language: batch.language,
			pairs: batch.verifyPairs,
		});
		for (const decision of decisions) {
			if (decision.decision === "Promote") {
				promoteKeys.add(decision.id);
			} else if (decision.decision === "Reject") {
				rejectKeys.add(decision.id);
			}
		}
	}

	if (promoteKeys.size === 0 && rejectKeys.size === 0) {
		return {
			promotedCount: 0,
			rejectedCount: 0,
			remainingCount: batch.remainingCount,
		};
	}

	const applied = await ctx.runMutation(
		internal.shadowPromotion.applyPromotionDecisions,
		{
			readingId: input.readingId,
			promoteLocatorKeys: [...promoteKeys],
			rejectLocatorKeys: [...rejectKeys],
		},
	);
	return {
		promotedCount: applied.promotedCount,
		rejectedCount: applied.rejectedCount,
		remainingCount: batch.remainingCount,
	};
}

/**
 * Client-triggered idempotent Shadow Promotion entrypoint (ADR 0059), called
 * when a Reading Note reports `unpromotedIncomingCount > 0`.
 */
export const ensureShadowPromotions = action({
	args: {
		readingId: v.id("readings"),
		visitorId: v.optional(v.string()),
	},
	returns: v.object({
		promotedCount: v.number(),
		rejectedCount: v.number(),
		remainingCount: v.number(),
	}),
	handler: async (ctx, { readingId, visitorId }) => {
		const actorId = await requireActionActorId(ctx, visitorId);
		return runShadowPromotion(ctx, { readingId, visitorId: actorId });
	},
});

export type ShadowLookupResolvers = {
	readonly isAvailable?: () => boolean;
	readonly dictionaryLookup: (
		input: ResolveDictionaryLookupInput<SupportedTargetLanguage>,
	) => Promise<DictionaryLookupResolution<SupportedTargetLanguage>>;
	readonly morphemeRoot: (
		input: ResolveMorphemeRootInput<SupportedTargetLanguage>,
	) => Promise<MorphemeRootResolution<SupportedTargetLanguage>>;
};

function defaultModelsAvailable(): boolean {
	if (env.TF_KNOWLEDGE_PRODUCTION !== "1") return false;
	const { jev, luna } = modelTransports();
	return Boolean(jev && luna);
}

const defaultShadowLookupResolvers: ShadowLookupResolvers = {
	isAvailable: defaultModelsAvailable,
	async dictionaryLookup(input) {
		return Effect.runPromise(
			operations.resolve
				.dictionaryLookup(input)
				.pipe(Effect.provide(knowledgeDumgen)),
		);
	},
	async morphemeRoot(input) {
		return Effect.runPromise(
			operations.resolve
				.morphemeRoot(input)
				.pipe(Effect.provide(knowledgeDumgen)),
		);
	},
};

export type ResolveShadowResult =
	| {
			readonly status: "Redirect";
			readonly target:
				| {
						readonly kind: "Reading";
						readonly readingId: Id<"readings">;
						readonly lemmaId: Id<"lemmas">;
				  }
				| {
						readonly kind: "Lemma";
						readonly lemmaId: Id<"lemmas">;
				  }
				| {
						readonly kind: "Lens";
						readonly lensKind: "hub";
						readonly language: string;
						readonly canonicalForm: string;
						readonly family?: string;
						readonly formKind?: string;
						readonly shadowId?: Id<"shadows">;
				  };
	  }
	| {
			readonly status: "Resolved";
			readonly readingId: Id<"readings">;
			readonly lemmaId: Id<"lemmas">;
	  }
	| { readonly status: "RateLimited"; readonly message: string }
	| { readonly status: "Unavailable"; readonly message: string }
	| { readonly status: "Unresolved"; readonly message: string };

const resolveShadowResultValidator = v.union(
	v.object({
		status: v.literal("Redirect"),
		target: v.union(
			v.object({
				kind: v.literal("Reading"),
				readingId: v.id("readings"),
				lemmaId: v.id("lemmas"),
			}),
			v.object({
				kind: v.literal("Lemma"),
				lemmaId: v.id("lemmas"),
			}),
			v.object({
				kind: v.literal("Lens"),
				lensKind: v.literal("hub"),
				language: v.string(),
				canonicalForm: v.string(),
				family: v.optional(v.string()),
				formKind: v.optional(v.string()),
				shadowId: v.optional(v.id("shadows")),
			}),
		),
	}),
	v.object({
		status: v.literal("Resolved"),
		readingId: v.id("readings"),
		lemmaId: v.id("lemmas"),
	}),
	v.object({
		status: v.literal("RateLimited"),
		message: v.string(),
	}),
	v.object({
		status: v.literal("Unavailable"),
		message: v.string(),
	}),
	v.object({
		status: v.literal("Unresolved"),
		message: v.string(),
	}),
);

async function resolveTierBRoot(
	ctx: ShadowPromotionActionCtx,
	prepared: {
		readonly language: SupportedTargetLanguage;
		readonly canonicalForm: string;
		readonly exampleWords: readonly string[];
		readonly existingReadings: readonly {
			readonly emojiDescription: string;
			readonly gloss?: string;
		}[];
	},
	resolvers: ShadowLookupResolvers,
): Promise<ResolveShadowResult> {
	let resolved: MorphemeRootResolution<SupportedTargetLanguage>;
	try {
		resolved = await resolvers.morphemeRoot({
			language: prepared.language,
			canonicalForm: prepared.canonicalForm,
			exampleWords: prepared.exampleWords,
			existingReadings: prepared.existingReadings,
		});
	} catch {
		return {
			status: "Unresolved",
			message: "Could not explain this root right now. Please try again.",
		};
	}
	if (resolved._tag === "Unresolved") {
		return { status: "Unresolved", message: resolved.reason };
	}
	const committed = await ctx.runMutation(
		internal.shadowResolution.commitResolvedMorphemeRoot,
		{
			lemmaJson: JSON.stringify(resolved.lemma),
			emojiDescription: resolved.emojiDescription,
			...(resolved._tag === "New"
				? {
						definition: resolved.definition,
						translations: {
							en: [...resolved.translations.en],
							ru: [...resolved.translations.ru],
						},
					}
				: {}),
		},
	);
	return {
		status: "Resolved",
		readingId: committed.readingId,
		lemmaId: committed.lemmaId,
	};
}

async function resolveTierCLexeme(
	ctx: ShadowPromotionActionCtx,
	visitorId: string,
	prepared: {
		readonly language: SupportedTargetLanguage;
		readonly family: "Lexeme" | "Locution" | "Saying";
		readonly kind: string;
		readonly canonicalForm: string;
		readonly shadowId?: Id<"shadows">;
		readonly contextReadingId?: Id<"readings">;
		readonly contextHint?: string;
		readonly forceNewSense: boolean;
		readonly existingCandidates: readonly {
			readonly lemmaJson: string;
			readonly readings: readonly {
				readonly emojiDescription: string;
				readonly gloss?: string;
			}[];
		}[];
	},
	resolvers: ShadowLookupResolvers,
): Promise<ResolveShadowResult> {
	let resolved: DictionaryLookupResolution<SupportedTargetLanguage>;
	try {
		resolved = await resolvers.dictionaryLookup({
			language: prepared.language,
			family: prepared.family,
			kind: prepared.kind,
			canonicalForm: prepared.canonicalForm,
			...(prepared.contextHint !== undefined
				? { contextHint: prepared.contextHint }
				: {}),
			existingCandidates: prepared.existingCandidates.map(
				(candidate) => ({
					lemma: JSON.parse(
						candidate.lemmaJson,
					) as Dumling.Lemma<SupportedTargetLanguage>,
					readings: candidate.readings.map(
						({ emojiDescription, gloss }) => ({
							emojiDescription,
							...(gloss ? { gloss } : {}),
						}),
					),
				}),
			),
			forceNewReading: prepared.forceNewSense,
		});
	} catch {
		return {
			status: "Unresolved",
			message: "Could not look up this word right now. Please try again.",
		};
	}
	if (resolved._tag === "Unresolved") {
		return { status: "Unresolved", message: resolved.reason };
	}
	const committed = await ctx.runMutation(
		internal.shadowResolution.commitResolvedLexemeShadow,
		{
			visitorId,
			lemmaJson: JSON.stringify(resolved.lemma),
			emojiDescription: resolved.emojiDescription,
			...(prepared.shadowId ? { shadowId: prepared.shadowId } : {}),
			...(prepared.contextReadingId
				? { contextReadingId: prepared.contextReadingId }
				: {}),
			...(prepared.contextHint !== undefined
				? { contextHint: prepared.contextHint }
				: {}),
			explicitBind: Boolean(prepared.contextReadingId),
		},
	);
	return {
		status: "Resolved",
		readingId: committed.readingId,
		lemmaId: committed.lemmaId,
	};
}

function immediateResultForPrepared(
	prepared:
		| {
				readonly tier: "TierA";
				readonly language: string;
				readonly canonicalForm: string;
				readonly family: string;
				readonly kind: string;
				readonly shadowId?: Id<"shadows">;
		  }
		| {
				readonly tier: "AlreadyResolved";
				readonly lemmaId: Id<"lemmas">;
				readonly readingId?: Id<"readings">;
				readonly readingCount: number;
		  }
		| {
				readonly tier: "AlreadyResolvedRoot";
				readonly lemmaId: Id<"lemmas">;
				readonly readingId: Id<"readings">;
		  },
): ResolveShadowResult {
	if (prepared.tier === "TierA") {
		return {
			status: "Redirect",
			target: {
				kind: "Lens",
				lensKind: "hub",
				language: prepared.language,
				canonicalForm: prepared.canonicalForm,
				family: prepared.family,
				formKind: prepared.kind,
				...(prepared.shadowId ? { shadowId: prepared.shadowId } : {}),
			},
		};
	}
	if (prepared.tier === "AlreadyResolved") {
		return {
			status: "Redirect",
			target:
				prepared.readingCount === 1 && prepared.readingId
					? {
							kind: "Reading",
							readingId: prepared.readingId,
							lemmaId: prepared.lemmaId,
						}
					: { kind: "Lemma", lemmaId: prepared.lemmaId },
		};
	}
	return {
		status: "Resolved",
		readingId: prepared.readingId,
		lemmaId: prepared.lemmaId,
	};
}

/**
 * Executes explicit, on-demand Shadow / Root / Compound-escape-hatch lookup
 * (ADR 0050, ADR 0051):
 * - Tier A closed-class morphemes short-circuit `$0` to their Morpheme Hub.
 * - Closed-class Authored Lexemes materialize `$0` via `by_shadow_descriptor`.
 * - Unambiguous already-stored Lexemes/Roots short-circuit `$0` without a model call.
 * - Tier B (`Morpheme/Root`) runs `resolve.morphemeRoot` and commits the Root explanation.
 * - Tier C (`Lexeme`/`Locution`/`Saying`) runs `resolve.dictionaryLookup` and commits a
 *   Citation-mode Reading with zero fake `attestations` / `visitorEncounters`.
 */
export async function runResolveShadowOnDemand(
	ctx: ShadowPromotionActionCtx,
	input: {
		readonly visitorId: string;
		readonly shadowId?: Id<"shadows">;
		readonly lemmaId?: Id<"lemmas">;
		readonly rootDescriptor?: {
			readonly language: string;
			readonly canonicalForm: string;
		};
		readonly contextReadingId?: Id<"readings">;
		readonly forceNewSense?: boolean;
	},
	resolvers: ShadowLookupResolvers = defaultShadowLookupResolvers,
): Promise<ResolveShadowResult> {
	const prepared = await ctx.runQuery(
		internal.shadowResolution.prepareShadowResolution,
		{
			...(input.shadowId ? { shadowId: input.shadowId } : {}),
			...(input.lemmaId ? { lemmaId: input.lemmaId } : {}),
			...(input.rootDescriptor
				? { rootDescriptor: input.rootDescriptor }
				: {}),
			...(input.contextReadingId
				? { contextReadingId: input.contextReadingId }
				: {}),
			...(input.forceNewSense !== undefined
				? { forceNewSense: input.forceNewSense }
				: {}),
		},
	);
	if (!prepared) {
		return {
			status: "Unresolved",
			message: "This entry could not be found.",
		};
	}
	if (
		prepared.tier === "TierA" ||
		prepared.tier === "AlreadyResolved" ||
		prepared.tier === "AlreadyResolvedRoot"
	) {
		return immediateResultForPrepared(prepared);
	}
	if (prepared.tier === "AuthoredReading") {
		const committed = await ctx.runMutation(
			internal.shadowResolution.commitAuthoredShadowReading,
			{
				readingKey: prepared.readingKey,
				...(prepared.shadowId ? { shadowId: prepared.shadowId } : {}),
				...(input.contextReadingId
					? { contextReadingId: input.contextReadingId }
					: {}),
			},
		);
		return committed
			? {
					status: "Resolved",
					readingId: committed.readingId,
					lemmaId: committed.lemmaId,
				}
			: {
					status: "Unresolved",
					message: "Could not materialize the catalog entry.",
				};
	}
	if (!isSupportedTargetLanguage(prepared.language)) {
		return {
			status: "Unavailable",
			message: `On-demand lookup is not enabled for language "${prepared.language}".`,
		};
	}
	if (resolvers.isAvailable && !resolvers.isAvailable()) {
		return {
			status: "Unavailable",
			message: "Dictionary lookup is not enabled in this deployment.",
		};
	}
	const limit = await ctx.runMutation(
		internal.rateLimits.consumeShadowResolution,
		{ visitorId: input.visitorId },
	);
	if (!limit.ok) {
		return { status: "RateLimited", message: limit.message };
	}

	if (prepared.tier === "TierB") {
		return resolveTierBRoot(
			ctx,
			{ ...prepared, language: prepared.language },
			resolvers,
		);
	}
	return resolveTierCLexeme(
		ctx,
		input.visitorId,
		{ ...prepared, language: prepared.language },
		resolvers,
	);
}

/**
 * Public entrypoint for on-demand Shadow Lookup (`Look up [word]`), Root
 * Explanation (`Explain root`), and Compound Sense Escape Hatch (`Look up
 * another meaning`) (ADR 0050, ADR 0051).
 */
export const resolveShadowOnDemand = action({
	args: {
		shadowId: v.optional(v.id("shadows")),
		lemmaId: v.optional(v.id("lemmas")),
		rootDescriptor: v.optional(
			v.object({
				language: v.string(),
				canonicalForm: v.string(),
			}),
		),
		contextReadingId: v.optional(v.id("readings")),
		forceNewSense: v.optional(v.boolean()),
		visitorId: v.optional(v.string()),
	},
	returns: resolveShadowResultValidator,
	handler: async (ctx, args) => {
		const actorId = await requireActionActorId(ctx, args.visitorId);
		return runResolveShadowOnDemand(ctx, {
			visitorId: actorId,
			...(args.shadowId ? { shadowId: args.shadowId } : {}),
			...(args.lemmaId ? { lemmaId: args.lemmaId } : {}),
			...(args.rootDescriptor
				? { rootDescriptor: args.rootDescriptor }
				: {}),
			...(args.contextReadingId
				? { contextReadingId: args.contextReadingId }
				: {}),
			...(args.forceNewSense !== undefined
				? { forceNewSense: args.forceNewSense }
				: {}),
		});
	},
});
