import { v } from "convex/values";
import { isGuideExplainLinkable } from "dumcorpus/grammar-concepts";
import { resolveGuideCopy } from "../shared/guide-matcher";
import {
	internalMutation,
	internalQuery,
	mutation,
	query,
} from "./_generated/server";
import { loadConceptAnnotation } from "./conceptAnnotations";
import {
	requireMutationActorId,
	requireQueryActorId,
	requireSignedInOrAnonymous,
} from "./model/actor";
import { convexAuthoredCatalogPort } from "./model/authoredCatalog";
import { explanationLanguageValidator } from "./model/coreValidators";
import {
	guideMorphemeAccumulatorValidator,
	loadGuideMorphemeAccumulator,
} from "./modules/notes/guideAccumulator";
import {
	countVisitorFacetEncounters,
	loadGuideEncounters,
} from "./modules/notes/guideEncounters";
import {
	loadVisitorExplanationLanguage,
	loadVisitorGuideStatuses,
} from "./modules/notes/guideProjection";
import {
	buildGuideBreadcrumb,
	buildGuideSiblings,
	cloneGuideExampleBase,
	cloneReferenceTable,
	cloneTaxonomy,
	collectChildGuides,
	guideDetailValidator,
	guideStatusValidator,
	guideTaxonomyValidator,
	sumFacetCounts,
} from "./modules/notes/guideValidators";
import {
	matchGuideForSentenceSegment,
	matchGuidesForAttestation,
	matchPhraseGuideId,
} from "./modules/notes/selectionGuideMatch";

export { guideDetailValidator };

/**
 * Loads one full Authored Guide or Grammar Reference Category Hub Sheet in the
 * Visitor's Explanation Language (ADR 0058 + ADR 0060).
 */
export const get = query({
	args: {
		guideId: v.string(),
		visitorId: v.optional(v.string()),
		facetFilter: v.optional(v.string()),
	},
	returns: v.union(v.null(), guideDetailValidator),
	handler: async (ctx, { guideId, visitorId, facetFilter }) => {
		await requireSignedInOrAnonymous(ctx);
		const actorId =
			visitorId !== undefined ||
			(await ctx.auth.getUserIdentity()) !== null
				? await requireQueryActorId(ctx, visitorId)
				: undefined;
		const catalog = convexAuthoredCatalogPort(ctx);
		const [guide, explanationLanguage, stateRow, personalAnnotation] =
			await Promise.all([
				catalog.guideById(guideId),
				loadVisitorExplanationLanguage(ctx, actorId),
				actorId
					? ctx.db
							.query("visitorGuideStates")
							.withIndex("by_visitor_id_and_guide_id", (q) =>
								q
									.eq("visitorId", actorId)
									.eq("guideId", guideId),
							)
							.unique()
					: Promise.resolve(null),
				loadConceptAnnotation(ctx, actorId, guideId),
			]);
		if (!guide) return null;

		const allGuides = await catalog.guidesForLanguage(guide.language);
		const byId = new Map(allGuides.map((item) => [item.id, item] as const));
		const { locale, copy } = resolveGuideCopy(guide, explanationLanguage);

		const childGuides = collectChildGuides(guide, allGuides);
		const childFacetKeys = childGuides.flatMap(
			(child) => child.encounterFacets ?? [],
		);
		const isHub =
			guide.taxonomy?.role === "category" ||
			guide.taxonomy?.role === "group";
		const queryFacets =
			facetFilter !== undefined
				? [facetFilter]
				: (guide.encounterFacets ?? childFacetKeys);

		const [encounters, facetCounts] = await Promise.all([
			loadGuideEncounters(ctx, {
				visitorId: actorId,
				language: guide.language,
				facetKeys: queryFacets,
				balanced: isHub && facetFilter === undefined,
			}),
			countVisitorFacetEncounters(
				ctx,
				actorId,
				guide.language,
				childFacetKeys,
			),
		]);

		const relatedGuides = (guide.relatedGuides ?? []).flatMap((id) => {
			const related = byId.get(id);
			if (!related) return [];
			const resolved = resolveGuideCopy(related, explanationLanguage);
			return [
				{
					guideId: related.id,
					title: resolved.copy.title,
					oneLiner: resolved.copy.oneLiner,
					...(related.level !== undefined
						? { level: related.level }
						: {}),
				},
			];
		});

		const children = childGuides.map((child) => {
			const resolved = resolveGuideCopy(child, explanationLanguage);
			const primaryFacet = child.encounterFacets?.[0];
			return {
				guideId: child.id,
				title: resolved.copy.title,
				oneLiner: resolved.copy.oneLiner,
				...(child.level !== undefined ? { level: child.level } : {}),
				...(child.taxonomy?.nativeTerm !== undefined
					? { nativeTerm: child.taxonomy.nativeTerm }
					: {}),
				...(child.taxonomy?.shortCode !== undefined
					? { shortCode: child.taxonomy.shortCode }
					: {}),
				isSecondary: child.taxonomy?.parentId !== guide.id,
				encounterCount: sumFacetCounts(
					child.encounterFacets,
					facetCounts,
				),
				...(primaryFacet !== undefined
					? { encounterFacet: primaryFacet }
					: {}),
			};
		});

		return {
			guideId: guide.id,
			language: guide.language,
			scope: guide.scope,
			...(guide.level !== undefined ? { level: guide.level } : {}),
			hasAnchors: guide.anchors.length > 0,
			...(guide.taxonomy
				? { taxonomy: cloneTaxonomy(guide.taxonomy) }
				: {}),
			locale,
			title: copy.title,
			oneLiner: copy.oneLiner,
			beats: [...copy.beats],
			...(copy.tables !== undefined
				? { tables: copy.tables.map(cloneReferenceTable) }
				: {}),
			examples: copy.examples.map((ex) => ({
				...cloneGuideExampleBase(ex),
				...(ex.contrast
					? { contrast: cloneGuideExampleBase(ex.contrast) }
					: {}),
			})),
			...(copy.l1Contrast !== undefined
				? { l1Contrast: copy.l1Contrast }
				: {}),
			...(guide.externalLinks !== undefined
				? {
						externalLinks: guide.externalLinks.map((link) => ({
							...link,
						})),
					}
				: {}),
			relatedGuides,
			breadcrumb: buildGuideBreadcrumb(guide, byId, explanationLanguage),
			siblings: buildGuideSiblings(guide, allGuides, explanationLanguage),
			children,
			encounters,
			personalAnnotation,
			status: stateRow?.status ?? ("New" as const),
			seenCount: stateRow?.seenCount ?? 0,
		};
	},
});

/**
 * Loads the live Grammar Guide Pattern Accumulator (ADR 0061) using O(M)
 * parallel zero-join reads over `visitorMorphemeFormations`.
 */
export const getMorphemeAccumulator = query({
	args: {
		guideId: v.string(),
		visitorId: v.optional(v.string()),
	},
	returns: v.union(v.null(), guideMorphemeAccumulatorValidator),
	handler: async (ctx, { guideId, visitorId }) => {
		await requireSignedInOrAnonymous(ctx);
		const actorId =
			visitorId !== undefined ||
			(await ctx.auth.getUserIdentity()) !== null
				? await requireQueryActorId(ctx, visitorId)
				: undefined;
		const catalog = convexAuthoredCatalogPort(ctx);
		const [guide, explanationLanguage] = await Promise.all([
			catalog.guideById(guideId),
			loadVisitorExplanationLanguage(ctx, actorId),
		]);
		if (!guide) return null;
		return loadGuideMorphemeAccumulator(ctx, {
			guide,
			visitorId: actorId,
			explanationLanguage,
		});
	},
});

/** Lists all Authored Guides for a language with taxonomy, mastery status, and Visitor encounter counts. */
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
			level: v.optional(v.string()),
			hasAnchors: v.boolean(),
			taxonomy: v.optional(guideTaxonomyValidator),
			locale: explanationLanguageValidator,
			title: v.string(),
			oneLiner: v.string(),
			encounterCount: v.number(),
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
		const allFacets = guides.flatMap((g) => g.encounterFacets ?? []);
		const [statuses, facetCounts] = await Promise.all([
			loadVisitorGuideStatuses(
				ctx,
				actorId,
				guides.map((g) => g.id),
			),
			countVisitorFacetEncounters(ctx, actorId, language, allFacets),
		]);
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
					...(guide.level !== undefined
						? { level: guide.level }
						: {}),
					hasAnchors: guide.anchors.length > 0,
					...(guide.taxonomy
						? { taxonomy: cloneTaxonomy(guide.taxonomy) }
						: {}),
					locale,
					title: copy.title,
					oneLiner: copy.oneLiner,
					encounterCount: sumFacetCounts(
						guide.encounterFacets,
						facetCounts,
					),
					status: statuses.get(guide.id) ?? ("New" as const),
				};
			})
			.sort(
				(a, b) =>
					(a.taxonomy?.order ?? 999) - (b.taxonomy?.order ?? 999) ||
					a.guideId.localeCompare(b.guideId),
			);
	},
});

/**
 * Records that the Visitor saw a proactive anchored Guide cue (ADR 0058 / ADR 0060).
 * Strictly gated on `guide.anchors.length > 0`.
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
		const guide = await convexAuthoredCatalogPort(ctx).guideById(guideId);
		if (!guide || guide.anchors.length === 0) {
			return { status: "Seen" as const, seenCount: 0 };
		}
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

/** Reopens a previously dismissed Guide so its proactive cues surface again. */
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

/** Curated Guide lookup for Cmd-click Explainer on a Reader Segment (ADR 0058). */
export const forSentenceSegment = query({
	args: {
		sentenceId: v.string(),
		segmentIndex: v.number(),
		visitorId: v.optional(v.string()),
	},
	returns: v.union(v.null(), v.object({ guideId: v.string() })),
	handler: async (
		ctx,
		{ sentenceId: rawSentenceId, segmentIndex, visitorId },
	) => {
		await requireSignedInOrAnonymous(ctx);
		const sentenceId = ctx.db.normalizeId("sentences", rawSentenceId);
		if (!sentenceId) return null;
		const sentence = await ctx.db.get(sentenceId);
		if (!sentence) return null;
		const scroll = await ctx.db.get(sentence.scrollId);
		const language =
			sentence.language && sentence.language !== "other"
				? sentence.language
				: (scroll?.language ?? "de");
		const actorId =
			visitorId !== undefined ||
			(await ctx.auth.getUserIdentity()) !== null
				? await requireQueryActorId(ctx, visitorId)
				: undefined;
		const explanationLanguage = await loadVisitorExplanationLanguage(
			ctx,
			actorId,
		);
		const guideId = await matchGuideForSentenceSegment(ctx, {
			sentenceId,
			segmentIndex,
			language,
			explanationLanguage,
			visitorId: actorId,
		});
		return guideId ? { guideId } : null;
	},
});

/**
 * Prepares Tier-2b `explain.usage`: explanationLanguage, filtered catalog
 * summaries (excluding Category/Group hubs and 0-beat stubs per ADR 0060), and
 * dismissed matching Guide IDs.
 */
export const loadUsageExplainContext = internalQuery({
	args: {
		visitorId: v.string(),
		language: v.string(),
		surfacePattern: v.string(),
		attestationId: v.optional(v.string()),
	},
	returns: v.object({
		explanationLanguage: explanationLanguageValidator,
		dismissedMatchingGuideIds: v.array(v.string()),
		catalogGuides: v.array(
			v.object({
				guideId: v.string(),
				title: v.string(),
				oneLiner: v.string(),
			}),
		),
	}),
	handler: async (
		ctx,
		{ visitorId, language, surfacePattern, attestationId: rawAttId },
	) => {
		const catalog = convexAuthoredCatalogPort(ctx);
		const [explanationLanguage, allGuides] = await Promise.all([
			loadVisitorExplanationLanguage(ctx, visitorId),
			catalog.guidesForLanguage(language),
		]);
		const catalogGuides = allGuides
			.filter(isGuideExplainLinkable)
			.map((guide) => {
				const { copy } = resolveGuideCopy(guide, explanationLanguage);
				return {
					guideId: guide.id,
					title: copy.title,
					oneLiner: copy.oneLiner,
				};
			});

		const dismissedIds = new Set<string>();
		const attestationId = rawAttId
			? ctx.db.normalizeId("attestations", rawAttId)
			: null;
		if (attestationId) {
			const matched = await matchGuidesForAttestation(
				ctx,
				attestationId,
				explanationLanguage,
				visitorId,
			);
			for (const id of matched.dismissedGuideIds) dismissedIds.add(id);
		} else {
			const phraseId = matchPhraseGuideId(language, surfacePattern);
			if (phraseId) {
				const statuses = await loadVisitorGuideStatuses(
					ctx,
					visitorId,
					[phraseId],
				);
				if (statuses.get(phraseId) === "Dismissed") {
					dismissedIds.add(phraseId);
				}
			}
		}

		return {
			explanationLanguage,
			dismissedMatchingGuideIds: [...dismissedIds],
			catalogGuides,
		};
	},
});

/** Logs demand telemetry for Tier-2b `explain.usage` to guide future Guide authoring (ADR 0058). */
export const recordDemandSignal = internalMutation({
	args: {
		language: v.string(),
		routeKey: v.optional(v.string()),
		canonicalForm: v.optional(v.string()),
		surfacePattern: v.string(),
		explanationLanguage: explanationLanguageValidator,
		hitGuideId: v.optional(v.string()),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		await ctx.db.insert("explanationDemandSignals", {
			language: args.language,
			...(args.routeKey ? { routeKey: args.routeKey } : {}),
			...(args.canonicalForm
				? { canonicalForm: args.canonicalForm }
				: {}),
			surfacePattern: args.surfacePattern,
			explanationLanguage: args.explanationLanguage,
			...(args.hitGuideId ? { hitGuideId: args.hitGuideId } : {}),
			createdAt: Date.now(),
		});
		return null;
	},
});
