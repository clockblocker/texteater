import { v } from "convex/values";
import { resolveGuideCopy } from "../shared/guide-matcher";
import type { GuideExample } from "../shared/guide-types";
import { mutation, query } from "./_generated/server";
import {
	requireMutationActorId,
	requireQueryActorId,
	requireSignedInOrAnonymous,
} from "./model/actor";
import { convexAuthoredCatalogPort } from "./model/authoredCatalog";
import { explanationLanguageValidator } from "./model/coreValidators";
import {
	loadVisitorExplanationLanguage,
	loadVisitorGuideStatuses,
} from "./modules/notes/guideProjection";

const highlightRoleValidator = v.union(
	v.literal("trigger"),
	v.literal("effect"),
	v.literal("contrast"),
);

const exampleSegmentValidator = v.object({
	text: v.string(),
	reading: v.optional(v.string()),
	readingMark: v.optional(
		v.object({
			start: v.number(),
			end: v.number(),
			role: highlightRoleValidator,
		}),
	),
	role: v.optional(highlightRoleValidator),
});

const morphHintValidator = v.union(
	v.object({
		kind: v.literal("root"),
		root: v.string(),
		pattern: v.optional(v.string()),
	}),
	v.object({
		kind: v.literal("decomp"),
		expr: v.string(),
	}),
);

const exampleTokenValidator = v.object({
	text: v.string(),
	role: v.optional(highlightRoleValidator),
	segments: v.optional(v.array(exampleSegmentValidator)),
	morphHint: v.optional(morphHintValidator),
	pitch: v.optional(v.string()),
});

const baseGuideExampleFields = {
	tokens: v.array(exampleTokenValidator),
	plainTarget: v.optional(v.string()),
	translit: v.optional(v.string()),
	literal: v.optional(v.string()),
	gloss: v.string(),
	variety: v.optional(v.string()),
	ungrammatical: v.optional(v.literal(true)),
};

const guideExampleValidator = v.object({
	...baseGuideExampleFields,
	contrast: v.optional(v.object(baseGuideExampleFields)),
});

const guideBeatValidator = v.object({
	heading: v.string(),
	body: v.string(),
});

const guideStatusValidator = v.union(
	v.literal("New"),
	v.literal("Seen"),
	v.literal("Dismissed"),
	v.literal("Reopened"),
);

const relatedGuideSummaryValidator = v.object({
	guideId: v.string(),
	title: v.string(),
	oneLiner: v.string(),
	level: v.string(),
});

export const guideDetailValidator = v.object({
	guideId: v.string(),
	language: v.string(),
	scope: v.union(
		v.literal("LexicalUsage"),
		v.literal("Grammar"),
		v.literal("Orthography"),
		v.literal("Contrast"),
	),
	level: v.union(
		v.literal("A1"),
		v.literal("A2"),
		v.literal("B1"),
		v.literal("B2"),
		v.literal("C1"),
	),
	locale: explanationLanguageValidator,
	title: v.string(),
	oneLiner: v.string(),
	beats: v.array(guideBeatValidator),
	examples: v.array(guideExampleValidator),
	l1Contrast: v.optional(v.string()),
	relatedGuides: v.array(relatedGuideSummaryValidator),
	status: guideStatusValidator,
	seenCount: v.number(),
});

function cloneGuideExampleBase(ex: Omit<GuideExample, "contrast">) {
	return {
		tokens: ex.tokens.map((t) => ({
			text: t.text,
			...(t.role !== undefined ? { role: t.role } : {}),
			...(t.segments
				? { segments: t.segments.map((s) => ({ ...s })) }
				: {}),
			...(t.morphHint ? { morphHint: { ...t.morphHint } } : {}),
			...(t.pitch !== undefined ? { pitch: t.pitch } : {}),
		})),
		...(ex.plainTarget !== undefined
			? { plainTarget: ex.plainTarget }
			: {}),
		...(ex.translit !== undefined ? { translit: ex.translit } : {}),
		...(ex.literal !== undefined ? { literal: ex.literal } : {}),
		gloss: ex.gloss,
		...(ex.variety !== undefined ? { variety: ex.variety } : {}),
		...(ex.ungrammatical ? { ungrammatical: true as const } : {}),
	};
}

/** Loads one full Authored Guide Sheet in the Visitor's Explanation Language. */
export const get = query({
	args: {
		guideId: v.string(),
		visitorId: v.optional(v.string()),
	},
	returns: v.union(v.null(), guideDetailValidator),
	handler: async (ctx, { guideId, visitorId }) => {
		await requireSignedInOrAnonymous(ctx);
		const actorId =
			visitorId !== undefined ||
			(await ctx.auth.getUserIdentity()) !== null
				? await requireQueryActorId(ctx, visitorId)
				: undefined;
		const catalog = convexAuthoredCatalogPort(ctx);
		const [guide, explanationLanguage, stateRow] = await Promise.all([
			catalog.guideById(guideId),
			loadVisitorExplanationLanguage(ctx, actorId),
			actorId
				? ctx.db
						.query("visitorGuideStates")
						.withIndex("by_visitor_id_and_guide_id", (q) =>
							q.eq("visitorId", actorId).eq("guideId", guideId),
						)
						.unique()
				: Promise.resolve(null),
		]);
		if (!guide) return null;

		const { locale, copy } = resolveGuideCopy(guide, explanationLanguage);
		const relatedLoaded = await Promise.all(
			(guide.relatedGuides ?? []).map((id) => catalog.guideById(id)),
		);
		const relatedGuides = relatedLoaded.flatMap((related) => {
			if (!related) return [];
			const resolved = resolveGuideCopy(related, explanationLanguage);
			return [
				{
					guideId: related.id,
					title: resolved.copy.title,
					oneLiner: resolved.copy.oneLiner,
					level: related.level,
				},
			];
		});

		return {
			guideId: guide.id,
			language: guide.language,
			scope: guide.scope,
			level: guide.level,
			locale,
			title: copy.title,
			oneLiner: copy.oneLiner,
			beats: [...copy.beats],
			examples: copy.examples.map((ex) => ({
				...cloneGuideExampleBase(ex),
				...(ex.contrast
					? { contrast: cloneGuideExampleBase(ex.contrast) }
					: {}),
			})),
			...(copy.l1Contrast !== undefined
				? { l1Contrast: copy.l1Contrast }
				: {}),
			relatedGuides,
			status: stateRow?.status ?? ("New" as const),
			seenCount: stateRow?.seenCount ?? 0,
		};
	},
});

/** Lists all Authored Guides for a language with the Visitor's mastery status. */
export const listForLanguage = query({
	args: {
		language: v.string(),
		visitorId: v.optional(v.string()),
	},
	returns: v.array(
		v.object({
			guideId: v.string(),
			language: v.string(),
			scope: v.string(),
			level: v.string(),
			locale: explanationLanguageValidator,
			title: v.string(),
			oneLiner: v.string(),
			status: guideStatusValidator,
		}),
	),
	handler: async (ctx, { language, visitorId }) => {
		await requireSignedInOrAnonymous(ctx);
		const actorId =
			visitorId !== undefined ||
			(await ctx.auth.getUserIdentity()) !== null
				? await requireQueryActorId(ctx, visitorId)
				: undefined;
		const catalog = convexAuthoredCatalogPort(ctx);
		const [guides, explanationLanguage] = await Promise.all([
			catalog.guidesForLanguage(language),
			loadVisitorExplanationLanguage(ctx, actorId),
		]);
		const statuses = await loadVisitorGuideStatuses(
			ctx,
			actorId,
			guides.map((g) => g.id),
		);
		return guides
			.map((guide) => {
				const { locale, copy } = resolveGuideCopy(
					guide,
					explanationLanguage,
				);
				return {
					guideId: guide.id,
					language: guide.language,
					scope: guide.scope,
					level: guide.level,
					locale,
					title: copy.title,
					oneLiner: copy.oneLiner,
					status: statuses.get(guide.id) ?? ("New" as const),
				};
			})
			.sort((a, b) => a.guideId.localeCompare(b.guideId));
	},
});

/**
 * Records that the Visitor saw a Guide cue. Same-Scroll-Burn-proof (ADR 0058):
 * repeated clicks in the same Scroll do not increment `seenCount`, and an
 * already `Dismissed` Guide is never downgraded to `Seen`.
 */
export const recordSeen = mutation({
	args: {
		guideId: v.string(),
		scrollId: v.optional(v.id("scrolls")),
		visitorId: v.optional(v.string()),
	},
	returns: v.object({
		status: v.union(
			v.literal("Seen"),
			v.literal("Dismissed"),
			v.literal("Reopened"),
		),
		seenCount: v.number(),
	}),
	handler: async (ctx, { guideId, scrollId, visitorId }) => {
		const actorId = await requireMutationActorId(ctx, visitorId);
		const now = Date.now();
		const existing = await ctx.db
			.query("visitorGuideStates")
			.withIndex("by_visitor_id_and_guide_id", (q) =>
				q.eq("visitorId", actorId).eq("guideId", guideId),
			)
			.unique();
		if (!existing) {
			await ctx.db.insert("visitorGuideStates", {
				visitorId: actorId,
				guideId,
				status: "Seen",
				seenCount: 1,
				firstSeenAt: now,
				lastSeenAt: now,
				...(scrollId ? { lastSeenScrollId: scrollId } : {}),
			});
			return { status: "Seen" as const, seenCount: 1 };
		}
		if (existing.status === "Dismissed") {
			return {
				status: "Dismissed" as const,
				seenCount: existing.seenCount,
			};
		}
		const sameScroll =
			scrollId !== undefined && existing.lastSeenScrollId === scrollId;
		const nextCount = sameScroll
			? existing.seenCount
			: existing.seenCount + 1;
		await ctx.db.patch(existing._id, {
			seenCount: nextCount,
			lastSeenAt: now,
			...(scrollId ? { lastSeenScrollId: scrollId } : {}),
		});
		return { status: existing.status, seenCount: nextCount };
	},
});

/** Explicit learner mastery toggle ("Got it ✓", ADR 0058). */
export const dismiss = mutation({
	args: {
		guideId: v.string(),
		visitorId: v.optional(v.string()),
	},
	returns: v.null(),
	handler: async (ctx, { guideId, visitorId }) => {
		const actorId = await requireMutationActorId(ctx, visitorId);
		const now = Date.now();
		const existing = await ctx.db
			.query("visitorGuideStates")
			.withIndex("by_visitor_id_and_guide_id", (q) =>
				q.eq("visitorId", actorId).eq("guideId", guideId),
			)
			.unique();
		if (existing) {
			await ctx.db.patch(existing._id, {
				status: "Dismissed",
				dismissedAt: now,
				lastSeenAt: now,
			});
		} else {
			await ctx.db.insert("visitorGuideStates", {
				visitorId: actorId,
				guideId,
				status: "Dismissed",
				seenCount: 1,
				firstSeenAt: now,
				lastSeenAt: now,
				dismissedAt: now,
			});
		}
		return null;
	},
});

/** Reopens a previously dismissed Guide so its cues surface again. */
export const reopen = mutation({
	args: {
		guideId: v.string(),
		visitorId: v.optional(v.string()),
	},
	returns: v.null(),
	handler: async (ctx, { guideId, visitorId }) => {
		const actorId = await requireMutationActorId(ctx, visitorId);
		const now = Date.now();
		const existing = await ctx.db
			.query("visitorGuideStates")
			.withIndex("by_visitor_id_and_guide_id", (q) =>
				q.eq("visitorId", actorId).eq("guideId", guideId),
			)
			.unique();
		if (existing) {
			await ctx.db.patch(existing._id, {
				status: "Reopened",
				lastSeenAt: now,
			});
		} else {
			await ctx.db.insert("visitorGuideStates", {
				visitorId: actorId,
				guideId,
				status: "Reopened",
				seenCount: 1,
				firstSeenAt: now,
				lastSeenAt: now,
			});
		}
		return null;
	},
});
