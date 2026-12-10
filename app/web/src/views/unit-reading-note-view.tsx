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
import { visitorErrorMessage } from "@/lib/visitor-error";
import {
	citationFor,
	citationText,
	citedNoteReading,
	type PronounExplainTarget,
} from "@/notes";
import { NotFoundView } from "@/views/not-found-view";
import { usePaginatedNoteLoading } from "@/views/paginated-note-loading";
import {
	createExplainPronounRequest,
	explainPronounRequestAtom,
} from "@/views/pronoun-explainer-atoms";
import { ResolvingReadingNote } from "@/views/resolving-reading-note";
import {
	PlacedNote,
	PlacedNoteSkeleton,
	useOwnsNoteEffects,
} from "@/workspace/note-part";
import { useWorkspaceInteraction } from "@/workspace/workspace-controller";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import type { KnowledgePreferences } from "../../shared/knowledge-preferences";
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

export function UnitReadingNoteView({
	target,
	presentation = "Sheet",
	resolutionRequestId,
	activeSurfaceId,
	activeAttestationId,
	hasDeckTail,
}: {
	presentation?: "Card" | "Sheet";
	target: ReadingNoteTarget;
	/** The Resolution this Reading was just committed from; it stands in while the stored Note loads. */
	resolutionRequestId?: string;
	/** Active Deck Surface for Click-1 Authored Guide evaluation (ADR 0058). */
	activeSurfaceId?: Id<"surfaces">;
	/** Active Deck Attestation for Click-1 Authored Guide evaluation (ADR 0058). */
	activeAttestationId?: Id<"attestations">;
	/** Whether the current click's Deck also dealt a Surface or Attestation Tail Card. */
	hasDeckTail?: boolean;
}) {
	const visitorId = useAnonymousVisitorId();
	const noteQuery = useQuery(
		convexQuery(api.readingNotes.get, {
			readingId: target.readingId,
			visitorId,
			...(activeSurfaceId ? { activeSurfaceId } : {}),
			...(activeAttestationId ? { activeAttestationId } : {}),
		}),
	);
	const settingsQuery = useQuery(
		convexQuery(api.knowledgeSettings.get, { visitorId }),
	);

	if (noteQuery.isPending || settingsQuery.isPending) {
		return resolutionRequestId ? (
			<ResolvingReadingNoteStandIn
				requestId={resolutionRequestId}
				presentation={presentation}
			/>
		) : (
			<PlacedNoteSkeleton kind="Reading" presentation={presentation} />
		);
	}
	if (noteQuery.data?.kind !== "Reading" || !settingsQuery.data) {
		return (
			<NotFoundView
				title="Reading note not found"
				description="This Reading Note does not exist, was removed, or its Reading is not a supported Unit family."
			/>
		);
	}

	return (
		<ReadingNoteContainer
			key={noteQuery.data.target.readingId}
			visitorId={visitorId}
			presentation={presentation}
			note={noteQuery.data}
			knowledgeSettings={settingsQuery.data}
			hasDeckTail={hasDeckTail}
		/>
	);
}

/**
 * Keeps the resolving Reading Note on screen until the stored one arrives, so
 * the hand-off at commit swaps words into place instead of flashing bones.
 */
function ResolvingReadingNoteStandIn({
	requestId,
	presentation,
}: {
	requestId: string;
	presentation: "Card" | "Sheet";
}) {
	const noteQuery = useQuery(
		convexQuery(api.resolutionSessions.getResolutionNote, {
			requestId,
		}),
	);
	const note = noteQuery.data;
	if (!note?.grammar)
		return (
			<PlacedNoteSkeleton kind="Reading" presentation={presentation} />
		);
	return (
		<ResolvingReadingNote
			resolving={{ requestId, note }}
			presentation={presentation}
			animateArrivals={false}
		/>
	);
}

function ReadingNoteContainer({
	presentation,
	visitorId,
	note,
	knowledgeSettings,
	hasDeckTail,
}: {
	presentation: "Card" | "Sheet";
	visitorId: string;
	note: UnitReadingNote;
	knowledgeSettings: KnowledgePreferences;
	hasDeckTail?: boolean;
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
	const alternativeMutation = useReactQueryMutation({
		mutationFn: async (readingKey: string) => {
			const readingId = await followAlternative({
				sourceReadingId: note.target.readingId,
				readingKey,
			});
			follow({ kind: "Reading", readingId });
		},
	});
	const personalAnnotationMutation = useReactQueryMutation({
		mutationFn: updatePersonalAnnotation,
	});
	const loadSourceContextPage = useCallback(
		(cursor: string) =>
			convex.query(api.readingNotes.sourceContexts, {
				readingId: note.target.readingId,
				visitorId,
				cursor,
			}),
		[convex, note.target.readingId, visitorId],
	);
	const { note: loadedNote, pagination } = usePaginatedNoteLoading(
		note,
		loadSourceContextPage,
	);
	const attestationId = note.sourceContexts.page[0]?.attestationId;
	const ownsEffects = useOwnsNoteEffects();
	const { speakOnClick } = useAudioPreferences();
	const { available: ttsAvailable, play: playTts } = useTtsPlayer();
	const autoSpokenRef = useRef(false);
	const missingTranslationLanguages = missingEnabledTranslationLanguages(
		note.knowledge.translations,
		knowledgeSettings.translations,
	);
	const missingTranslationKey = missingTranslationLanguages.join(",");
	const needsBaseKnowledge = note.knowledgeState.status !== "Full";
	const knowledgeActivity = note.knowledgeState.activity;
	const sawLoadingRef = useRef(false);
	const promotedScopeRef = useRef<string | null>(null);
	const ensuredRef = useRef<{
		readonly scopeKey: string;
		readonly base: boolean;
		readonly languages: ReadonlySet<Dumrel.TranslationLanguage>;
	} | null>(null);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- demands missing Knowledge once per Note mount or newly enabled uncovered translation while no run is active (including unencountered global Readings navigated via Relations or Lenses)
	useEffect(() => {
		if (!ownsEffects) return;
		if (knowledgeActivity === "Loading") {
			sawLoadingRef.current = true;
			return;
		}
		if (knowledgeActivity === "Failed" && sawLoadingRef.current) return;
		const missing = missingTranslationKey
			? (missingTranslationKey.split(",") as Dumrel.TranslationLanguage[])
			: [];
		if (!needsBaseKnowledge && missing.length === 0) return;

		const scopeKey = `${visitorId}:${note.target.readingId}:${attestationId ?? "global"}`;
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
			readingId: note.target.readingId,
			...(attestationId ? { attestationId } : {}),
		});
	}, [
		attestationId,
		ensureKnowledge,
		knowledgeActivity,
		missingTranslationKey,
		needsBaseKnowledge,
		note.target.readingId,
		ownsEffects,
		visitorId,
	]);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- triggers one idempotent bounded shadow-promotion pass (K = 10, ADR 0059) when unpromoted incoming shadows wait on this Reading
	useEffect(() => {
		if (!ownsEffects || (note.unpromotedIncomingCount ?? 0) <= 0) return;
		const scopeKey = `${visitorId}:${note.target.readingId}`;
		if (promotedScopeRef.current === scopeKey) return;
		promotedScopeRef.current = scopeKey;
		void ensureShadowPromotions({
			readingId: note.target.readingId,
			visitorId,
		}).catch(() => {});
	}, [
		ensureShadowPromotions,
		note.target.readingId,
		note.unpromotedIncomingCount,
		ownsEffects,
		visitorId,
	]);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- speaks the citation once when a newly opened Reading Note mounts with speak-on-click enabled
	useEffect(() => {
		if (!ownsEffects || autoSpokenRef.current) return;
		autoSpokenRef.current = true;
		if (!speakOnClick || !ttsAvailable) return;
		const spoken = autoSpokenCitationForNote(note);
		if (!spoken) return;
		void playTts(
			{ language: spoken.language, scope: "citation", text: spoken.text },
			{ auto: true },
		);
	}, [note, ownsEffects, playTts, speakOnClick, ttsAvailable]);

	async function savePersonalAnnotation(text: string) {
		await personalAnnotationMutation.mutateAsync({
			visitorId,
			readingId: note.target.readingId,
			text,
		});
	}
	const capabilities = {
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
		sourceContexts: {
			items: loadedNote.sourceContexts.page,
			...pagination,
		},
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
						selectedSegmentKey: segmentSelection.selectedSegmentKey,
						error: segmentSelection.error,
						selectSegment: segmentSelection.select,
					},
					breakdown: {
						selectedSegmentKey: segmentSelection.selectedSegmentKey,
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
		follow,
	};

	return <PlacedNote input={{ noteData: loadedNote, capabilities }} />;
}
