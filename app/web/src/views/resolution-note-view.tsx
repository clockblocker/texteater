import { convexQuery } from "@convex-dev/react-query";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMutation as useConvexMutation } from "convex/react";
import { Button, NoteFrame } from "lego";
import { useEffect } from "react";
import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import {
	ResolvingReadingHeading,
	resolvingAttestationCaption,
	resolvingAttestationNoteParts,
	resolvingUnitTitle,
} from "@/notes";
import { prefetchCardNotes } from "@/views/card-note-prefetch";
import { NotFoundView } from "@/views/not-found-view";
import {
	type ResolutionNote,
	resolutionDeckCards,
} from "@/views/resolution-deck";
import {
	ResolvingReadingNote,
	resolvingWords,
} from "@/views/resolving-reading-note";
import {
	PlacedNoteSkeleton,
	useNotePart,
	useOwnsNoteEffects,
} from "@/workspace/note-part";
import { useWorkspaceInteraction } from "@/workspace/workspace-controller";
import type {
	ResolutionStepTarget,
	ResolvingReadingSeed,
	UnitRoute,
} from "@/workspace/workspace-subject";
import { api } from "../../convex/_generated/api";
import { SCROLL_TARGET_LANGUAGE } from "../../shared/supported-target-language";

type Presentation = "Card" | "Sheet";

export function ResolutionStepNoteView({
	target,
	presentation = "Sheet",
	unitRoute,
	initialSeed,
}: {
	target: ResolutionStepTarget;
	presentation?: Presentation;
	/** The clicked unit's route, from the Segment Selection that dealt this Card. */
	unitRoute?: UnitRoute;
	/** Client-side click seed so Frame 0 renders real words and SourceQuote. */
	initialSeed?: ResolvingReadingSeed;
}) {
	const visitorId = useAnonymousVisitorId();
	const retryResolution = useConvexMutation(
		api.resolutionSessions.retryResolution,
	);
	const noteQuery = useQuery(
		convexQuery(api.resolutionSessions.getResolutionNote, {
			requestId: target.requestId,
		}),
	);
	const note: ResolutionNote | null = noteQuery.data ?? null;
	useResolutionDeck(note);

	if (!noteQuery.isPending && !note) {
		return (
			<NotFoundView
				title="Resolution not found"
				description="This Resolution Session does not exist or is no longer active."
			/>
		);
	}
	return (
		<ResolutionStepNoteFrame
			stepKind={target.stepKind}
			requestId={target.requestId}
			presentation={presentation}
			note={note}
			unitRoute={unitRoute}
			initialSeed={initialSeed}
			onRetry={() =>
				retryResolution({ requestId: target.requestId, visitorId })
			}
		/>
	);
}

/**
 * Reconciles the Deck holding this Resolution's Cards in one single atomic
 * batch once the Session reaches `Terminal / Complete` (Decision A2). While
 * running, the Deck stays a calm 1-card view; at commit, every canonical Note
 * is prefetched under its exact view query key before `ReconcileDeck` swaps
 * the front Card in place and appends all Tail Cards together.
 */
export function useResolutionDeck(note: ResolutionNote | null) {
	const { presentCards } = useWorkspaceInteraction();
	const ownsEffects = useOwnsNoteEffects();
	const queryClient = useQueryClient();
	const visitorId = useAnonymousVisitorId();
	useEffect(() => {
		if (
			!note ||
			!ownsEffects ||
			note.lifecycle.state !== "Terminal" ||
			note.lifecycle.outcome !== "Complete"
		) {
			return;
		}
		const cards = resolutionDeckCards(note);
		let current = true;
		void prefetchCardNotes(queryClient, visitorId, cards).then(() => {
			if (current) presentCards(cards);
		});
		return () => {
			current = false;
		};
	}, [note, ownsEffects, presentCards, queryClient, visitorId]);
}

/** Whether the Session ended without an occurrence: Unresolved, or failed for good. */
export function failedSession(note: ResolutionNote): boolean {
	return (
		note.lifecycle.state === "Terminal" &&
		note.lifecycle.outcome !== "Complete"
	);
}

/**
 * A step of a running Resolution, each the eventual Note itself, fed what
 * the Session knows so far. The Reading step also shows a Session that
 * ended without an occurrence.
 */
export function ResolutionStepNoteFrame({
	stepKind,
	requestId,
	presentation,
	note,
	unitRoute,
	initialSeed,
	onRetry,
}: {
	stepKind: ResolutionStepTarget["stepKind"];
	requestId: string;
	presentation: Presentation;
	/** Null until the Session's first result arrives. */
	note: ResolutionNote | null;
	unitRoute?: UnitRoute;
	initialSeed?: ResolvingReadingSeed;
	onRetry?: () => Promise<unknown>;
}) {
	if (stepKind === "Attestation")
		return (
			<ResolvingAttestationNote note={note} presentation={presentation} />
		);
	if (note && failedSession(note))
		return (
			<ResolutionFailure
				note={note}
				presentation={presentation}
				onRetry={onRetry}
			/>
		);
	return (
		<ResolvingReadingNote
			resolving={{
				requestId,
				note,
				...(unitRoute ? { unitRoute } : {}),
				...(initialSeed ? { initialSeed } : {}),
			}}
			presentation={presentation}
		/>
	);
}

/** The Attestation step: the clicked words and their sentence, what they read as on the way. */
function ResolvingAttestationNote({
	note,
	presentation,
}: {
	note: ResolutionNote | null;
	presentation: Presentation;
}) {
	const part = useNotePart();
	const { follow } = useWorkspaceInteraction();
	if (!note)
		return (
			<PlacedNoteSkeleton
				kind="Attestation"
				presentation={presentation}
			/>
		);
	const language =
		note.unit && note.unit.route !== "Unresolved"
			? note.unit.route.language
			: SCROLL_TARGET_LANGUAGE;
	const parts = resolvingAttestationNoteParts({
		title: resolvingUnitTitle(note),
		caption: resolvingAttestationCaption(note),
		segments: note.source.segments,
		memberSegmentIndices: note.source.memberSegmentIndices,
		language,
		settled: failedSession(note),
		presentation,
		follow: () =>
			follow({
				kind: "Scroll",
				scrollId: note.route.scrollId,
				title: note.source.scrollTitle,
			}),
	});
	if (part === "heading") return parts.heading;
	return part === "body" ? parts.body : parts.note;
}

/**
 * A Session that ended without an occurrence, in its Reading Card: the
 * clicked words, still, and why. A Session that failed for good can be
 * retried; an Unresolved unit cannot.
 */
export function ResolutionFailure({
	note,
	presentation,
	onRetry,
}: {
	note: ResolutionNote;
	presentation: Presentation;
	onRetry?: () => Promise<unknown>;
}) {
	const part = useNotePart();
	const { lifecycle } = note;
	const heading = (
		<ResolvingReadingHeading
			words={resolvingWords(note)}
			resolving={false}
		/>
	);
	if (part === "heading") return heading;
	const failureState =
		lifecycle.state === "Terminal" &&
		lifecycle.outcome === "PermanentFailure"
			? "failed"
			: "unresolved";
	return (
		<NoteFrame
			mode={presentation === "Card" ? "card" : "sheet"}
			underHeading={part !== null}
			frameAs={part === null ? "article" : "div"}
			frameClassName="flex flex-col gap-3"
			data-note-presentation={presentation}
			data-reading-state={failureState}
			data-request-id={note.target.requestId}
		>
			{part === null ? heading : null}
			{lifecycle.state === "Terminal" &&
			lifecycle.outcome === "PermanentFailure" ? (
				<div className="flex flex-col items-start gap-3">
					<p className="text-sm text-destructive" role="alert">
						{lifecycle.message}
					</p>
					<p className="text-xs text-ink-muted">
						Diagnostic reference: {lifecycle.diagnosticId}
					</p>
					{onRetry ? (
						<Button type="button" onClick={() => void onRetry()}>
							Retry resolution
						</Button>
					) : null}
				</div>
			) : (
				<p className="text-sm text-ink-muted" role="status">
					{note.unit
						? "This unit could not be resolved."
						: "This Segment could not be resolved."}
				</p>
			)}
		</NoteFrame>
	);
}
