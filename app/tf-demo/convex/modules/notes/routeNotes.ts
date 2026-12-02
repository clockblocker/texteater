import { v } from "convex/values";
import { reflexiveSlotOf } from "../../../shared/reflexive-slot";
import {
	isSupportedTargetLanguage,
	type SupportedTargetLanguage,
} from "../../../shared/supported-target-language";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import {
	lemmaValue,
	loadOccurrenceAttestation,
	surfaceValue,
} from "../../model/occurrenceAttestations";
import {
	presentAttestation,
	presentedAttestationValidator,
	presentedLemmaValidator,
	presentedSurfaceValidator,
	presentLemma,
	presentSurface,
} from "../../model/presentedDumling";
import {
	familyValidator,
	kindValidator,
	supportedTargetLanguageValidator,
} from "../../model/validators";
import { formationsValidator, loadFormations } from "./breakdown";
import { loadReadingFrame, readingFrameValidator } from "./readingFrame";
import { loadReflexiveSlot, reflexiveSlotValidator } from "./readingReflexive";
import {
	loadParticipialAdjectives,
	participialAdjectiveValidator,
} from "./relations";
import {
	projectOccurrenceSource,
	sourceOriginValidator,
	sourceSegmentValidator,
	sourceTargetValidator,
} from "./sourceContext";
import { isUnitReadingFamily } from "./unitReadingFamilies";

const ROUTE_CONNECTION_PAGE_SIZE = 25;
const SURFACE_ANALYSIS_PAGE_SIZE = 100;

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

const attestationRouteNoteValidator = v.object({
	kind: v.literal("Attestation"),
	target: attestationTargetValidator,
	source: v.object({
		scrollId: v.id("scrolls"),
		sentencePosition: v.number(),
		sentenceSnippet: v.string(),
		segments: v.array(sourceSegmentValidator),
		memberSegmentIndices: v.array(v.number()),
		origin: sourceOriginValidator,
		target: sourceTargetValidator,
	}),
	presented: presentedAttestationValidator,
	surfaceTarget: surfaceTargetValidator,
	reading: v.object({
		/** A Foreign Reading has none (ADR 0045). */
		emojiDescription: v.optional(v.string()),
		/** The Reading's Reflexive Slot, for its Citation (ADR 0052). */
		reflexive: reflexiveSlotValidator,
		/** The Reading's Valency Frame, for its Surface's slotted line (#1293). */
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
		}),
	),
	/**
	 * The Reading the Deck that dealt this Note leads to, with its reflexive
	 * marker and accumulated patterns. Null when no Reading is in context.
	 */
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
	/** A VERB's participial adjectives (ADR 0036); only the first page loads them. */
	participialAdjectives: v.array(participialAdjectiveValidator),
	/** The stored words built on this Lemma (ADR 0050); only the first page loads them. */
	formations: formationsValidator,
	connections: v.object({
		surfaces: v.array(surfaceRouteConnectionValidator),
		readings: v.array(
			v.object({
				readingId: v.id("readings"),
				/** A Foreign Reading has none (ADR 0045). */
				emojiDescription: v.optional(v.string()),
				/** The Reading's Reflexive Slot, for its Citation (ADR 0052). */
				reflexive: reflexiveSlotValidator,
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
		);
	}
	return loadLemmaRouteNote(ctx, target.lemmaId, contextCursor);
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
	const source = await projectOccurrenceSource(
		ctx,
		{
			attestationId: occurrence.attestation._id,
			sentence: occurrence.sentence,
			scroll,
			memberSegmentIndices: occurrence.memberSegmentIndices,
		},
		visitorId,
	);
	if (!source) return null;
	return {
		kind: "Attestation" as const,
		target: {
			kind: "Attestation" as const,
			attestationId: occurrence.attestation._id,
		},
		source,
		presented: presentAttestation(occurrence.publicAttestation),
		surfaceTarget: {
			kind: "Surface" as const,
			language,
			normalizedSurface: occurrence.surface.normalizedSurface,
		},
		reading: {
			emojiDescription: occurrence.reading.emojiDescription,
			reflexive: reflexiveSlotOf(
				valency ?? undefined,
				occurrence.reading.emojiDescription,
				language,
			),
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
) {
	const page = await ctx.db
		.query("surfaces")
		.withIndex("by_language_and_normalized_surface", (q) =>
			q
				.eq("language", language)
				.eq("normalizedSurface", normalizedSurface),
		)
		.paginate({
			cursor: contextCursor ?? null,
			numItems: SURFACE_ANALYSIS_PAGE_SIZE,
		});
	let surfaces = page.page;
	// Only the first page adds the active analysis when its own page lacks it.
	if (activeAnalysisKey !== undefined && contextCursor === undefined) {
		const activeSurface = await ctx.db.get(activeAnalysisKey);
		if (
			activeSurface?.language === language &&
			activeSurface.normalizedSurface === normalizedSurface &&
			!surfaces.some((surface) => surface._id === activeSurface._id)
		) {
			surfaces = [...surfaces, activeSurface];
		}
	}
	if (surfaces.length === 0) return null;
	const lemmas = await Promise.all(
		surfaces.map((surface) => ctx.db.get(surface.lemmaId)),
	);
	const analyses = surfaces.flatMap((surface, index) => {
		const lemma = lemmas[index];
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
	analyses.sort((left, right) =>
		`${left.presented.lemma.family}\0${left.presented.lemma.kind}\0${left.presented.lemma.canonicalForm}\0${left.analysisKey}`.localeCompare(
			`${right.presented.lemma.family}\0${right.presented.lemma.kind}\0${right.presented.lemma.canonicalForm}\0${right.analysisKey}`,
			language,
		),
	);
	return {
		kind: "Surface" as const,
		target: { kind: "Surface" as const, language, normalizedSurface },
		analyses,
		activeReading:
			activeReadingId === undefined
				? null
				: await loadActiveReading(
						ctx,
						activeReadingId,
						analyses.map(({ lemmaId }) => lemmaId),
						language,
					),
		continueCursor: page.continueCursor,
		isDone: page.isDone,
	};
}

/** The Reading in context, when it is a Reading of one of the analyses' Lemmas. */
async function loadActiveReading(
	ctx: QueryCtx,
	readingId: Id<"readings">,
	lemmaIds: readonly Id<"lemmas">[],
	language: SupportedTargetLanguage,
) {
	const reading = await ctx.db.get(readingId);
	if (!reading || !lemmaIds.includes(reading.lemmaId)) return null;
	const valency = await loadReadingFrame(ctx, reading.readingKey);
	return {
		readingId: reading._id,
		lemmaId: reading.lemmaId,
		...(reading.emojiDescription === undefined
			? {}
			: { emojiDescription: reading.emojiDescription }),
		reflexive: reflexiveSlotOf(
			valency ?? undefined,
			reading.emojiDescription,
			language,
		),
		valency,
	};
}

async function loadLemmaRouteNote(
	ctx: QueryCtx,
	lemmaId: Id<"lemmas">,
	contextCursor?: string,
) {
	const lemma = await ctx.db.get(lemmaId);
	if (!lemma || !isUnitReadingFamily(lemma.family)) return null;

	const participialAdjectivesPromise =
		contextCursor === undefined
			? loadParticipialAdjectives(ctx, lemma)
			: Promise.resolve([]);
	const formationsPromise =
		contextCursor === undefined
			? loadFormations(ctx, lemma)
			: Promise.resolve([]);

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
	// Readings come first: they are what a Lemma Note is for, and a Card
	// shows nothing else.
	const initialPhase =
		firstReadings.length > 0
			? "readings"
			: firstSurfaces.length > 0
				? "surfaces"
				: "sameWrittenForm";
	const cursor = parseRouteConnectionCursor(
		contextCursor,
		"Lemma",
		initialPhase,
	);
	let surfaces: typeof firstSurfaces = [];
	let readings: typeof firstReadings = [];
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
		} else if (firstSurfaces.length > 0) {
			continueCursor = routeConnectionCursor("Lemma", "surfaces", null);
		} else {
			continueCursor = routeConnectionCursor(
				"Lemma",
				"sameWrittenForm",
				null,
			);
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
				readings.map(async (reading) => ({
					readingId: reading._id,
					emojiDescription: reading.emojiDescription,
					reflexive: await loadReflexiveSlot(
						ctx,
						reading.readingKey,
						lemma.language,
						reading.emojiDescription,
					),
					target: {
						kind: "Reading" as const,
						readingId: reading._id,
					},
				})),
			),
		]);

	return {
		kind: "Lemma" as const,
		target: {
			kind: "Lemma" as const,
			lemmaId: lemma._id,
		},
		presented: presentLemma(lemmaValue(lemma)),
		participialAdjectives,
		formations,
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

function parseRouteConnectionCursor<Kind extends keyof RouteConnectionPhase>(
	value: string | undefined,
	kind: Kind,
	initialPhase: RouteConnectionPhase[Kind],
): {
	readonly phase: RouteConnectionPhase[Kind];
	readonly cursor: string | null;
} {
	if (!value) return { phase: initialPhase, cursor: null };
	try {
		const parsed = JSON.parse(value) as Record<string, unknown>;
		const validPhase =
			parsed.phase === "surfaces" ||
			parsed.phase === "readings" ||
			parsed.phase === "sameWrittenForm";
		if (
			parsed.kind === kind &&
			validPhase &&
			(parsed.cursor === null || typeof parsed.cursor === "string")
		) {
			return {
				phase: parsed.phase as RouteConnectionPhase[Kind],
				cursor: parsed.cursor,
			};
		}
	} catch {
		// Fall through to one stable invalid-cursor error.
	}
	throw new Error("Invalid Lemma Note connection cursor.");
}

function routeConnectionCursor<Kind extends keyof RouteConnectionPhase>(
	kind: Kind,
	phase: RouteConnectionPhase[Kind],
	cursor: string | null,
): string {
	return JSON.stringify({ kind, phase, cursor });
}
