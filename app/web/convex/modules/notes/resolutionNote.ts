import { type Infer, v } from "convex/values";
import { MAX_IDENTIFIER_LENGTH } from "../../../server/identifiers";
import type {
	ResolutionGrammarProjection,
	ResolutionJudgedProjection,
	ResolutionReadingProjection,
} from "../../../server/resolutionSessionProjection";
import { type StoredUnit, unitsByMember } from "../../../server/storedSegments";
import {
	attestationSaysSomething,
	lemmaSaysSomething,
	surfaceSaysSomething,
} from "../../../shared/click-story";
import { scrollTitle } from "../../../shared/scroll-title";
import { isSupportedTargetLanguage } from "../../../shared/supported-target-language";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { surfaceValue } from "../../model/occurrenceAttestations";
import { presentSurface } from "../../model/presentedDumling";
import {
	activeResolutionActivityValidator,
	resolutionFailureCodeValidator,
	resolutionProgressValidator,
} from "../../model/resolutionLifecycleValidators";
import { loadStoredSegments } from "../../model/storedSegments";
import {
	resolutionGrammarProjectionValidator,
	resolutionJudgedProjectionValidator,
	resolutionReadingProjectionValidator,
	segmentKindValidator,
	storedUnitValidator,
	supportedTargetLanguageValidator,
} from "../../model/validators";

/**
 * The Resolution Note: the read-side projection of a Resolution Session that
 * the client renders while a click resolves, and the canonical occurrence a
 * committed one opens. It writes nothing; every Session transition stays in
 * `model/resolutionSessions.ts`.
 */

type ResolutionSession = Doc<"resolutionSessions">;

export const canonicalOccurrenceValidator = v.object({
	readingId: v.id("readings"),
	lemmaId: v.id("lemmas"),
	surfaceId: v.id("surfaces"),
	surfaceLanguage: supportedTargetLanguageValidator,
	normalizedSurface: v.string(),
	attestationId: v.id("attestations"),
	/**
	 * Which of the occurrence's Attestation, Surface and Lemma say something
	 * about how the click led to its Reading, so the Deck deals them
	 * (shared/click-story.ts).
	 */
	steps: v.object({
		attestation: v.boolean(),
		surface: v.boolean(),
		lemma: v.boolean(),
	}),
});

/**
 * A Resolution Note's lifecycle: the Session's lifecycle with each Terminal
 * outcome carrying what the client shows for it.
 */
const resolutionNoteLifecycleValidator = v.union(
	v.object({
		state: v.literal("Active"),
		progress: resolutionProgressValidator,
		activity: activeResolutionActivityValidator,
	}),
	v.object({
		state: v.literal("Terminal"),
		progress: v.literal("Committing"),
		outcome: v.literal("Complete"),
		attestationId: v.id("attestations"),
		readingId: v.id("readings"),
		canonical: v.optional(canonicalOccurrenceValidator),
	}),
	v.object({
		state: v.literal("Terminal"),
		progress: resolutionProgressValidator,
		outcome: v.literal("Unresolved"),
	}),
	v.object({
		state: v.literal("Terminal"),
		progress: resolutionProgressValidator,
		outcome: v.literal("PermanentFailure"),
		failureCode: resolutionFailureCodeValidator,
		diagnosticId: v.string(),
		message: v.string(),
	}),
);

const resolutionRouteValidator = v.object({
	scrollId: v.id("scrolls"),
	sentenceId: v.id("sentences"),
	stitchedText: v.string(),
	clickedSegmentIndex: v.number(),
	selectedSegment: v.string(),
});

/**
 * The clicked Sentence's stored Segments and the stored indices of the
 * occurrence's members, so the pending Note quotes what the stored Note will,
 * and its Scroll's title, so Go to source from that quote names the Scroll.
 */
const resolutionSourceValidator = v.object({
	segments: v.array(
		v.object({ kind: segmentKindValidator, text: v.string() }),
	),
	memberSegmentIndices: v.array(v.number()),
	scrollTitle: v.string(),
});
type ResolutionSource = Infer<typeof resolutionSourceValidator>;

export const resolutionNoteValidator = v.object({
	kind: v.literal("ResolutionNote"),
	target: v.object({
		kind: v.literal("Resolution"),
		requestId: v.string(),
	}),
	lifecycle: resolutionNoteLifecycleValidator,
	route: resolutionRouteValidator,
	source: resolutionSourceValidator,
	/**
	 * The biggest unit intake stored at the clicked Segment: what a click
	 * selects, and what its card shows while resolution is rebuilt (#848).
	 */
	unit: v.optional(storedUnitValidator),
	/** What jev judged while Luna writes the headword; absent once Grammar is (#1329). */
	judged: v.optional(resolutionJudgedProjectionValidator),
	grammar: v.optional(resolutionGrammarProjectionValidator),
	reading: v.optional(resolutionReadingProjectionValidator),
	updatedAt: v.number(),
});

/**
 * The validator stores Family and Kind as strings; the Note keeps the
 * per-Kind projections the Session was written from.
 */
export type ResolutionNote = Omit<
	Infer<typeof resolutionNoteValidator>,
	"judged" | "grammar" | "reading"
> & {
	judged?: ResolutionJudgedProjection;
	grammar?: ResolutionGrammarProjection;
	reading?: ResolutionReadingProjection;
};
type ResolutionNoteLifecycle = Infer<typeof resolutionNoteLifecycleValidator>;

export async function loadResolutionNote(
	ctx: QueryCtx,
	requestId: string,
): Promise<ResolutionNote | null> {
	if (requestId.length === 0 || requestId.length > MAX_IDENTIFIER_LENGTH) {
		return null;
	}
	const session = await ctx.db
		.query("resolutionSessions")
		.withIndex("by_request_id", (q) => q.eq("requestId", requestId))
		.unique();
	if (!session) return null;
	const completeAttestationId =
		session.lifecycle.state === "Terminal" &&
		session.lifecycle.outcome === "Complete"
			? session.attestationId
			: undefined;
	// The route is read from the rows, so a re-segmented Sentence (#861)
	// shows the clicked Segment where it stands now.
	const [sentence, segments, preloadedAttestation] = await Promise.all([
		ctx.db.get(session.sentenceId),
		loadStoredSegments(ctx, session.sentenceId),
		completeAttestationId
			? ctx.db.get(completeAttestationId)
			: Promise.resolve(null),
	]);
	const clicked = segments.find(
		(segment) => segment._id === session.segmentId,
	);
	if (!sentence || !clicked) return null;
	const committedMembers = session.attestationId
		? segments.filter(
				(segment) =>
					segment.attestationMembership?.attestationId ===
					session.attestationId,
			)
		: [];
	const [scroll, lifecycle] = await Promise.all([
		ctx.db.get(sentence.scrollId),
		resolutionNoteLifecycle(ctx, session, {
			attestation: preloadedAttestation,
			members: committedMembers,
		}),
	]);
	const route = {
		scrollId: sentence.scrollId,
		sentenceId: sentence._id,
		stitchedText: sentence.stitchedText,
		clickedSegmentIndex: clicked.index,
		selectedSegment: clicked.text,
	};
	const unit = unitsByMember(sentence.units).get(clicked.index);
	return {
		kind: "ResolutionNote",
		target: { kind: "Resolution", requestId },
		lifecycle,
		route,
		source: resolutionSource({
			session,
			clicked,
			segments,
			committedMembers,
			unit,
			scrollTitle: scrollTitle(
				scroll ?? { sourceText: sentence.stitchedText },
			),
		}),
		...(unit ? { unit } : {}),
		// The Session stores what projectJudgedGrammar,
		// projectResolutionGrammar and projectResolutionReading produced.
		...(session.judged && !session.grammar
			? { judged: session.judged as ResolutionJudgedProjection }
			: {}),
		...(session.grammar
			? { grammar: session.grammar as ResolutionGrammarProjection }
			: {}),
		...(session.reading
			? { reading: session.reading as ResolutionReadingProjection }
			: {}),
		updatedAt: session.updatedAt,
	};
}

/**
 * The members are the committed ones once the occurrence exists, the ones
 * Grammar chose while the run is pending, and before that the clicked
 * Segment's stored unit, or the clicked Segment alone without one.
 */
function resolutionSource({
	session,
	clicked,
	segments,
	committedMembers,
	unit,
	scrollTitle,
}: {
	readonly session: ResolutionSession;
	readonly clicked: Doc<"segments">;
	readonly segments: readonly Doc<"segments">[];
	readonly committedMembers: readonly Doc<"segments">[];
	readonly unit: StoredUnit | undefined;
	readonly scrollTitle: string;
}): ResolutionSource {
	const encounterMembers =
		session.grammaticalCheckpoint?.encounter.target.memberSegmentIndices;
	let memberSegmentIndices = unit ? [...unit.segments] : [clicked.index];
	if (committedMembers.length > 0) {
		memberSegmentIndices = committedMembers.map(({ index }) => index);
	} else if (encounterMembers) {
		// Encounter indices are stored indices: both hold a fused word's pieces.
		memberSegmentIndices = [...encounterMembers];
	}
	return {
		segments: segments.map(({ kind, text }) => ({ kind, text })),
		memberSegmentIndices,
		scrollTitle,
	};
}

async function resolutionNoteLifecycle(
	ctx: QueryCtx,
	session: ResolutionSession,
	preloaded?: {
		readonly attestation?: Doc<"attestations"> | null;
		readonly members?: readonly Doc<"segments">[];
	},
): Promise<ResolutionNoteLifecycle> {
	const { lifecycle } = session;
	if (lifecycle.state === "Active") return lifecycle;
	switch (lifecycle.outcome) {
		case "Complete": {
			const { readingId, attestationId } = session;
			if (!readingId || !attestationId)
				throw new Error(
					"A complete Resolution Session must name its Reading and Attestation.",
				);
			const canonical = await loadCanonicalOccurrence(
				ctx,
				attestationId,
				preloaded,
			);
			return {
				state: "Terminal",
				progress: "Committing",
				outcome: "Complete",
				attestationId,
				readingId,
				...(canonical ? { canonical } : {}),
			};
		}
		case "Unresolved":
			return {
				state: "Terminal",
				progress: lifecycle.progress,
				outcome: "Unresolved",
			};
		case "PermanentFailure":
			return {
				state: "Terminal",
				progress: lifecycle.progress,
				outcome: "PermanentFailure",
				failureCode: session.failureCode ?? "Internal",
				diagnosticId: session.diagnosticId ?? session.requestId,
				message:
					session.failureMessage ??
					"Resolution could not be completed.",
			};
	}
}

/**
 * The canonical Reading, Lemma and Surface a committed occurrence opens, and
 * which of its steps the Deck deals, or null when its rows are missing or
 * disagree. Segment Selection's fast path and the Resolution Note both read
 * it.
 */
export async function loadCanonicalOccurrence(
	ctx: QueryCtx,
	attestationId: Id<"attestations">,
	preloaded?: {
		readonly attestation?: Doc<"attestations"> | null;
		readonly members?: readonly Doc<"segments">[];
	},
): Promise<Infer<typeof canonicalOccurrenceValidator> | null> {
	const attestation =
		preloaded?.attestation !== undefined
			? preloaded.attestation
			: await ctx.db.get(attestationId);
	if (!attestation) return null;
	const [reading, surface] = await Promise.all([
		ctx.db.get(attestation.readingId),
		ctx.db.get(attestation.surfaceId),
	]);
	if (
		!reading ||
		!surface ||
		surface.lemmaId !== reading.lemmaId ||
		!isSupportedTargetLanguage(surface.language)
	)
		return null;
	const [lemma, members, readings] = await Promise.all([
		ctx.db.get(reading.lemmaId),
		preloaded?.members !== undefined
			? Promise.resolve(preloaded.members)
			: ctx.db
					.query("segments")
					.withIndex("by_attestation_id", (q) =>
						q.eq(
							"attestationMembership.attestationId",
							attestationId,
						),
					)
					.take(2),
		ctx.db
			.query("readings")
			.withIndex("by_lemma_id", (q) => q.eq("lemmaId", reading.lemmaId))
			.take(2),
	]);
	if (!lemma) return null;
	return {
		readingId: reading._id,
		lemmaId: reading.lemmaId,
		surfaceId: surface._id,
		surfaceLanguage: surface.language,
		normalizedSurface: surface.normalizedSurface,
		attestationId,
		steps: {
			attestation: attestationSaysSomething(
				members.map(({ attestationMembership }) => ({
					orthography:
						attestationMembership?.orthography ?? "Standard",
				})),
			),
			surface: surfaceSaysSomething(
				presentSurface(surfaceValue(surface, lemma)),
			),
			lemma: lemmaSaysSomething(readings.length),
		},
	};
}
