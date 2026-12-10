import type { FunctionReturnType } from "convex/server";
import type { api } from "../../convex/_generated/api";
import {
	attestationSaysSomething,
	unitSaysSomething,
} from "../../shared/click-story";
import type { WorkspaceCardTarget } from "../workspace/workspace-controller";
import type {
	ReadingNotePresentationContext,
	ResolutionStepKind,
	ResolvingReadingSeed,
	UnitRoute,
	WorkspaceTarget,
} from "../workspace/workspace-subject";

export type ResolutionNote = NonNullable<
	FunctionReturnType<typeof api.resolutionSessions.getResolutionNote>
>;
type ResolutionNoteLifecycle = ResolutionNote["lifecycle"];
type SegmentSelectionResult = FunctionReturnType<
	typeof api.resolutionSessions.selectSegment
>;

type CanonicalResolution = Extract<
	SegmentSelectionResult,
	{ kind: "Available" }
>["canonical"];

/**
 * A click's Deck, front first: the Reading in front, then its Lemma and
 * Surface, and the Attestation at the back. Every path that builds the Deck
 * keeps this one order, and deals only the Cards whose step says something
 * about how the click led to the Reading (shared/click-story.ts).
 *
 * A running Resolution keeps a calm single Reading step Card until it
 * reaches `Terminal / Complete`, then reconciles the front Reading Note and
 * all canonical Tail Cards (`Lemma?`, `Surface?`, `Attestation?`) in one
 * atomic batch after prefetch settles (Decision A2). A failed Session stays
 * on the single Reading step Card, which shows the failure.
 */
export function resolutionDeckCards(
	note: ResolutionNote,
): readonly WorkspaceCardTarget[] {
	const { lifecycle } = note;
	if (lifecycle.state === "Terminal" && lifecycle.outcome === "Complete") {
		return completedCards(note, lifecycle);
	}
	return [readingStep(note.target.requestId, knownUnitRoute(note))];
}

/**
 * Fallback Attestation check used only when a completed Session has no
 * canonical occurrence record (`!completion.canonical`).
 */
function attestationKnownToSay(note: ResolutionNote): boolean {
	const members = note.grammar?.members ?? note.judged?.members;
	return (
		unitSaysSomething(note.unit?.segments) ||
		(members !== undefined && attestationSaysSomething(members))
	);
}

/** The unit's stored route, when intake gave it one. */
export function knownUnitRoute(note: ResolutionNote): UnitRoute | undefined {
	const route = note.unit?.route;
	return route === undefined || route === "Unresolved" ? undefined : route;
}

function resolutionDeckCardKey(
	requestId: string,
	role: ResolutionStepKind | "Lemma" | "Surface",
): string {
	return `${requestId}:${role}`;
}

function readingStep(
	requestId: string,
	unitRoute: UnitRoute | undefined,
	initialSeed?: ResolvingReadingSeed,
): WorkspaceCardTarget {
	const presentationContext =
		unitRoute || initialSeed
			? {
					...(unitRoute ? { unitRoute } : {}),
					...(initialSeed ? { initialSeed } : {}),
				}
			: undefined;
	return {
		key: resolutionDeckCardKey(requestId, "Reading"),
		target: { kind: "ResolutionStep", requestId, stepKind: "Reading" },
		...(presentationContext ? { presentationContext } : {}),
	};
}

function completedCards(
	note: ResolutionNote,
	completion: Extract<ResolutionNoteLifecycle, { outcome: "Complete" }>,
): readonly WorkspaceCardTarget[] {
	const requestId = note.target.requestId;
	const { canonical } = completion;
	if (!canonical) {
		// Without the whole occurrence, only its Reading and Attestation are
		// known.
		const attestationDealt = attestationKnownToSay(note);
		return [
			canonicalCard(
				requestId,
				"Reading",
				{ kind: "Reading", readingId: completion.readingId },
				{
					resolutionRequestId: requestId,
					activeAttestationId: completion.attestationId,
					hasDeckTail: attestationDealt,
				},
			),
			...(attestationDealt
				? [
						canonicalCard(
							requestId,
							"Attestation",
							{
								kind: "Attestation",
								attestationId: completion.attestationId,
							},
							{
								clickedSegmentIndex:
									note.route.clickedSegmentIndex,
							},
						),
					]
				: []),
		];
	}
	return canonicalResolutionDeckCards(
		requestId,
		canonical,
		note.route.clickedSegmentIndex,
		{ resolutionRequestId: requestId },
	);
}

/**
 * The stored Notes of one occurrence whose steps say something, in the
 * Deck's order. A running Resolution deals the Reading, and the Attestation
 * when it says something, before commit; the Deck slots the Lemma and
 * Surface in at commit.
 */
function canonicalResolutionDeckCards(
	requestId: string,
	canonical: CanonicalResolution,
	/** The Segment the click landed on, which the Attestation's title emphasises. */
	clickedSegmentIndex: number,
	/** Set when the deck converges from a live Resolution, so the stored Reading Note can load behind the resolving one. */
	readingContext?: ReadingNotePresentationContext,
): readonly WorkspaceCardTarget[] {
	const { steps } = canonical;
	const reading = canonicalCard(
		requestId,
		"Reading",
		{
			kind: "Reading",
			readingId: canonical.readingId,
		},
		{
			...readingContext,
			activeSurfaceId: canonical.surfaceId,
			activeAttestationId: canonical.attestationId,
			hasDeckTail: steps.surface || steps.attestation,
		},
	);
	const lemma = canonicalCard(
		requestId,
		"Lemma",
		{ kind: "Lemma", lemmaId: canonical.lemmaId },
		{ activeReadingId: canonical.readingId },
	);
	const surface = canonicalCard(
		requestId,
		"Surface",
		{
			kind: "Surface",
			language: canonical.surfaceLanguage,
			normalizedSurface: canonical.normalizedSurface,
		},
		{
			activeAnalysisKey: canonical.surfaceId,
			activeReadingId: canonical.readingId,
		},
	);
	const attestation = canonicalCard(
		requestId,
		"Attestation",
		{ kind: "Attestation", attestationId: canonical.attestationId },
		{ clickedSegmentIndex },
	);
	return [
		reading,
		...(steps.lemma ? [lemma] : []),
		...(steps.surface ? [surface] : []),
		...(steps.attestation ? [attestation] : []),
	];
}

/**
 * The Deck a Segment Selection deals: a stored route's canonical Cards, or
 * the single front Reading step Card of the Session it started or joined,
 * seeded from the clicked Sentence so Frame 0 renders real words and quote.
 */
export function segmentSelectionDeckCards(
	requestId: string,
	result: SegmentSelectionResult,
	clickedSegmentIndex: number,
	initialSeed?: ResolvingReadingSeed,
): readonly WorkspaceCardTarget[] {
	if (result.kind === "Available")
		return canonicalResolutionDeckCards(
			requestId,
			result.canonical,
			clickedSegmentIndex,
		);
	const unitRoute =
		result.unitRoute === "Unresolved" ? undefined : result.unitRoute;
	return [readingStep(result.requestId, unitRoute, initialSeed)];
}

function canonicalCard(
	requestId: string,
	role: ResolutionStepKind | "Lemma" | "Surface",
	target: WorkspaceTarget,
	presentationContext?: WorkspaceCardTarget["presentationContext"],
): WorkspaceCardTarget {
	return {
		key: resolutionDeckCardKey(requestId, role),
		target,
		...(presentationContext ? { presentationContext } : {}),
	};
}
