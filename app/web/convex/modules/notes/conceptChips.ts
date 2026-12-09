import { v } from "convex/values";
import {
	type GrammarConceptChip,
	type GrammarConceptInput,
	projectSurfaceAnchorStrip,
	resolveGrammarConcepts,
} from "dumcorpus/grammar-concepts";
import { germanAdpositionEntry } from "dumcorpus/runtime";
import type * as Dumrel from "dumrel/types";
import { resolveGuideCopy } from "../../../shared/guide-matcher";
import type { ProjectedConceptChip } from "../../../shared/guide-types";
import { SCROLL_TARGET_LANGUAGE } from "../../../shared/supported-target-language";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { convexAuthoredCatalogPort } from "../../model/authoredCatalog";
import { loadCompleteOccurrenceMembers } from "../../model/occurrenceAttestations";
import { projectSentenceViewBatch } from "../scroll/sentenceView";
import {
	assembleOccurrenceSource,
	occurrenceSourceFields,
	projectSourceOrigin,
} from "./sourceContext";

export const projectedConceptChipValidator = v.object({
	guideId: v.string(),
	title: v.string(),
	shortLabel: v.string(),
	reason: v.string(),
	nativeTerm: v.optional(v.string()),
});

export const surfaceAnchorStripValidator = v.object({
	baseForm: v.string(),
	currentForm: v.string(),
	stemDiff: v.optional(
		v.object({
			stem: v.string(),
			ending: v.string(),
		}),
	),
	isStemChange: v.optional(v.boolean()),
	siblingSurfaces: v.optional(
		v.array(
			v.object({
				surfaceKey: v.string(),
				normalizedSurface: v.string(),
				summary: v.optional(v.string()),
			}),
		),
	),
});

export const surfaceSourceContextItemValidator = v.object({
	attestationId: v.id("attestations"),
	...occurrenceSourceFields,
	memberTexts: v.array(v.string()),
});

function conciseConceptLabel(
	title: string,
	shortCode: string | undefined,
	nativeTerm: string | undefined,
): string {
	if (shortCode) return shortCode;
	// Strip trailing parentheticals from titles like "Accusative (Akkusativ)" for compact pills.
	const stripped = title.replace(/\s*\([^)]*\)\s*$/u, "").trim();
	if (stripped.length > 0 && stripped.length <= 28) return stripped;
	if (nativeTerm && nativeTerm.length <= 28) return nativeTerm;
	return stripped || title;
}

/**
 * Hydrates pure `resolveGrammarConcepts` chips into localized, clickable UI
 * chips via `AuthoredCatalogPort`. Never filtered by ADR 0058 proactive
 * dismissal, `Suppress`, or `supersedes` (ADR 0060).
 */
export async function hydrateConceptChips(
	ctx: QueryCtx,
	rawChips: readonly GrammarConceptChip[],
	explanationLanguage: Dumrel.TranslationLanguage,
): Promise<ProjectedConceptChip[]> {
	if (rawChips.length === 0) return [];
	const catalog = convexAuthoredCatalogPort(ctx);
	const uniqueIds = [...new Set(rawChips.map((chip) => chip.guideId))];
	const loaded = await Promise.all(
		uniqueIds.map((guideId) => catalog.guideById(guideId)),
	);
	const byId = new Map(
		loaded.flatMap((guide) => (guide ? [[guide.id, guide] as const] : [])),
	);

	const projected: ProjectedConceptChip[] = [];
	const emitted = new Set<string>();
	for (const chip of rawChips) {
		if (emitted.has(chip.guideId)) continue;
		const guide = byId.get(chip.guideId);
		if (!guide) continue;
		emitted.add(chip.guideId);
		const { copy } = resolveGuideCopy(guide, explanationLanguage);
		const nativeTerm = guide.taxonomy?.nativeTerm;
		projected.push({
			guideId: guide.id,
			title: copy.title,
			shortLabel: conciseConceptLabel(
				copy.title,
				guide.taxonomy?.shortCode,
				nativeTerm,
			),
			reason: chip.reason,
			...(nativeTerm !== undefined ? { nativeTerm } : {}),
		});
	}
	return projected;
}

/**
 * Loads already-met sibling Surfaces of `lemmaId` (bounded to 24 candidates)
 * and projects the Surface Anchor Strip via `dumcorpus/runtime` (ADR 0060).
 */
export async function loadSurfaceAnchorStrip(
	ctx: QueryCtx,
	input: {
		readonly language: string;
		readonly kind: string;
		readonly canonicalForm: string;
		readonly normalizedSurface: string;
		readonly lemmaId: Id<"lemmas">;
		readonly visitorId?: string;
	},
) {
	const candidateSurfaces = await ctx.db
		.query("surfaces")
		.withIndex("by_lemma_id", (q) => q.eq("lemmaId", input.lemmaId))
		.take(24);

	let metSurfaces = candidateSurfaces;
	if (input.visitorId) {
		const visitorId = input.visitorId;
		const checks = await Promise.all(
			candidateSurfaces.map(async (surface) => {
				const hit = await ctx.db
					.query("visitorEncounters")
					.withIndex("by_visitor_id_and_surface_id", (q) =>
						q
							.eq("visitorId", visitorId)
							.eq("surfaceId", surface._id),
					)
					.first();
				return hit ? surface : null;
			}),
		);
		metSurfaces = checks.filter(
			(surface): surface is Doc<"surfaces"> => surface !== null,
		);
	}

	const uniqueSiblings = new Map<
		string,
		{ readonly surfaceKey: string; readonly normalizedSurface: string }
	>();
	for (const surface of metSurfaces) {
		const key = surface.normalizedSurface.toLocaleLowerCase(input.language);
		if (!uniqueSiblings.has(key)) {
			uniqueSiblings.set(key, {
				surfaceKey: surface.surfaceKey,
				normalizedSurface: surface.normalizedSurface,
			});
		}
	}

	const strip = projectSurfaceAnchorStrip({
		language: input.language,
		kind: input.kind,
		canonicalForm: input.canonicalForm,
		normalizedSurface: input.normalizedSurface,
		siblingSurfaces: [...uniqueSiblings.values()],
	});
	if (!strip) return null;
	return {
		baseForm: strip.baseForm,
		currentForm: strip.currentForm,
		...(strip.stemDiff
			? {
					stemDiff: {
						stem: strip.stemDiff.stem,
						ending: strip.stemDiff.ending,
					},
				}
			: {}),
		...(strip.isStemChange ? { isStemChange: true } : {}),
		...(strip.siblingSurfaces
			? {
					siblingSurfaces: strip.siblingSurfaces.map((sibling) => ({
						surfaceKey: sibling.surfaceKey,
						normalizedSurface: sibling.normalizedSurface,
						...(sibling.summary !== undefined
							? { summary: sibling.summary }
							: {}),
					})),
				}
			: {}),
	};
}

const SURFACE_SOURCE_CONTEXT_LIMIT = 6;

/**
 * O(k) Visitor-scoped Source Contexts for a Surface Note via
 * `visitorEncounters.by_visitor_id_and_surface_id` (ADR 0060). Never fans out
 * over `attestations.by_surface_id`.
 */
export async function loadSurfaceSourceContexts(
	ctx: QueryCtx,
	surfaceIds: readonly Id<"surfaces">[],
	visitorId: string | undefined,
) {
	if (!visitorId || surfaceIds.length === 0) return [];
	const buckets = await Promise.all(
		surfaceIds.slice(0, 8).map((surfaceId) =>
			ctx.db
				.query("visitorEncounters")
				.withIndex("by_visitor_id_and_surface_id", (q) =>
					q.eq("visitorId", visitorId).eq("surfaceId", surfaceId),
				)
				.order("desc")
				.take(SURFACE_SOURCE_CONTEXT_LIMIT),
		),
	);
	const merged = buckets
		.flat()
		.sort((a, b) => b.encounteredAt - a.encounteredAt);

	const seenAttestations = new Set<Id<"attestations">>();
	const unique: Doc<"visitorEncounters">[] = [];
	for (const encounter of merged) {
		if (!encounter.attestationId) continue;
		if (seenAttestations.has(encounter.attestationId)) continue;
		seenAttestations.add(encounter.attestationId);
		unique.push(encounter);
		if (unique.length >= SURFACE_SOURCE_CONTEXT_LIMIT) break;
	}
	if (unique.length === 0) return [];

	const loaded = await Promise.all(
		unique.map(async (encounter) => {
			if (!encounter.attestationId) return null;
			const [members, sentence, scroll] = await Promise.all([
				loadCompleteOccurrenceMembers(ctx, encounter.attestationId),
				ctx.db.get(encounter.sentenceId),
				ctx.db.get(encounter.scrollId),
			]);
			if (!members || !sentence || !scroll) return null;
			const origin = await projectSourceOrigin(ctx, scroll);
			if (!origin) return null;
			return {
				attestationId: encounter.attestationId,
				members,
				sentence,
				scroll,
				scrollLanguage: scroll.language ?? SCROLL_TARGET_LANGUAGE,
				origin,
			};
		}),
	);
	const surviving = loaded.filter(
		(entry): entry is NonNullable<typeof entry> => entry !== null,
	);
	if (surviving.length === 0) return [];

	const sentenceViews = await projectSentenceViewBatch(
		ctx,
		surviving.map(({ sentence, scrollLanguage }) => ({
			sentence,
			targetLanguage: scrollLanguage,
		})),
		visitorId,
	);

	return surviving.flatMap((entry, index) => {
		const view = sentenceViews[index];
		if (!view) return [];
		const source = assembleOccurrenceSource(
			{
				attestationId: entry.attestationId,
				sentence: entry.sentence,
				scroll: entry.scroll,
				memberSegmentIndices: entry.members.memberSegmentIndices,
			},
			entry.origin,
			view.segments,
		);
		return [
			{
				attestationId: entry.attestationId,
				...source,
				memberTexts: entry.members.memberTexts,
			},
		];
	});
}

/** Resolves + hydrates Grammar Reference Chips for any Reading/Surface/Attestation input. */
export async function loadConceptChipsForInput(
	ctx: QueryCtx,
	input: GrammarConceptInput,
	explanationLanguage: Dumrel.TranslationLanguage,
): Promise<ProjectedConceptChip[]> {
	return hydrateConceptChips(
		ctx,
		resolveGrammarConcepts(input),
		explanationLanguage,
	);
}

/** Resolves + hydrates Grammar Reference Chips for a Reading Note (core, valency, ADP cases). */
export async function loadReadingConceptChips(
	ctx: QueryCtx,
	input: {
		readonly language: string;
		readonly family: string;
		readonly kind: string;
		readonly canonicalForm: string;
		readonly coreFeatures: Readonly<Record<string, unknown>>;
		readonly valency?: GrammarConceptInput["valency"];
		readonly explanationLanguage: Dumrel.TranslationLanguage;
	},
): Promise<ProjectedConceptChip[]> {
	let readingMeta: GrammarConceptInput["readingMeta"];
	if (input.language === "de" && input.kind === "ADP") {
		const entry = germanAdpositionEntry({
			family: input.family,
			canonicalForm: input.canonicalForm,
		});
		if (entry) {
			readingMeta =
				entry.family === "Locution"
					? {
							isTwoWayAdp: entry.cases.twoWay,
							adpAllowedCases: entry.cases.allowed,
						}
					: {
							isTwoWayAdp: Object.values(entry.positions).some(
								(pos) => pos?.twoWay === true,
							),
							adpAllowedCases: [
								...new Set(
									Object.values(entry.positions).flatMap(
										(pos) => pos?.allowed ?? [],
									),
								),
							],
						};
		}
	}
	return loadConceptChipsForInput(
		ctx,
		{
			language: input.language,
			family: input.family,
			kind: input.kind,
			canonicalForm: input.canonicalForm,
			coreFeatures: input.coreFeatures,
			...(input.valency ? { valency: input.valency } : {}),
			...(readingMeta ? { readingMeta } : {}),
		},
		input.explanationLanguage,
	);
}
