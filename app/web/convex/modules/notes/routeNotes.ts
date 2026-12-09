import { reflexiveSlotOf } from "../../../shared/reflexive-slot";
import {
	isSupportedTargetLanguage,
	type SupportedTargetLanguage,
} from "../../../shared/supported-target-language";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { convexAuthoredCatalogPort } from "../../model/authoredCatalog";
import { findAccumulatedKnowledge } from "../../model/knowledgeCoverage";
import {
	lemmaValue,
	loadOccurrenceAttestation,
	surfaceValue,
} from "../../model/occurrenceAttestations";
import {
	presentLemma,
	presentParsedAttestation,
	presentSurface,
} from "../../model/presentedDumling";
import { loadFormations } from "./breakdown";
import {
	loadConceptChipsForInput,
	loadSurfaceAnchorStrip,
	loadSurfaceSourceContexts,
} from "./conceptChips";
import { loadVisitorExplanationLanguage } from "./guideProjection";
import {
	collatorFor,
	createReadingOwnerLoader,
	encodePhasedCursor,
	parsePhasedCursor,
} from "./noteHelpers";
import { loadExpletiveSlot, storedValencyPatterns } from "./readingExpletive";
import { loadReadingFrame } from "./readingFrame";
import { storedReflexiveSlot } from "./readingReflexive";
import { loadParticipialAdjectives } from "./relations";
import {
	loadAttestationGuideField,
	loadAuxiliaryDrillDowns,
	loadExpletiveDrillDown,
	loadLemmaGuideField,
	loadSurfaceGuideField,
} from "./routeNoteGuides";
import { routeNoteValidator } from "./routeNoteValidators";
import { projectOccurrenceSource } from "./sourceContext";
import { isUnitReadingFamily } from "./unitReadingFamilies";

export { routeNoteValidator };

const ROUTE_CONNECTION_PAGE_SIZE = 25;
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

async function loadLemmaRouteNote(
	ctx: QueryCtx,
	lemmaId: Id<"lemmas">,
	contextCursor?: string,
	visitorId?: string,
) {
	const lemma = await ctx.db.get(lemmaId);
	if (!lemma || !isUnitReadingFamily(lemma.family)) return null;

	const ownerLoader =
		contextCursor === undefined ? createReadingOwnerLoader(ctx) : undefined;
	const participialAdjectivesPromise =
		contextCursor === undefined
			? loadParticipialAdjectives(ctx, lemma, ownerLoader)
			: Promise.resolve([]);
	const formationsPromise =
		contextCursor === undefined
			? loadFormations(ctx, lemma, { ownerLoader })
			: Promise.resolve([]);

	let cursor: {
		readonly phase: RouteConnectionPhase["Lemma"];
		readonly cursor: string | null;
	};
	let hasSurfaces: boolean | undefined;
	if (contextCursor !== undefined) {
		cursor = parseRouteConnectionCursor(contextCursor, "Lemma", "readings");
	} else {
		const [firstSurfaces, firstReadings] = await Promise.all([
			ctx.db
				.query("surfaces")
				.withIndex("by_lemma_id", (q) => q.eq("lemmaId", lemma._id))
				.take(1),
			ctx.db
				.query("readings")
				.withIndex("by_lemma_id", (q) => q.eq("lemmaId", lemma._id))
				.take(1),
		]);
		hasSurfaces = firstSurfaces.length > 0;
		// Readings come first: they are what a Lemma Note is for, and a Card
		// shows nothing else.
		const initialPhase =
			firstReadings.length > 0
				? "readings"
				: hasSurfaces
					? "surfaces"
					: "sameWrittenForm";
		cursor = { phase: initialPhase, cursor: null };
	}

	let surfaces: Doc<"surfaces">[] = [];
	let readings: Doc<"readings">[] = [];
	let sameWritten: Doc<"lemmas">[] = [];
	let continueCursor = "";
	let isDone = false;

	if (cursor.phase === "surfaces") {
		const page = await ctx.db
			.query("surfaces")
			.withIndex("by_lemma_id", (q) => q.eq("lemmaId", lemma._id))
			.paginate({
				cursor: cursor.cursor,
				numItems: ROUTE_CONNECTION_PAGE_SIZE,
			});
		surfaces = page.page;
		continueCursor = page.isDone
			? routeConnectionCursor("Lemma", "sameWrittenForm", null)
			: routeConnectionCursor("Lemma", "surfaces", page.continueCursor);
	} else if (cursor.phase === "readings") {
		const page = await ctx.db
			.query("readings")
			.withIndex("by_lemma_id", (q) => q.eq("lemmaId", lemma._id))
			.paginate({
				cursor: cursor.cursor,
				numItems: ROUTE_CONNECTION_PAGE_SIZE,
			});
		readings = page.page;
		if (!page.isDone) {
			continueCursor = routeConnectionCursor(
				"Lemma",
				"readings",
				page.continueCursor,
			);
		} else {
			const lemmaHasSurfaces =
				hasSurfaces ??
				(
					await ctx.db
						.query("surfaces")
						.withIndex("by_lemma_id", (q) =>
							q.eq("lemmaId", lemma._id),
						)
						.take(1)
				).length > 0;
			continueCursor = lemmaHasSurfaces
				? routeConnectionCursor("Lemma", "surfaces", null)
				: routeConnectionCursor("Lemma", "sameWrittenForm", null);
		}
	} else {
		const page = await ctx.db
			.query("lemmas")
			.withIndex("by_shadow_descriptor", (q) =>
				q
					.eq("language", lemma.language)
					.eq("foldedCanonicalForm", lemma.foldedCanonicalForm),
			)
			.paginate({
				cursor: cursor.cursor,
				numItems: ROUTE_CONNECTION_PAGE_SIZE,
			});
		sameWritten = page.page;
		isDone = page.isDone;
		continueCursor = page.isDone
			? ""
			: routeConnectionCursor(
					"Lemma",
					"sameWrittenForm",
					page.continueCursor,
				);
	}

	const [participialAdjectives, formations, projectedReadings] =
		await Promise.all([
			participialAdjectivesPromise,
			formationsPromise,
			Promise.all(
				readings.map(async (reading) => {
					const accumulated = await findAccumulatedKnowledge(
						ctx,
						reading.readingKey,
					);
					const [reflexive, expletive] = [
						storedReflexiveSlot(
							accumulated?.knowledge,
							lemma.language,
							reading.emojiDescription,
						),
						await loadExpletiveSlot(ctx, {
							readingId: reading._id,
							lemmaId: lemma._id,
							language: lemma.language,
							kind: lemma.kind,
							canonicalForm: lemma.canonicalForm,
							valency: storedValencyPatterns(
								accumulated?.knowledge,
							),
						}),
					];
					return {
						readingId: reading._id,
						emojiDescription: reading.emojiDescription,
						reflexive,
						expletive,
						target: {
							kind: "Reading" as const,
							readingId: reading._id,
						},
					};
				}),
			),
		]);

	const presentedLemma = presentLemma(lemmaValue(lemma));
	const guideField = await loadLemmaGuideField(
		ctx,
		lemma.language,
		presentedLemma,
		visitorId,
	);

	return {
		kind: "Lemma" as const,
		target: {
			kind: "Lemma" as const,
			lemmaId: lemma._id,
		},
		presented: presentedLemma,
		participialAdjectives,
		formations,
		...guideField,
		connections: {
			surfaces: surfaces.flatMap((surface) =>
				isSupportedTargetLanguage(surface.language) &&
				surface.language === lemma.language
					? [
							{
								surfaceId: surface._id,
								normalizedSurface: surface.normalizedSurface,
								canonicalForm: lemma.canonicalForm,
								family: lemma.family,
								kind: lemma.kind,
								target: {
									kind: "Surface" as const,
									language: surface.language,
									normalizedSurface:
										surface.normalizedSurface,
								},
							},
						]
					: [],
			),
			readings: projectedReadings,
			sameWrittenForm: sameWritten.flatMap((candidate) =>
				candidate._id !== lemma._id &&
				isUnitReadingFamily(candidate.family)
					? [
							{
								lemmaId: candidate._id,
								canonicalForm: candidate.canonicalForm,
								family: candidate.family,
								kind: candidate.kind,
								target: {
									kind: "Lemma" as const,
									lemmaId: candidate._id,
								},
							},
						]
					: [],
			),
			continueCursor,
			isDone,
		},
	};
}

type RouteConnectionPhase = {
	Lemma: "surfaces" | "readings" | "sameWrittenForm";
};

const LEMMA_CONNECTION_PHASES = [
	"surfaces",
	"readings",
	"sameWrittenForm",
] as const;

function parseRouteConnectionCursor<Kind extends keyof RouteConnectionPhase>(
	value: string | undefined,
	kind: Kind,
	initialPhase: RouteConnectionPhase[Kind],
): {
	readonly phase: RouteConnectionPhase[Kind];
	readonly cursor: string | null;
} {
	return parsePhasedCursor(value, {
		phaseField: "phase",
		phases: LEMMA_CONNECTION_PHASES,
		defaultPhase: initialPhase,
		requiredKind: kind,
		errorMessage: "Invalid Lemma Note connection cursor.",
	});
}

function routeConnectionCursor<Kind extends keyof RouteConnectionPhase>(
	kind: Kind,
	phase: RouteConnectionPhase[Kind],
	cursor: string | null,
): string {
	return encodePhasedCursor({ kind, phase, cursor });
}
