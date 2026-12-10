import { isSupportedTargetLanguage } from "../../../shared/supported-target-language";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { findAccumulatedKnowledge } from "../../model/knowledgeCoverage";
import { lemmaValue } from "../../model/occurrenceAttestations";
import { presentLemma } from "../../model/presentedDumling";
import { loadFormations } from "./breakdown";
import { loadReadingConceptChips } from "./conceptChips";
import { loadVisitorExplanationLanguage } from "./guideProjection";
import {
	createReadingOwnerLoader,
	encodePhasedCursor,
	parsePhasedCursor,
} from "./noteHelpers";
import { loadExpletiveSlot, storedValencyPatterns } from "./readingExpletive";
import { storedReflexiveSlot } from "./readingReflexive";
import { loadParticipialAdjectives } from "./relations";
import { loadLemmaGuideField } from "./routeNoteGuides";
import { isUnitReadingFamily } from "./unitReadingFamilies";

const ROUTE_CONNECTION_PAGE_SIZE = 25;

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

async function resolveLemmaConnectionCursor(
	ctx: QueryCtx,
	lemmaId: Id<"lemmas">,
	contextCursor: string | undefined,
): Promise<{
	readonly cursor: {
		readonly phase: RouteConnectionPhase["Lemma"];
		readonly cursor: string | null;
	};
	readonly hasSurfaces: boolean | undefined;
}> {
	if (contextCursor !== undefined) {
		return {
			cursor: parseRouteConnectionCursor(
				contextCursor,
				"Lemma",
				"readings",
			),
			hasSurfaces: undefined,
		};
	}
	const [firstSurfaces, firstReadings] = await Promise.all([
		ctx.db
			.query("surfaces")
			.withIndex("by_lemma_id", (q) => q.eq("lemmaId", lemmaId))
			.take(1),
		ctx.db
			.query("readings")
			.withIndex("by_lemma_id", (q) => q.eq("lemmaId", lemmaId))
			.take(1),
	]);
	const hasSurfaces = firstSurfaces.length > 0;
	const initialPhase =
		firstReadings.length > 0
			? "readings"
			: hasSurfaces
				? "surfaces"
				: "sameWrittenForm";
	return { cursor: { phase: initialPhase, cursor: null }, hasSurfaces };
}

export async function loadLemmaRouteNote(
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
			? loadFormations(ctx, lemma, {
					ownerLoader,
					forLemmaKey: lemma.lemmaKey,
				})
			: Promise.resolve([]);

	const { cursor, hasSurfaces } = await resolveLemmaConnectionCursor(
		ctx,
		lemma._id,
		contextCursor,
	);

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
	const explanationLanguage = await loadVisitorExplanationLanguage(
		ctx,
		visitorId,
	);
	const [guideField, concepts] = await Promise.all([
		loadLemmaGuideField(ctx, lemma.language, presentedLemma, visitorId),
		loadReadingConceptChips(ctx, {
			language: lemma.language,
			family: presentedLemma.family,
			kind: presentedLemma.kind,
			canonicalForm: presentedLemma.canonicalForm,
			coreFeatures: presentedLemma.coreFeatures,
			hasParticipialAdjectives: participialAdjectives.length > 0,
			explanationLanguage,
		}),
	]);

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
		...(concepts.length > 0 ? { concepts } : {}),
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
