import { v } from "convex/values";
import type * as Dumrel from "dumrel/types";
import { matchGuides, resolveGuideCopy } from "../../../shared/guide-matcher";
import { extractGuideTriggerKeys } from "../../../shared/guide-triggers";
import type {
	CompiledAuthoredGuide,
	GuideCandidateInput,
	GuideTriggerRow,
	ProjectedGuideCue,
	ProjectedUsageTip,
	VisitorGuideStateStatus,
} from "../../../shared/guide-types";
import { resolveExplanationLanguage } from "../../../shared/knowledge-preferences";
import type { QueryCtx } from "../../_generated/server";
import { loadKnowledgeSettings } from "../../knowledgeSettings";
import { convexAuthoredCatalogPort } from "../../model/authoredCatalog";
import { explanationLanguageValidator } from "../../model/coreValidators";

export const projectedGuideCueValidator = v.object({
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
	title: v.string(),
	oneLiner: v.string(),
	locale: explanationLanguageValidator,
	surfaceOnFront: v.boolean(),
	status: v.union(
		v.literal("New"),
		v.literal("Seen"),
		v.literal("Dismissed"),
		v.literal("Reopened"),
	),
});

export const projectedUsageTipValidator = v.object({
	tip: v.string(),
	locale: explanationLanguageValidator,
	seeGuideId: v.optional(v.string()),
	seeGuideTitle: v.optional(v.string()),
	seeGuideSubtitle: v.optional(v.string()),
});

export async function loadVisitorExplanationLanguage(
	ctx: QueryCtx,
	visitorId: string | undefined,
): Promise<Dumrel.TranslationLanguage> {
	if (!visitorId) return "en";
	const settings = await loadKnowledgeSettings(ctx, visitorId);
	return resolveExplanationLanguage(settings);
}

export async function loadVisitorGuideStatuses(
	ctx: QueryCtx,
	visitorId: string | undefined,
	guideIds: readonly string[],
): Promise<ReadonlyMap<string, VisitorGuideStateStatus>> {
	if (!visitorId || guideIds.length === 0) return new Map();
	const uniqueIds = [...new Set(guideIds)];
	const rows = await Promise.all(
		uniqueIds.map((guideId) =>
			ctx.db
				.query("visitorGuideStates")
				.withIndex("by_visitor_id_and_guide_id", (q) =>
					q.eq("visitorId", visitorId).eq("guideId", guideId),
				)
				.unique(),
		),
	);
	const out = new Map<string, VisitorGuideStateStatus>();
	for (const row of rows) {
		if (row) out.set(row.guideId, row.status);
	}
	return out;
}

/**
 * Projects ranked Authored Guide cues for a Note (Reading, Surface,
 * Attestation, or Lemma) using indexed `authoredCatalogGuideTriggers` lookups
 * and the isolate-safe `<5 KB` matcher (ADR 0058).
 */
export async function loadProjectedGuides(
	ctx: QueryCtx,
	input: GuideCandidateInput,
	visitorId: string | undefined,
): Promise<readonly ProjectedGuideCue[]> {
	const catalog = convexAuthoredCatalogPort(ctx);
	const triggerKeys = extractGuideTriggerKeys(input);
	if (triggerKeys.length === 0) return [];

	const triggerBuckets = await Promise.all(
		triggerKeys.map((key) => catalog.guideTriggersByKey(key)),
	);
	const candidateTriggers: GuideTriggerRow[] = triggerBuckets.flat();
	if (candidateTriggers.length === 0) return [];

	// Also fetch guides transitively referenced in `supersedes` so DAG suppression works.
	const initialIds = [...new Set(candidateTriggers.map((t) => t.guideId))];
	const loaded = await Promise.all(
		initialIds.map((id) => catalog.guideById(id)),
	);
	const guidesById = new Map<string, CompiledAuthoredGuide>();
	for (const guide of loaded) {
		if (guide) guidesById.set(guide.id, guide);
	}

	const matched = matchGuides(input, candidateTriggers, guidesById);
	if (matched.length === 0) return [];

	const statuses = await loadVisitorGuideStatuses(
		ctx,
		visitorId,
		matched.map((entry) => entry.guide.id),
	);

	return matched.map((entry): ProjectedGuideCue => {
		const { locale, copy } = resolveGuideCopy(
			entry.guide,
			input.explanationLanguage,
		);
		return {
			guideId: entry.guide.id,
			language: entry.guide.language,
			scope: entry.guide.scope,
			level: entry.guide.level ?? "A1",
			title: copy.title,
			oneLiner: copy.oneLiner,
			locale,
			surfaceOnFront: entry.surfaceOnFront,
			status: statuses.get(entry.guide.id) ?? "New",
		};
	});
}

function deriveSeeGuideLabels(copy: {
	readonly title: string;
	readonly chipLabel?: string;
}): {
	readonly seeGuideTitle: string;
	readonly seeGuideSubtitle?: string;
} {
	const parenMatch = copy.title.match(/^(.*?)\s*\(([^)]+)\)\s*$/u);
	if (copy.chipLabel) {
		const subtitle =
			parenMatch?.[2] && !copy.chipLabel.includes("(")
				? parenMatch[2].trim()
				: undefined;
		return {
			seeGuideTitle: copy.chipLabel,
			...(subtitle ? { seeGuideSubtitle: subtitle } : {}),
		};
	}
	if (parenMatch?.[1] && parenMatch[2]) {
		return {
			seeGuideTitle: parenMatch[1].trim(),
			seeGuideSubtitle: parenMatch[2].trim(),
		};
	}
	return { seeGuideTitle: copy.title };
}

/**
 * Projects Layer-2a closed-class `usageTip` + optional `seeGuideId` (and
 * localized Guide label/subtitle for Editorial Index Card utility strips) for
 * a reviewed `AuthoredMember` Reading in the learner's Explanation Language.
 */
export async function loadReadingUsageTip(
	ctx: QueryCtx,
	readingKey: string,
	explanationLanguage: Dumrel.TranslationLanguage,
): Promise<ProjectedUsageTip | undefined> {
	const catalog = convexAuthoredCatalogPort(ctx);
	const authored = await catalog.authoredReadingByKey?.(readingKey);
	if (!authored?.usageTip) return undefined;
	const localized = authored.usageTip[explanationLanguage];
	const tip = localized ?? authored.usageTip.en;
	if (!tip) return undefined;
	const linkedGuide = authored.seeGuideId
		? await catalog.guideById(authored.seeGuideId)
		: null;
	const seeGuideLabels = linkedGuide
		? deriveSeeGuideLabels(
				resolveGuideCopy(linkedGuide, explanationLanguage).copy,
			)
		: undefined;
	return {
		tip,
		locale: localized ? explanationLanguage : "en",
		...(authored.seeGuideId ? { seeGuideId: authored.seeGuideId } : {}),
		...(seeGuideLabels ?? {}),
	};
}
