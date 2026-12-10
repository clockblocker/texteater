import { v } from "convex/values";
import { reflexiveSlotOf } from "../../../shared/reflexive-slot";
import {
	isSupportedTargetLanguage,
	type SupportedTargetLanguage,
} from "../../../shared/supported-target-language";
import type { Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { convexAuthoredCatalogPort } from "../../model/authoredCatalog";
import {
	familyValidator,
	kindValidator,
	supportedTargetLanguageValidator,
} from "../../model/coreValidators";
import {
	loadOccurrenceAttestation,
	surfaceValue,
} from "../../model/occurrenceAttestations";
import {
	presentedAttestationValidator,
	presentedLemmaValidator,
	presentedSurfaceValidator,
	presentParsedAttestation,
	presentSurface,
} from "../../model/presentedDumling";
import { formationsValidator } from "./breakdown";
import {
	loadConceptChipsForInput,
	loadSurfaceAnchorStrip,
	loadSurfaceSourceContexts,
	projectedConceptChipValidator,
	surfaceAnchorStripValidator,
	surfaceSourceContextItemValidator,
} from "./conceptChips";
import {
	loadVisitorExplanationLanguage,
	projectedGuideCueValidator,
} from "./guideProjection";
import { collatorFor } from "./noteHelpers";
import { expletiveSlotValidator, loadExpletiveSlot } from "./readingExpletive";
import { loadReadingFrame, readingFrameValidator } from "./readingFrame";
import { reflexiveSlotValidator } from "./readingReflexive";
import { participialAdjectiveValidator } from "./relations";
import {
	loadAttestationGuideField,
	loadAuxiliaryDrillDowns,
	loadExpletiveDrillDown,
	loadSurfaceGuideField,
} from "./routeNoteGuides";
import { loadLemmaRouteNote } from "./routeNoteLemma";
import {
	occurrenceSourceFields,
	projectOccurrenceSource,
} from "./sourceContext";
import { isUnitReadingFamily } from "./unitReadingFamilies";

const attestationTargetValidator = v.object({
	kind: v.literal("Attestation"),
	attestationId: v.id("attestations"),
});

const lemmaTargetValidator = v.object({
	kind: v.literal("Lemma"),
	lemmaId: v.id("lemmas"),
});

const surfaceTargetValidator = v.object({
	kind: v.literal("Surface"),
	language: supportedTargetLanguageValidator,
	normalizedSurface: v.string(),
});

const readingTargetValidator = v.object({
	kind: v.literal("Reading"),
	readingId: v.id("readings"),
});

const grammaticalDrillDownValidator = v.object({
	canonicalForm: v.string(),
	emojiDescription: v.string(),
	target: readingTargetValidator,
});

const attestationRouteNoteValidator = v.object({
	kind: v.literal("Attestation"),
	target: attestationTargetValidator,
	source: v.object(occurrenceSourceFields),
	presented: presentedAttestationValidator,
	surfaceTarget: surfaceTargetValidator,
	expletiveDrillDown: v.optional(grammaticalDrillDownValidator),
	auxiliaryDrillDowns: v.optional(v.array(grammaticalDrillDownValidator)),
	guides: v.optional(v.array(projectedGuideCueValidator)),
	concepts: v.optional(v.array(projectedConceptChipValidator)),
	reading: v.object({
		emojiDescription: v.optional(v.string()),
		reflexive: reflexiveSlotValidator,
		expletive: v.optional(expletiveSlotValidator),
		valency: readingFrameValidator,
		target: readingTargetValidator,
	}),
});

const surfaceRouteConnectionValidator = v.object({
	surfaceId: v.id("surfaces"),
	normalizedSurface: v.string(),
	canonicalForm: v.string(),
	family: familyValidator,
	kind: kindValidator,
	target: surfaceTargetValidator,
});

const surfaceRouteNoteValidator = v.object({
	kind: v.literal("Surface"),
	target: surfaceTargetValidator,
	analyses: v.array(
		v.object({
			analysisKey: v.id("surfaces"),
			surfaceId: v.id("surfaces"),
			lemmaId: v.id("lemmas"),
			presented: presentedSurfaceValidator,
			lemmaTarget: lemmaTargetValidator,
			concepts: v.optional(v.array(projectedConceptChipValidator)),
		}),
	),
	anchorStrip: v.optional(surfaceAnchorStripValidator),
	sourceContexts: v.optional(v.array(surfaceSourceContextItemValidator)),
	activeReading: v.union(
		v.null(),
		v.object({
			readingId: v.id("readings"),
			lemmaId: v.id("lemmas"),
			emojiDescription: v.optional(v.string()),
			reflexive: reflexiveSlotValidator,
			valency: readingFrameValidator,
		}),
	),
	continueCursor: v.string(),
	isDone: v.boolean(),
	guides: v.optional(v.array(projectedGuideCueValidator)),
});

const lemmaRouteConnectionValidator = v.object({
	lemmaId: v.id("lemmas"),
	canonicalForm: v.string(),
	family: familyValidator,
	kind: kindValidator,
	target: lemmaTargetValidator,
});

const lemmaRouteNoteValidator = v.object({
	kind: v.literal("Lemma"),
	target: lemmaTargetValidator,
	presented: presentedLemmaValidator,
	participialAdjectives: v.array(participialAdjectiveValidator),
	formations: formationsValidator,
	guides: v.optional(v.array(projectedGuideCueValidator)),
	concepts: v.optional(v.array(projectedConceptChipValidator)),
	connections: v.object({
		surfaces: v.array(surfaceRouteConnectionValidator),
		readings: v.array(
			v.object({
				readingId: v.id("readings"),
				emojiDescription: v.optional(v.string()),
				reflexive: reflexiveSlotValidator,
				expletive: v.optional(expletiveSlotValidator),
				target: readingTargetValidator,
			}),
		),
		sameWrittenForm: v.array(lemmaRouteConnectionValidator),
		continueCursor: v.string(),
		isDone: v.boolean(),
	}),
});

export const routeNoteValidator = v.union(
	attestationRouteNoteValidator,
	surfaceRouteNoteValidator,
	lemmaRouteNoteValidator,
);

const SURFACE_ANALYSIS_PAGE_SIZE = 100;

type RouteNoteTarget =
	| {
			readonly kind: "Attestation";
			readonly attestationId: Id<"attestations">;
	  }
	| {
			readonly kind: "Surface";
			readonly language: SupportedTargetLanguage;
			readonly normalizedSurface: string;
			readonly activeAnalysisKey?: Id<"surfaces">;
			readonly activeReadingId?: Id<"readings">;
	  }
	| { readonly kind: "Lemma"; readonly lemmaId: Id<"lemmas"> };

export async function loadRouteNote(
	ctx: QueryCtx,
	target: RouteNoteTarget,
	contextCursor?: string,
	visitorId?: string,
) {
	if (target.kind === "Attestation") {
		return loadAttestationRouteNote(ctx, target.attestationId, visitorId);
	}
	if (target.kind === "Surface") {
		return loadSurfaceRouteNote(
			ctx,
			target.language,
			target.normalizedSurface,
			contextCursor,
			target.activeAnalysisKey,
			target.activeReadingId,
			visitorId,
		);
	}
	return loadLemmaRouteNote(ctx, target.lemmaId, contextCursor, visitorId);
}

async function loadAttestationRouteNote(
	ctx: QueryCtx,
	attestationId: Id<"attestations">,
	visitorId?: string,
) {
	const occurrence = await loadOccurrenceAttestation(ctx, attestationId);
	if (!occurrence) return null;
	if (
		!isSupportedTargetLanguage(occurrence.surface.language) ||
		occurrence.surface.language !== occurrence.lemma.language ||
		!isUnitReadingFamily(occurrence.lemma.family)
	) {
		return null;
	}
	const language = occurrence.surface.language;
	const [scroll, valency] = await Promise.all([
		ctx.db.get(occurrence.sentence.scrollId),
		loadReadingFrame(ctx, occurrence.reading.readingKey),
	]);
	if (!scroll) return null;
	const catalog = convexAuthoredCatalogPort(ctx);
	const [
		source,
		presented,
		expletive,
		expletiveDrillDown,
		auxiliaryDrillDowns,
		explanationLanguage,
	] = await Promise.all([
		projectOccurrenceSource(
			ctx,
			{
				attestationId: occurrence.attestation._id,
				sentence: occurrence.sentence,
				scroll,
				memberSegmentIndices: occurrence.memberSegmentIndices,
			},
			visitorId,
		),
		presentParsedAttestation(occurrence.publicAttestation, catalog),
		loadExpletiveSlot(ctx, {
			readingId: occurrence.reading._id,
			lemmaId: occurrence.lemma._id,
			language,
			kind: occurrence.lemma.kind,
			canonicalForm: occurrence.lemma.canonicalForm,
			valency,
		}),
		loadExpletiveDrillDown(
			ctx,
			occurrence.publicAttestation.surface,
			catalog,
		),
		loadAuxiliaryDrillDowns(ctx, occurrence.publicAttestation),
		loadVisitorExplanationLanguage(ctx, visitorId),
	]);
	if (!source) return null;
	const [guideField, concepts] = await Promise.all([
		loadAttestationGuideField(ctx, {
			language,
			explanationLanguage,
			readingEmojiDescription: occurrence.reading.emojiDescription,
			presented,
			valency,
			visitorId,
		}),
		loadConceptChipsForInput(
			ctx,
			{
				language,
				family: presented.surface.lemma.family,
				kind: presented.surface.lemma.kind,
				canonicalForm: presented.surface.lemma.canonicalForm,
				surface: {
					normalizedSurface: presented.surface.normalizedSurface,
					spelling: presented.surface.spelling,
				},
				coreFeatures: presented.surface.lemma.coreFeatures,
				inflectionalFeatures: presented.surface.inflectionalFeatures,
				attestation: {
					members: presented.members,
					fusions: presented.fusions,
					auxiliaryEvidence: presented.auxiliaryEvidence,
				},
				...(valency ? { valency } : {}),
				...(occurrence.reading.emojiDescription !== undefined
					? {
							readingMeta: {
								emojiDescription:
									occurrence.reading.emojiDescription,
							},
						}
					: {}),
			},
			explanationLanguage,
		),
	]);
	return {
		kind: "Attestation" as const,
		target: {
			kind: "Attestation" as const,
			attestationId: occurrence.attestation._id,
		},
		source,
		presented,
		surfaceTarget: {
			kind: "Surface" as const,
			language,
			normalizedSurface: occurrence.surface.normalizedSurface,
		},
		...(expletiveDrillDown ? { expletiveDrillDown } : {}),
		...(auxiliaryDrillDowns.length > 0 ? { auxiliaryDrillDowns } : {}),
		...guideField,
		...(concepts.length > 0 ? { concepts } : {}),
		reading: {
			emojiDescription: occurrence.reading.emojiDescription,
			reflexive: reflexiveSlotOf(
				valency ?? undefined,
				occurrence.reading.emojiDescription,
				language,
			),
			expletive,
			valency,
			target: {
				kind: "Reading" as const,
				readingId: occurrence.reading._id,
			},
		},
	};
}

async function loadSurfaceRouteNote(
	ctx: QueryCtx,
	language: SupportedTargetLanguage,
	normalizedSurface: string,
	contextCursor?: string,
	activeAnalysisKey?: Id<"surfaces">,
	activeReadingId?: Id<"readings">,
	visitorId?: string,
) {
	const [page, activeSurface, activeReadingDoc] = await Promise.all([
		ctx.db
			.query("surfaces")
			.withIndex("by_language_and_normalized_surface", (q) =>
				q
					.eq("language", language)
					.eq("normalizedSurface", normalizedSurface),
			)
			.paginate({
				cursor: contextCursor ?? null,
				numItems: SURFACE_ANALYSIS_PAGE_SIZE,
			}),
		activeAnalysisKey !== undefined && contextCursor === undefined
			? ctx.db.get(activeAnalysisKey)
			: Promise.resolve(null),
		activeReadingId !== undefined
			? ctx.db.get(activeReadingId)
			: Promise.resolve(null),
	]);
	let surfaces = page.page;
	// Only the first page adds the active analysis when its own page lacks it.
	if (
		activeSurface?.language === language &&
		activeSurface.normalizedSurface === normalizedSurface &&
		!surfaces.some((surface) => surface._id === activeSurface._id)
	) {
		surfaces = [...surfaces, activeSurface];
	}
	if (surfaces.length === 0) return null;
	const uniqueLemmaIds = [
		...new Set(surfaces.map((surface) => surface.lemmaId)),
	];
	const [loadedLemmas, activeValency] = await Promise.all([
		Promise.all(
			uniqueLemmaIds.map(
				async (id) => [id, await ctx.db.get(id)] as const,
			),
		),
		activeReadingDoc && uniqueLemmaIds.includes(activeReadingDoc.lemmaId)
			? loadReadingFrame(ctx, activeReadingDoc.readingKey)
			: Promise.resolve(null),
	]);
	const lemmasById = new Map(loadedLemmas);
	const analyses = surfaces.flatMap((surface) => {
		const lemma = lemmasById.get(surface.lemmaId);
		if (
			!lemma ||
			surface.language !== language ||
			lemma.language !== language ||
			!isUnitReadingFamily(lemma.family)
		) {
			return [];
		}
		return [
			{
				analysisKey: surface._id,
				surfaceId: surface._id,
				lemmaId: lemma._id,
				presented: presentSurface(surfaceValue(surface, lemma)),
				lemmaTarget: { kind: "Lemma" as const, lemmaId: lemma._id },
			},
		];
	});
	if (analyses.length === 0) return null;
	const collator = collatorFor(language);
	const keyed = analyses.map((analysis) => ({
		analysis,
		key: `${analysis.presented.lemma.family}\0${analysis.presented.lemma.kind}\0${analysis.presented.lemma.canonicalForm}\0${analysis.analysisKey}`,
	}));
	keyed.sort((left, right) => collator.compare(left.key, right.key));
	const sortedAnalyses = keyed.map(({ analysis }) => analysis);
	const activeReading =
		activeReadingDoc &&
		sortedAnalyses.some(
			({ lemmaId }) => lemmaId === activeReadingDoc.lemmaId,
		)
			? {
					readingId: activeReadingDoc._id,
					lemmaId: activeReadingDoc.lemmaId,
					...(activeReadingDoc.emojiDescription === undefined
						? {}
						: {
								emojiDescription:
									activeReadingDoc.emojiDescription,
							}),
					reflexive: reflexiveSlotOf(
						activeValency ?? undefined,
						activeReadingDoc.emojiDescription,
						language,
					),
					valency: activeValency,
				}
			: null;
	const primaryAnalysis =
		(activeAnalysisKey !== undefined
			? sortedAnalyses.find(
					(item) => item.analysisKey === activeAnalysisKey,
				)
			: undefined) ?? sortedAnalyses[0];
	const explanationLanguage = await loadVisitorExplanationLanguage(
		ctx,
		visitorId,
	);
	const [
		guideField,
		analysesWithConcepts,
		anchorStrip,
		surfaceSourceContexts,
	] = await Promise.all([
		loadSurfaceGuideField(ctx, {
			language,
			primaryPresented: primaryAnalysis?.presented,
			activeReading,
			visitorId,
		}),
		Promise.all(
			sortedAnalyses.map(async (analysis) => {
				const concepts = await loadConceptChipsForInput(
					ctx,
					{
						language,
						family: analysis.presented.lemma.family,
						kind: analysis.presented.lemma.kind,
						canonicalForm: analysis.presented.lemma.canonicalForm,
						surface: {
							normalizedSurface:
								analysis.presented.normalizedSurface,
							spelling: analysis.presented.spelling,
						},
						coreFeatures: analysis.presented.lemma.coreFeatures,
						inflectionalFeatures:
							analysis.presented.inflectionalFeatures,
						...(activeReading &&
						activeReading.lemmaId === analysis.lemmaId &&
						activeReading.valency
							? { valency: activeReading.valency }
							: {}),
						...(activeReading &&
						activeReading.lemmaId === analysis.lemmaId &&
						activeReading.emojiDescription !== undefined
							? {
									readingMeta: {
										emojiDescription:
											activeReading.emojiDescription,
									},
								}
							: {}),
					},
					explanationLanguage,
				);
				return {
					...analysis,
					...(concepts.length > 0 ? { concepts } : {}),
				};
			}),
		),
		primaryAnalysis
			? loadSurfaceAnchorStrip(ctx, {
					language,
					kind: primaryAnalysis.presented.lemma.kind,
					canonicalForm:
						primaryAnalysis.presented.lemma.canonicalForm,
					normalizedSurface:
						primaryAnalysis.presented.normalizedSurface,
					lemmaId: primaryAnalysis.lemmaId,
					visitorId,
				})
			: Promise.resolve(null),
		contextCursor === undefined
			? loadSurfaceSourceContexts(
					ctx,
					sortedAnalyses.map((item) => item.surfaceId),
					visitorId,
				)
			: Promise.resolve([]),
	]);
	return {
		kind: "Surface" as const,
		target: { kind: "Surface" as const, language, normalizedSurface },
		analyses: analysesWithConcepts,
		...(anchorStrip ? { anchorStrip } : {}),
		...(surfaceSourceContexts.length > 0
			? { sourceContexts: surfaceSourceContexts }
			: {}),
		activeReading,
		continueCursor: page.continueCursor,
		isDone: page.isDone,
		...guideField,
	};
}
