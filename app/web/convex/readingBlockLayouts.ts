import { v } from "convex/values";
import {
	assertReadingBlockOrder,
	assertReadingBlockSupported,
	DEFAULT_READING_LANGUAGE_LAYOUTS,
	type ReadingBlockKind,
	type ReadingBlockRoute,
	reconcileReadingBlockLayout,
	type SerializedReadingBlockLayout,
} from "../shared/reading-block-layout";
import type { SupportedTargetLanguage } from "../shared/supported-target-language";
import type { Doc } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { requireMutationActorId, requireQueryActorId } from "./model/actor";
import {
	readingBlockKindValidator,
	readingBlockLayoutValidator,
	readingBlockRouteValidator,
	supportedTargetLanguageValidator,
} from "./model/coreValidators";

type LayoutCtx = QueryCtx | MutationCtx;
const MAX_FAMILY_KIND_LAYOUTS_PER_LANGUAGE = 128;

type MutableReadingBlockLayout = {
	order: ReadingBlockKind[];
	hidden: ReadingBlockKind[];
};

function availableLanguageBlocks(
	targetLanguage: SupportedTargetLanguage,
): readonly ReadingBlockKind[] {
	return DEFAULT_READING_LANGUAGE_LAYOUTS[targetLanguage].order;
}

function defaultLanguageLayout(
	targetLanguage: SupportedTargetLanguage,
): MutableReadingBlockLayout {
	return reconcileReadingBlockLayout(
		DEFAULT_READING_LANGUAGE_LAYOUTS[targetLanguage],
		availableLanguageBlocks(targetLanguage),
	);
}

function setBlockVisibility(
	layout: SerializedReadingBlockLayout,
	blockKind: ReadingBlockKind,
	visible: boolean,
): MutableReadingBlockLayout {
	const hidden = visible
		? layout.hidden.filter((candidate) => candidate !== blockKind)
		: layout.hidden.includes(blockKind)
			? [...layout.hidden]
			: [...layout.hidden, blockKind];
	return { order: [...layout.order], hidden };
}

async function findLanguageLayout(
	ctx: LayoutCtx,
	visitorId: string,
	targetLanguage: SupportedTargetLanguage,
) {
	return await ctx.db
		.query("readingLanguageLayouts")
		.withIndex("by_visitor_id_and_target_language", (q) =>
			q.eq("visitorId", visitorId).eq("targetLanguage", targetLanguage),
		)
		.unique();
}

async function loadLanguageLayoutRecord(
	ctx: LayoutCtx,
	visitorId: string,
	targetLanguage: SupportedTargetLanguage,
) {
	const existing = await findLanguageLayout(ctx, visitorId, targetLanguage);
	const layout = existing
		? reconcileReadingBlockLayout(
				existing,
				availableLanguageBlocks(targetLanguage),
			)
		: defaultLanguageLayout(targetLanguage);
	return { existing, layout };
}

async function findFamilyKindLayout(
	ctx: LayoutCtx,
	visitorId: string,
	route: ReadingBlockRoute,
) {
	return await ctx.db
		.query("readingFamilyKindLayouts")
		.withIndex(
			"by_visitor_id_and_target_language_and_family_and_kind",
			(q) =>
				q
					.eq("visitorId", visitorId)
					.eq("targetLanguage", route.targetLanguage)
					.eq("family", route.family)
					.eq("kind", route.kind),
		)
		.unique();
}

async function loadFamilyKindLayoutRecord(
	ctx: LayoutCtx,
	visitorId: string,
	route: ReadingBlockRoute,
) {
	const existing = await findFamilyKindLayout(ctx, visitorId, route);
	const preferred = availableLanguageBlocks(route.targetLanguage);
	const layout = existing
		? reconcileReadingBlockLayout(existing, existing.order, preferred)
		: (await loadLanguageLayoutRecord(ctx, visitorId, route.targetLanguage))
				.layout;
	return { existing, layout };
}

async function loadStoredFamilyKindLayouts(
	ctx: MutationCtx,
	visitorId: string,
	targetLanguage: SupportedTargetLanguage,
) {
	const layouts = await ctx.db
		.query("readingFamilyKindLayouts")
		.withIndex(
			"by_visitor_id_and_target_language_and_family_and_kind",
			(q) =>
				q
					.eq("visitorId", visitorId)
					.eq("targetLanguage", targetLanguage),
		)
		.take(MAX_FAMILY_KIND_LAYOUTS_PER_LANGUAGE + 1);
	if (layouts.length > MAX_FAMILY_KIND_LAYOUTS_PER_LANGUAGE) {
		throw new Error(
			`A Visitor may keep at most ${MAX_FAMILY_KIND_LAYOUTS_PER_LANGUAGE} Reading layouts per language.`,
		);
	}
	return layouts;
}

async function saveLanguageLayout(
	ctx: MutationCtx,
	existing: Doc<"readingLanguageLayouts"> | null,
	visitorId: string,
	targetLanguage: SupportedTargetLanguage,
	layout: MutableReadingBlockLayout,
	updatedAt: number,
): Promise<void> {
	const value = {
		visitorId,
		targetLanguage,
		order: layout.order,
		hidden: layout.hidden,
		updatedAt,
	};
	if (existing) await ctx.db.replace(existing._id, value);
	else await ctx.db.insert("readingLanguageLayouts", value);
}

async function saveFamilyKindLayout(
	ctx: MutationCtx,
	existing: Doc<"readingFamilyKindLayouts"> | null,
	visitorId: string,
	route: ReadingBlockRoute,
	layout: MutableReadingBlockLayout,
	updatedAt: number,
): Promise<void> {
	const value = {
		visitorId,
		targetLanguage: route.targetLanguage,
		family: route.family,
		kind: route.kind,
		order: layout.order,
		hidden: layout.hidden,
		updatedAt,
	};
	if (existing) await ctx.db.replace(existing._id, value);
	else await ctx.db.insert("readingFamilyKindLayouts", value);
}

export const getLanguage = query({
	args: {
		visitorId: v.optional(v.string()),
		targetLanguage: supportedTargetLanguageValidator,
	},
	returns: readingBlockLayoutValidator,
	handler: async (ctx, { visitorId: rawVisitorId, targetLanguage }) => {
		const visitorId = await requireQueryActorId(ctx, rawVisitorId);
		return (await loadLanguageLayoutRecord(ctx, visitorId, targetLanguage))
			.layout;
	},
});

export const getFamilyKind = query({
	args: {
		visitorId: v.optional(v.string()),
		route: readingBlockRouteValidator,
	},
	returns: readingBlockLayoutValidator,
	handler: async (ctx, { visitorId: rawVisitorId, route }) => {
		const visitorId = await requireQueryActorId(ctx, rawVisitorId);
		return (await loadFamilyKindLayoutRecord(ctx, visitorId, route)).layout;
	},
});

export const setLanguageBlockOrder = mutation({
	args: {
		visitorId: v.optional(v.string()),
		targetLanguage: supportedTargetLanguageValidator,
		order: v.array(readingBlockKindValidator),
	},
	returns: readingBlockLayoutValidator,
	handler: async (
		ctx,
		{ visitorId: rawVisitorId, targetLanguage, order },
	) => {
		const visitorId = await requireMutationActorId(ctx, rawVisitorId);
		assertReadingBlockOrder(order, availableLanguageBlocks(targetLanguage));
		const [{ existing, layout: currentLanguage }, familyKindLayouts] =
			await Promise.all([
				loadLanguageLayoutRecord(ctx, visitorId, targetLanguage),
				loadStoredFamilyKindLayouts(ctx, visitorId, targetLanguage),
			]);
		const nextLanguage: MutableReadingBlockLayout = {
			order: [...order],
			hidden: currentLanguage.hidden,
		};
		const updatedAt = Date.now();
		await Promise.all([
			saveLanguageLayout(
				ctx,
				existing,
				visitorId,
				targetLanguage,
				nextLanguage,
				updatedAt,
			),
			...familyKindLayouts.map((current) =>
				ctx.db.patch(current._id, {
					order: nextLanguage.order,
					updatedAt,
				}),
			),
		]);
		return nextLanguage;
	},
});

export const setLanguageBlockVisibility = mutation({
	args: {
		visitorId: v.optional(v.string()),
		targetLanguage: supportedTargetLanguageValidator,
		blockKind: readingBlockKindValidator,
		visible: v.boolean(),
	},
	returns: readingBlockLayoutValidator,
	handler: async (
		ctx,
		{ visitorId: rawVisitorId, targetLanguage, blockKind, visible },
	) => {
		const visitorId = await requireMutationActorId(ctx, rawVisitorId);
		const available = availableLanguageBlocks(targetLanguage);
		assertReadingBlockSupported(blockKind, available);
		const [{ existing, layout: currentLanguage }, familyKindLayouts] =
			await Promise.all([
				loadLanguageLayoutRecord(ctx, visitorId, targetLanguage),
				loadStoredFamilyKindLayouts(ctx, visitorId, targetLanguage),
			]);
		const nextLanguage = setBlockVisibility(
			currentLanguage,
			blockKind,
			visible,
		);
		const updatedAt = Date.now();
		await Promise.all([
			saveLanguageLayout(
				ctx,
				existing,
				visitorId,
				targetLanguage,
				nextLanguage,
				updatedAt,
			),
			...familyKindLayouts.map((current) => {
				const nextRoute = setBlockVisibility(
					current,
					blockKind,
					visible,
				);
				return ctx.db.patch(current._id, {
					hidden: nextRoute.hidden,
					updatedAt,
				});
			}),
		]);
		return nextLanguage;
	},
});

export const setFamilyKindBlockOrder = mutation({
	args: {
		visitorId: v.optional(v.string()),
		route: readingBlockRouteValidator,
		order: v.array(readingBlockKindValidator),
	},
	returns: readingBlockLayoutValidator,
	handler: async (ctx, { visitorId: rawVisitorId, route, order }) => {
		const visitorId = await requireMutationActorId(ctx, rawVisitorId);
		assertReadingBlockOrder(
			order,
			availableLanguageBlocks(route.targetLanguage),
		);
		const { existing, layout: current } = await loadFamilyKindLayoutRecord(
			ctx,
			visitorId,
			route,
		);
		const next: MutableReadingBlockLayout = {
			order: [...order],
			hidden: current.hidden,
		};
		await saveFamilyKindLayout(
			ctx,
			existing,
			visitorId,
			route,
			next,
			Date.now(),
		);
		return next;
	},
});

export const setFamilyKindBlockVisibility = mutation({
	args: {
		visitorId: v.optional(v.string()),
		route: readingBlockRouteValidator,
		blockKind: readingBlockKindValidator,
		visible: v.boolean(),
	},
	returns: readingBlockLayoutValidator,
	handler: async (
		ctx,
		{ visitorId: rawVisitorId, route, blockKind, visible },
	) => {
		const visitorId = await requireMutationActorId(ctx, rawVisitorId);
		assertReadingBlockSupported(
			blockKind,
			availableLanguageBlocks(route.targetLanguage),
		);
		const { existing, layout: current } = await loadFamilyKindLayoutRecord(
			ctx,
			visitorId,
			route,
		);
		const next = setBlockVisibility(current, blockKind, visible);
		await saveFamilyKindLayout(
			ctx,
			existing,
			visitorId,
			route,
			next,
			Date.now(),
		);
		return next;
	},
});
