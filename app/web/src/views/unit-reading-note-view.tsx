import { convexQuery } from "@convex-dev/react-query";
import { useQuery } from "@tanstack/react-query";
import { useMutation } from "convex/react";
import type { ReactNode } from "react";
import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import { readingNoteQueryArgs } from "@/lib/note-queries";
import {
	type NoteDataFor,
	NoteSkeletonFor,
	type ReadingArrivalCues,
	ResolvingReadingHeading,
	renderNoteParts,
} from "@/notes";
import { NoteHeadingSkeleton, PlainTitle } from "@/presentation/heading";
import {
	PresentationLayout,
	usePresentationHost,
} from "@/presentation/presentation-content";
import { NotFoundBody } from "@/views/not-found-view";
import type { ResolutionNote } from "@/views/resolution-deck";
import {
	failedSession,
	ResolutionFailureBody,
	useResolutionDeck,
} from "@/views/resolution-note-view";
import {
	resolvingReadingNoteData,
	resolvingWords,
} from "@/views/resolving-reading-note";
import { useWorkspaceInteraction } from "@/workspace/workspace-controller";
import type {
	ResolvingReadingSeed,
	UnitRoute,
} from "@/workspace/workspace-subject";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import {
	DEFAULT_KNOWLEDGE_SETTINGS,
	type KnowledgePreferences,
} from "../../shared/knowledge-preferences";
import type { ReadingNoteTarget } from "../../shared/navigation";
import {
	autoSpokenCitationForNote,
	missingEnabledTranslationLanguages,
	READONLY_PERSONAL_ANNOTATION,
	ReadingNoteBody,
	type UnitReadingNote,
} from "./unit-reading-note-body";
import { useReadingArrivalCues } from "./use-reading-arrival-cues";

export { autoSpokenCitationForNote, missingEnabledTranslationLanguages };

export type UnitReadingNoteTarget =
	| ReadingNoteTarget
	| {
			readonly kind: "ResolutionStep";
			readonly requestId: string;
			readonly stepKind: "Reading";
	  };

const EMPTY_SOURCE_CONTEXTS = {
	items: [] as readonly UnitReadingNote["sourceContexts"]["page"][number][],
	hasMore: false,
	isLoading: false,
	error: null,
	loadMore: null,
};

function resolveReadingSlot({
	fallback,
	activeNoteData,
	hosted,
	presentation,
	knowledgeSettings,
	arrival,
	storedNote,
	follow,
	visitorId,
	activeRequestId,
	settingsLoaded,
	hasDeckTail,
}: {
	readonly fallback: {
		readonly heading: ReactNode;
		readonly body: ReactNode;
	} | null;
	readonly activeNoteData: NoteDataFor<"Reading"> | null;
	readonly hosted: boolean;
	readonly presentation: "Card" | "Sheet";
	readonly knowledgeSettings: KnowledgePreferences;
	readonly arrival: ReadingArrivalCues;
	readonly storedNote: UnitReadingNote | null;
	readonly follow: ReturnType<typeof useWorkspaceInteraction>["follow"];
	readonly visitorId: string;
	readonly activeRequestId?: string;
	readonly settingsLoaded: boolean;
	readonly hasDeckTail?: boolean;
}): { readonly heading: ReactNode; readonly body: ReactNode } {
	if (fallback || !activeNoteData) {
		return {
			heading: fallback?.heading ?? null,
			body: fallback?.body ?? null,
		};
	}
	const heading = hosted
		? renderNoteParts({
				noteData: activeNoteData,
				capabilities: {
					presentation,
					knowledgeSettings,
					sourceContexts: EMPTY_SOURCE_CONTEXTS,
					personalAnnotation: READONLY_PERSONAL_ANNOTATION,
					arrival,
					follow: storedNote ? follow : () => {},
				},
			}).heading
		: null;
	return {
		heading,
		body: (
			<ReadingNoteBody
				visitorId={visitorId}
				presentation={presentation}
				hosted={hosted}
				activeNote={activeNoteData}
				storedNote={storedNote}
				activeRequestId={activeRequestId}
				knowledgeSettings={knowledgeSettings}
				settingsLoaded={settingsLoaded}
				hasDeckTail={hasDeckTail}
				arrival={arrival}
			/>
		),
	};
}

function resolveReadingFallback({
	isResolvingStep,
	resolutionPending,
	resolutionNote,
	storedPending,
	storedNote,
	hasActiveNote,
	presentation,
	hosted,
	onRetry,
}: {
	readonly isResolvingStep: boolean;
	readonly resolutionPending: boolean;
	readonly resolutionNote: ResolutionNote | null;
	readonly storedPending: boolean;
	readonly storedNote: UnitReadingNote | null;
	readonly hasActiveNote: boolean;
	readonly presentation: "Card" | "Sheet";
	readonly hosted: boolean;
	readonly onRetry: () => Promise<unknown>;
}): { readonly heading: ReactNode; readonly body: ReactNode } | null {
	if (isResolvingStep && !resolutionPending && !resolutionNote) {
		return {
			heading: hosted ? (
				<PlainTitle>Resolution not found</PlainTitle>
			) : null,
			body: (
				<NotFoundBody
					title="Resolution not found"
					description="This Resolution Session does not exist or is no longer active."
				/>
			),
		};
	}
	if (isResolvingStep && resolutionNote && failedSession(resolutionNote)) {
		return {
			heading: hosted ? (
				<ResolvingReadingHeading
					words={resolvingWords(resolutionNote)}
					resolving={false}
				/>
			) : null,
			body: (
				<ResolutionFailureBody
					note={resolutionNote}
					presentation={presentation}
					hosted={hosted}
					onRetry={onRetry}
				/>
			),
		};
	}
	if (!isResolvingStep && !storedPending && !storedNote) {
		return {
			heading: hosted ? (
				<PlainTitle>Reading note not found</PlainTitle>
			) : null,
			body: (
				<NotFoundBody
					title="Reading note not found"
					description="This Reading Note does not exist, was removed, or its Reading is not a supported Unit family."
				/>
			),
		};
	}
	if (!hasActiveNote) {
		return {
			heading: hosted ? <NoteHeadingSkeleton /> : null,
			body: (
				<NoteSkeletonFor
					kind="Reading"
					presentation={presentation}
					part={hosted ? "Body" : "Note"}
				/>
			),
		};
	}
	return null;
}

export function UnitReadingNoteView({
	target,
	presentation = "Sheet",
	resolutionRequestId,
	activeSurfaceId,
	activeAttestationId,
	hasDeckTail,
	unitRoute,
	initialSeed,
}: {
	presentation?: "Card" | "Sheet";
	target: UnitReadingNoteTarget;
	/** The Resolution this Reading was just committed from; keeps the slot unified if still loading. */
	resolutionRequestId?: string;
	/** Active Deck Surface for Click-1 Authored Guide evaluation (ADR 0058). */
	activeSurfaceId?: Id<"surfaces">;
	/** Active Deck Attestation for Click-1 Authored Guide evaluation (ADR 0058). */
	activeAttestationId?: Id<"attestations">;
	/** Whether the current click's Deck also dealt a Surface or Attestation Tail Card. */
	hasDeckTail?: boolean;
	/** Clicked unit's stored route while resolving. */
	unitRoute?: UnitRoute;
	/** Client-side click seed so Frame 0 renders real words and SourceQuote. */
	initialSeed?: ResolvingReadingSeed;
}) {
	const visitorId = useAnonymousVisitorId();
	const hosted = usePresentationHost() !== null;
	const { follow } = useWorkspaceInteraction();
	const retryResolution = useMutation(api.resolutionSessions.retryResolution);

	const isResolvingStep = target.kind === "ResolutionStep";
	const readingId = isResolvingStep ? undefined : target.readingId;
	const activeRequestId = isResolvingStep
		? target.requestId
		: resolutionRequestId;

	const storedNoteQuery = useQuery(
		convexQuery(
			api.readingNotes.get,
			readingId
				? readingNoteQueryArgs(visitorId, readingId, {
						activeSurfaceId,
						activeAttestationId,
					})
				: "skip",
		),
	);
	const needsResolutionQuery = Boolean(
		activeRequestId && (isResolvingStep || storedNoteQuery.isPending),
	);
	const resolutionNoteQuery = useQuery(
		convexQuery(
			api.resolutionSessions.getResolutionNote,
			needsResolutionQuery && activeRequestId
				? { requestId: activeRequestId }
				: "skip",
		),
	);
	const settingsQuery = useQuery(
		convexQuery(api.knowledgeSettings.get, { visitorId }),
	);

	const resolutionNote: ResolutionNote | null =
		resolutionNoteQuery.data ?? null;
	const storedNote: UnitReadingNote | null =
		storedNoteQuery.data?.kind === "Reading" ? storedNoteQuery.data : null;
	const knowledgeSettings = settingsQuery.data ?? DEFAULT_KNOWLEDGE_SETTINGS;
	const settingsLoaded =
		!settingsQuery.isPending && settingsQuery.data !== undefined;

	useResolutionDeck(isResolvingStep ? resolutionNote : null);

	const resolvingData = activeRequestId
		? resolvingReadingNoteData(
				{
					requestId: activeRequestId,
					note: resolutionNote,
					...(unitRoute ? { unitRoute } : {}),
					...(initialSeed ? { initialSeed } : {}),
				},
				{ animateArrivals: isResolvingStep },
			)
		: null;
	const activeNoteData: NoteDataFor<"Reading"> | null =
		storedNote ?? resolvingData;
	const arrival = useReadingArrivalCues({
		isResolvingStep,
		resolutionNote,
		activeNoteData,
		knowledgeSettings,
	});

	const fallback = resolveReadingFallback({
		isResolvingStep,
		resolutionPending: resolutionNoteQuery.isPending,
		resolutionNote,
		storedPending: storedNoteQuery.isPending,
		storedNote,
		hasActiveNote: activeNoteData !== null,
		presentation,
		hosted,
		onRetry: () =>
			isResolvingStep
				? retryResolution({ requestId: target.requestId, visitorId })
				: Promise.resolve(),
	});

	const slot = resolveReadingSlot({
		fallback,
		activeNoteData,
		hosted,
		presentation,
		knowledgeSettings,
		arrival,
		storedNote,
		follow,
		visitorId,
		activeRequestId,
		settingsLoaded,
		hasDeckTail,
	});

	return (
		<PresentationLayout heading={slot.heading}>
			{slot.body}
		</PresentationLayout>
	);
}
