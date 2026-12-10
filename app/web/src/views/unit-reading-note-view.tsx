import { convexQuery } from "@convex-dev/react-query";
import { useAtomSet } from "@effect/atom-react";
import {
	useQuery,
	useMutation as useReactQueryMutation,
} from "@tanstack/react-query";
import { useAction, useConvex, useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { translationLanguageValues } from "dumrel";
import type * as Dumrel from "dumrel/types";
import { useCallback, useEffect, useRef } from "react";
import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import { useSegmentSelection } from "@/hooks/use-segment-selection";
import { useTtsPlayer } from "@/hooks/use-tts-player";
import { useAudioPreferences } from "@/lib/audio-preferences";
import { readingNoteQueryArgs } from "@/lib/note-queries";
import { visitorErrorMessage } from "@/lib/visitor-error";
import {
	citationFor,
	citationText,
	citedNoteReading,
	isPrimaryMeaningPending,
	type NoteDataFor,
	type PronounExplainTarget,
	type ReadingArrivalCues,
} from "@/notes";
import { NotFoundView } from "@/views/not-found-view";
import { usePaginatedNoteLoading } from "@/views/paginated-note-loading";
import {
	createExplainPronounRequest,
	explainPronounRequestAtom,
} from "@/views/pronoun-explainer-atoms";
import type { ResolutionNote } from "@/views/resolution-deck";
import {
	failedSession,
	ResolutionFailure,
	useResolutionDeck,
} from "@/views/resolution-note-view";
import { resolvingReadingNoteData } from "@/views/resolving-reading-note";
import {
	PlacedNote,
	PlacedNoteSkeleton,
	useNotePart,
	useOwnsNoteEffects,
} from "@/workspace/note-part";
import { useWorkspaceInteraction } from "@/workspace/workspace-controller";
import type {
	ResolvingReadingSeed,
	UnitRoute,
	WorkspaceTarget,
} from "@/workspace/workspace-subject";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import {
	DEFAULT_KNOWLEDGE_SETTINGS,
	type KnowledgePreferences,
} from "../../shared/knowledge-preferences";
import type { ReadingNoteTarget } from "../../shared/navigation";
import {
	isTtsLanguage,
	spokenCitationFor,
	type TtsLanguage,
} from "../../shared/spoken-citation";

type UnitReadingNote = Extract<
	NonNullable<FunctionReturnType<typeof api.readingNotes.get>>,
	{ readonly kind: "Reading" }
>;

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

const READONLY_PERSONAL_ANNOTATION = {
	isSaving: false,
	error: null,
	save: null,
};

/** Enabled translation languages missing from a Reading Note's stored Knowledge. */
export function missingEnabledTranslationLanguages(
	translations: UnitReadingNote["knowledge"]["translations"],
	enabled: KnowledgePreferences["translations"],
): readonly Dumrel.TranslationLanguage[] {
	return translationLanguageValues.filter(
		(language) =>
			enabled[language] && (translations?.[language]?.length ?? 0) === 0,
	);
}

/** Computes the citation text spoken on mount when speak-on-click is enabled (#1393). */
export function autoSpokenCitationForNote(note: {
	readonly reading: {
		readonly lemma: {
			readonly language: string;
			readonly family: string;
			readonly kind: string;
			readonly canonicalForm: string;
			readonly coreFeatures: unknown;
		};
		readonly emojiDescription: string;
	};
	readonly knowledge: {
		readonly displayForm?: string | null;
		readonly valency?: UnitReadingNote["knowledge"]["valency"];
	};
}): { readonly language: TtsLanguage; readonly text: string } | null {
	const { language } = note.reading.lemma;
	if (!isTtsLanguage(language)) return null;
	const cited = citationText(citationFor(language)(citedNoteReading(note)));
	const spoken = spokenCitationFor(
		note.reading.lemma,
		cited,
		note.knowledge.displayForm,
	);
	return spoken ? { language, text: spoken } : null;
}

function useReadingArrivalCues({
	isResolvingStep,
	resolutionNote,
	activeNoteData,
	knowledgeSettings,
}: {
	readonly isResolvingStep: boolean;
	readonly resolutionNote: ResolutionNote | null;
	readonly activeNoteData: NoteDataFor<"Reading"> | null;
	readonly knowledgeSettings: KnowledgePreferences;
}): ReadingArrivalCues {
	const beat1Settled = Boolean(
		resolutionNote?.grammar && resolutionNote.reading?.emojiDescription,
	);
	const meaningPending = activeNoteData
		? isPrimaryMeaningPending(activeNoteData, knowledgeSettings)
		: false;
	const knowledgeIncomplete = activeNoteData
		? activeNoteData.knowledgeState.status !== "Full"
		: false;

	const startedResolvingRef = useRef(isResolvingStep);
	const beat1SettledBeforeCommitRef = useRef(false);
	const mountedRef = useRef(false);
	const sawPendingMeaningRef = useRef(meaningPending);
	const sawIncompleteKnowledgeRef = useRef(
		isResolvingStep || knowledgeIncomplete,
	);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- tracks mounted resolution milestones so Beat 1, Beat 2, and secondary blocks each fade in once without replaying across commit
	useEffect(() => {
		mountedRef.current = true;
		if (isResolvingStep && beat1Settled) {
			beat1SettledBeforeCommitRef.current = true;
		}
		if (meaningPending) {
			sawPendingMeaningRef.current = true;
		}
		if (knowledgeIncomplete) {
			sawIncompleteKnowledgeRef.current = true;
		}
	}, [beat1Settled, isResolvingStep, knowledgeIncomplete, meaningPending]);

	return {
		headword:
			!isResolvingStep &&
			startedResolvingRef.current &&
			!beat1SettledBeforeCommitRef.current,
		meaning: !meaningPending && sawPendingMeaningRef.current,
		secondary: mountedRef.current && sawIncompleteKnowledgeRef.current,
	};
}

function renderReadingFallback({
	isResolvingStep,
	resolutionPending,
	resolutionNote,
	storedPending,
	storedNote,
	hasActiveNote,
	presentation,
	onRetry,
}: {
	readonly isResolvingStep: boolean;
	readonly resolutionPending: boolean;
	readonly resolutionNote: ResolutionNote | null;
	readonly storedPending: boolean;
	readonly storedNote: UnitReadingNote | null;
	readonly hasActiveNote: boolean;
	readonly presentation: "Card" | "Sheet";
	readonly onRetry: () => Promise<unknown>;
}) {
	if (isResolvingStep && !resolutionPending && !resolutionNote) {
		return (
			<NotFoundView
				title="Resolution not found"
				description="This Resolution Session does not exist or is no longer active."
			/>
		);
	}
	if (isResolvingStep && resolutionNote && failedSession(resolutionNote)) {
		return (
			<ResolutionFailure
				note={resolutionNote}
				presentation={presentation}
				onRetry={onRetry}
			/>
		);
	}
	if (!isResolvingStep && !storedPending && !storedNote) {
		return (
			<NotFoundView
				title="Reading note not found"
				description="This Reading Note does not exist, was removed, or its Reading is not a supported Unit family."
			/>
		);
	}
	if (!hasActiveNote) {
		return (
			<PlacedNoteSkeleton kind="Reading" presentation={presentation} />
		);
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
	const part = useNotePart();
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

	const fallback = renderReadingFallback({
		isResolvingStep,
		resolutionPending: resolutionNoteQuery.isPending,
		resolutionNote,
		storedPending: storedNoteQuery.isPending,
		storedNote,
		hasActiveNote: activeNoteData !== null,
		presentation,
		onRetry: () =>
			isResolvingStep
				? retryResolution({ requestId: target.requestId, visitorId })
				: Promise.resolve(),
	});
	if (fallback || !activeNoteData) return fallback;

	if (part === "heading") {
		return (
			<PlacedNote
				input={{
					noteData: activeNoteData,
					capabilities: {
						presentation,
						knowledgeSettings,
						sourceContexts: EMPTY_SOURCE_CONTEXTS,
						personalAnnotation: READONLY_PERSONAL_ANNOTATION,
						arrival,
						follow: storedNote ? follow : () => {},
					},
				}}
			/>
		);
	}

	return (
		<ReadingNoteBody
			visitorId={visitorId}
			presentation={presentation}
			activeNote={activeNoteData}
			storedNote={storedNote}
			knowledgeSettings={knowledgeSettings}
			settingsLoaded={settingsLoaded}
			hasDeckTail={hasDeckTail}
			arrival={arrival}
		/>
	);
}

function ReadingNoteBody({
	presentation,
	visitorId,
	activeNote,
	storedNote,
	knowledgeSettings,
	settingsLoaded,
	hasDeckTail,
	arrival,
}: {
	readonly presentation: "Card" | "Sheet";
	readonly visitorId: string;
	readonly activeNote: NoteDataFor<"Reading">;
	readonly storedNote: UnitReadingNote | null;
	readonly knowledgeSettings: KnowledgePreferences;
	readonly settingsLoaded: boolean;
	readonly hasDeckTail?: boolean;
	readonly arrival: ReadingArrivalCues;
}) {
	const { follow } = useWorkspaceInteraction();
	const dismissGuide = useMutation(api.guides.dismiss);
	const reopenGuide = useMutation(api.guides.reopen);
	const requestPronounExplain = useAtomSet(explainPronounRequestAtom);
	const explainPronoun = useCallback(
		(explainTarget: PronounExplainTarget) => {
			requestPronounExplain(createExplainPronounRequest(explainTarget));
		},
		[requestPronounExplain],
	);
	const segmentSelection = useSegmentSelection(visitorId);
	const convex = useConvex();
	const updatePersonalAnnotation = useMutation(
		api.personalAnnotations.update,
	);
	const ensureKnowledge = useMutation(
		api.knowledgeGeneration.ensureForReading,
	);
	const ensureShadowPromotions = useAction(
		api.shadowPromotionActions.ensureShadowPromotions,
	);
	const followAlternative = useMutation(
		api.reviewedNavigation.followGrammaticalAlternative,
	);
	const readingId =
		storedNote?.target.readingId ?? activeNote.target.readingId;
	const alternativeMutation = useReactQueryMutation({
		mutationFn: async (readingKey: string) => {
			const nextReadingId = await followAlternative({
				sourceReadingId: readingId,
				readingKey,
			});
			follow({ kind: "Reading", readingId: nextReadingId });
		},
	});
	const personalAnnotationMutation = useReactQueryMutation({
		mutationFn: updatePersonalAnnotation,
	});
	const loadSourceContextPage = useCallback(
		(cursor: string) =>
			convex.query(api.readingNotes.sourceContexts, {
				readingId,
				visitorId,
				cursor,
			}),
		[convex, readingId, visitorId],
	);
	const paginated = usePaginatedNoteLoading(
		activeNote,
		loadSourceContextPage,
	);
	const isCurrentPaginated =
		paginated.note.target.readingId === activeNote.target.readingId;
	const loadedNote: NoteDataFor<"Reading"> = storedNote
		? isCurrentPaginated
			? { ...storedNote, sourceContexts: paginated.note.sourceContexts }
			: storedNote
		: activeNote;
	const sourceContextsCapability = storedNote
		? isCurrentPaginated
			? {
					items: paginated.note.sourceContexts.page,
					...paginated.pagination,
				}
			: {
					items: storedNote.sourceContexts.page,
					hasMore: !storedNote.sourceContexts.isDone,
					isLoading: false,
					error: null,
					loadMore: null,
				}
		: {
				items: activeNote.sourceContexts.page,
				hasMore: false,
				isLoading: false,
				error: null,
				loadMore: null,
			};

	const attestationId = storedNote?.sourceContexts.page[0]?.attestationId;
	const ownsEffects = useOwnsNoteEffects();
	const { speakOnClick } = useAudioPreferences();
	const { available: ttsAvailable, play: playTts } = useTtsPlayer();
	const autoSpokenRef = useRef(false);
	const missingTranslationLanguages = storedNote
		? missingEnabledTranslationLanguages(
				storedNote.knowledge.translations,
				knowledgeSettings.translations,
			)
		: [];
	const missingTranslationKey = missingTranslationLanguages.join(",");
	const needsBaseKnowledge = storedNote
		? storedNote.knowledgeState.status !== "Full"
		: false;
	const knowledgeActivity = storedNote?.knowledgeState.activity ?? "Loading";
	const sawLoadingRef = useRef(false);
	const promotedScopeRef = useRef<string | null>(null);
	const ensuredRef = useRef<{
		readonly scopeKey: string;
		readonly base: boolean;
		readonly languages: ReadonlySet<Dumrel.TranslationLanguage>;
	} | null>(null);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- demands missing Knowledge once per committed Note mount or newly enabled uncovered translation while no run is active (including unencountered global Readings navigated via Relations or Lenses)
	useEffect(() => {
		if (!storedNote || !settingsLoaded || !ownsEffects) return;
		if (knowledgeActivity === "Loading") {
			sawLoadingRef.current = true;
			return;
		}
		if (knowledgeActivity === "Failed" && sawLoadingRef.current) return;
		const missing = missingTranslationKey
			? (missingTranslationKey.split(",") as Dumrel.TranslationLanguage[])
			: [];
		if (!needsBaseKnowledge && missing.length === 0) return;

		const scopeKey = `${visitorId}:${storedNote.target.readingId}:${attestationId ?? "global"}`;
		const prev =
			ensuredRef.current?.scopeKey === scopeKey
				? ensuredRef.current
				: null;
		const hasNewBase = needsBaseKnowledge && !prev?.base;
		const hasNewLanguage = missing.some(
			(language) => !prev?.languages.has(language),
		);
		if (prev && !hasNewBase && !hasNewLanguage) return;

		ensuredRef.current = {
			scopeKey,
			base: (prev?.base ?? false) || needsBaseKnowledge,
			languages: new Set([...(prev?.languages ?? []), ...missing]),
		};
		void ensureKnowledge({
			visitorId,
			readingId: storedNote.target.readingId,
			...(attestationId ? { attestationId } : {}),
		});
	}, [
		attestationId,
		ensureKnowledge,
		knowledgeActivity,
		missingTranslationKey,
		needsBaseKnowledge,
		ownsEffects,
		settingsLoaded,
		storedNote,
		visitorId,
	]);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- triggers one idempotent bounded shadow-promotion pass (K = 10, ADR 0059) when unpromoted incoming shadows wait on this Reading
	useEffect(() => {
		if (
			!storedNote ||
			!ownsEffects ||
			(storedNote.unpromotedIncomingCount ?? 0) <= 0
		) {
			return;
		}
		const scopeKey = `${visitorId}:${storedNote.target.readingId}`;
		if (promotedScopeRef.current === scopeKey) return;
		promotedScopeRef.current = scopeKey;
		void ensureShadowPromotions({
			readingId: storedNote.target.readingId,
			visitorId,
		}).catch(() => {});
	}, [ensureShadowPromotions, ownsEffects, storedNote, visitorId]);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- speaks the citation once when a newly dealt Reading Card has committed with speak-on-click enabled (never re-speaks on Card → Cover expansion)
	useEffect(() => {
		if (
			!storedNote ||
			!ownsEffects ||
			presentation !== "Card" ||
			autoSpokenRef.current
		)
			return;
		autoSpokenRef.current = true;
		if (!speakOnClick || !ttsAvailable) return;
		const spoken = autoSpokenCitationForNote(storedNote);
		if (!spoken) return;
		void playTts(
			{ language: spoken.language, scope: "citation", text: spoken.text },
			{ auto: true },
		);
	}, [
		ownsEffects,
		playTts,
		presentation,
		speakOnClick,
		storedNote,
		ttsAvailable,
	]);

	async function savePersonalAnnotation(text: string) {
		if (!storedNote) return;
		await personalAnnotationMutation.mutateAsync({
			visitorId,
			readingId: storedNote.target.readingId,
			text,
		});
	}

	const followFromResolving = (nextTarget: WorkspaceTarget) => {
		if (nextTarget.kind === "Scroll" && nextTarget.scrollId) {
			follow({
				kind: "Scroll",
				scrollId: nextTarget.scrollId,
				...(nextTarget.title ? { title: nextTarget.title } : {}),
			});
		}
	};

	const capabilities = storedNote
		? {
				grammaticalAlternatives: {
					follow: (readingKey: string) =>
						alternativeMutation.mutateAsync(readingKey),
					pending: alternativeMutation.isPending,
					error: alternativeMutation.error
						? "Could not open this form. Please retry."
						: null,
				},
				presentation,
				knowledgeSettings,
				sourceContexts: sourceContextsCapability,
				personalAnnotation: {
					isSaving: personalAnnotationMutation.isPending,
					error: personalAnnotationMutation.error
						? visitorErrorMessage(personalAnnotationMutation.error)
						: null,
					save: savePersonalAnnotation,
				},
				// Only a Sheet reads the definition or phraseme breakdown as a Sentence; a Card keeps prose/links.
				...(presentation === "Sheet"
					? {
							definition: {
								selectedSegmentKey:
									segmentSelection.selectedSegmentKey,
								error: segmentSelection.error,
								selectSegment: segmentSelection.select,
							},
							breakdown: {
								selectedSegmentKey:
									segmentSelection.selectedSegmentKey,
								error: segmentSelection.error,
								selectSegment: segmentSelection.select,
							},
						}
					: { explainPronoun }),
				guides: {
					hasDeckTail,
					dismiss: (guideId: string) =>
						void dismissGuide({ guideId, visitorId }),
					reopen: (guideId: string) =>
						void reopenGuide({ guideId, visitorId }),
				},
				arrival,
				follow,
			}
		: {
				presentation,
				knowledgeSettings,
				sourceContexts: sourceContextsCapability,
				personalAnnotation: READONLY_PERSONAL_ANNOTATION,
				arrival,
				follow: followFromResolving,
			};

	return <PlacedNote input={{ noteData: loadedNote, capabilities }} />;
}
