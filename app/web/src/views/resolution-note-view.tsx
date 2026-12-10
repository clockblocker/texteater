import { convexQuery } from "@convex-dev/react-query";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMutation as useConvexMutation } from "convex/react";
import { Button, NoteFrame } from "lego";
import { type ReactNode, useEffect } from "react";
import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import {
	NoteSkeletonFor,
	ResolvingReadingHeading,
	renderNoteParts,
	resolvingAttestationCaption,
	resolvingAttestationNoteParts,
	resolvingUnitTitle,
} from "@/notes";
import { NoteHeadingSkeleton, PlainTitle } from "@/presentation/heading";
import {
	PresentationLayout,
	usePresentationHost,
} from "@/presentation/presentation-content";
import { prefetchCardNotes } from "@/views/card-note-prefetch";
import { NotFoundBody } from "@/views/not-found-view";
import {
	type ResolutionNote,
	resolutionDeckCards,
} from "@/views/resolution-deck";
import {
	ResolvingReadingNote,
	resolvingReadingNoteData,
	resolvingWords,
} from "@/views/resolving-reading-note";
import { useWorkspaceInteraction } from "@/workspace/workspace-controller";
import type {
	ResolutionStepTarget,
	ResolvingReadingSeed,
	UnitRoute,
} from "@/workspace/workspace-subject";
import { api } from "../../convex/_generated/api";
import { DEFAULT_KNOWLEDGE_SETTINGS } from "../../shared/knowledge-preferences";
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

	return (
		<ResolutionStepNoteFrame
			stepKind={target.stepKind}
			requestId={target.requestId}
			presentation={presentation}
			note={note}
			notFound={!noteQuery.isPending && !note}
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
	const queryClient = useQueryClient();
	const visitorId = useAnonymousVisitorId();
	useEffect(() => {
		if (
			note?.lifecycle.state !== "Terminal" ||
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
	}, [note, presentCards, queryClient, visitorId]);
}

/** Whether the Session ended without an occurrence: Unresolved, or failed for good. */
export function failedSession(note: ResolutionNote): boolean {
	return (
		note.lifecycle.state === "Terminal" &&
		note.lifecycle.outcome !== "Complete"
	);
}

function resolveAttestationSlot({
	note,
	presentation,
	hosted,
	follow,
}: {
	readonly note: ResolutionNote | null;
	readonly presentation: Presentation;
	readonly hosted: boolean;
	readonly follow: ReturnType<typeof useWorkspaceInteraction>["follow"];
}): { readonly heading: ReactNode; readonly body: ReactNode } {
	if (!note) {
		return {
			heading: hosted ? <NoteHeadingSkeleton /> : null,
			body: (
				<NoteSkeletonFor
					kind="Attestation"
					presentation={presentation}
					part={hosted ? "Body" : "Note"}
				/>
			),
		};
	}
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
	return {
		heading: hosted ? parts.heading : null,
		body: hosted ? parts.body : parts.note,
	};
}

function resolveReadingStepSlot({
	requestId,
	presentation,
	note,
	hosted,
	unitRoute,
	initialSeed,
	onRetry,
}: {
	readonly requestId: string;
	readonly presentation: Presentation;
	readonly note: ResolutionNote | null;
	readonly hosted: boolean;
	readonly unitRoute?: UnitRoute;
	readonly initialSeed?: ResolvingReadingSeed;
	readonly onRetry?: () => Promise<unknown>;
}): { readonly heading: ReactNode; readonly body: ReactNode } {
	if (note && failedSession(note)) {
		return {
			heading: hosted ? (
				<ResolvingReadingHeading
					words={resolvingWords(note)}
					resolving={false}
				/>
			) : null,
			body: (
				<ResolutionFailureBody
					note={note}
					presentation={presentation}
					hosted={hosted}
					onRetry={onRetry}
				/>
			),
		};
	}
	const noteData = resolvingReadingNoteData({
		requestId,
		note,
		...(unitRoute ? { unitRoute } : {}),
		...(initialSeed ? { initialSeed } : {}),
	});
	const heading = hosted
		? renderNoteParts({
				noteData,
				capabilities: {
					presentation,
					knowledgeSettings: DEFAULT_KNOWLEDGE_SETTINGS,
					sourceContexts: {
						items: noteData.sourceContexts.page,
						hasMore: false,
						isLoading: false,
						error: null,
						loadMore: null,
					},
					personalAnnotation: {
						isSaving: false,
						error: null,
						save: null,
					},
					follow: () => {},
				},
			}).heading
		: null;
	return {
		heading,
		body: (
			<ResolvingReadingNote
				noteData={noteData}
				presentation={presentation}
			/>
		),
	};
}

/**
 * A step of a running Resolution, each the eventual Note itself, fed what
 * the Session knows so far. Renders one top-level `<PresentationLayout>` across
 * every state so `[data-scroller]` stays mounted from Frame 0 through commit.
 */
export function ResolutionStepNoteFrame({
	stepKind,
	requestId,
	presentation,
	note,
	notFound = false,
	unitRoute,
	initialSeed,
	onRetry,
}: {
	stepKind: ResolutionStepTarget["stepKind"];
	requestId: string;
	presentation: Presentation;
	/** Null until the Session's first result arrives. */
	note: ResolutionNote | null;
	notFound?: boolean;
	unitRoute?: UnitRoute;
	initialSeed?: ResolvingReadingSeed;
	onRetry?: () => Promise<unknown>;
}) {
	const hosted = usePresentationHost() !== null;
	const { follow } = useWorkspaceInteraction();

	const slot = notFound
		? {
				heading: hosted ? (
					<PlainTitle>Resolution not found</PlainTitle>
				) : null,
				body: (
					<NotFoundBody
						title="Resolution not found"
						description="This Resolution Session does not exist or is no longer active."
					/>
				),
			}
		: stepKind === "Attestation"
			? resolveAttestationSlot({ note, presentation, hosted, follow })
			: resolveReadingStepSlot({
					requestId,
					presentation,
					note,
					hosted,
					unitRoute,
					initialSeed,
					onRetry,
				});

	return (
		<PresentationLayout heading={slot.heading}>
			{slot.body}
		</PresentationLayout>
	);
}

/**
 * Body of a Session that ended without an occurrence, in its Reading Card: the
 * clicked words, still, and why. A Session that failed for good can be
 * retried; an Unresolved unit cannot.
 */
export function ResolutionFailureBody({
	note,
	presentation,
	hosted,
	onRetry,
}: {
	readonly note: ResolutionNote;
	readonly presentation: Presentation;
	readonly hosted: boolean;
	readonly onRetry?: () => Promise<unknown>;
}) {
	const { lifecycle } = note;
	const failureState =
		lifecycle.state === "Terminal" &&
		lifecycle.outcome === "PermanentFailure"
			? "failed"
			: "unresolved";
	return (
		<NoteFrame
			form={presentation === "Card" ? "card" : "sheet"}
			underHeading={hosted}
			frameAs={hosted ? "div" : "article"}
			frameClassName="flex flex-col gap-3"
			data-note-presentation={presentation}
			data-reading-state={failureState}
			data-request-id={note.target.requestId}
		>
			{hosted ? null : (
				<ResolvingReadingHeading
					words={resolvingWords(note)}
					resolving={false}
				/>
			)}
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
