import { useAtomSet } from "@effect/atom-react";
import { useMutation as useReactQueryMutation } from "@tanstack/react-query";
import { useAction, useConvex, useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { translationLanguageValues } from "dumrel";
import type * as Dumrel from "dumrel/types";
import { useCallback, useEffect, useRef } from "react";
import { useSegmentSelection } from "@/hooks/use-segment-selection";
import { useTtsPlayer } from "@/hooks/use-tts-player";
import { useAudioPreferences } from "@/lib/audio-preferences";
import { visitorErrorMessage } from "@/lib/visitor-error";
import {
	citationFor,
	citationText,
	citedNoteReading,
	type NoteDataFor,
	type PronounExplainTarget,
	type ReadingArrivalCues,
	renderNote,
	renderNoteParts,
} from "@/notes";
import { usePaginatedNoteLoading } from "@/views/paginated-note-loading";
import {
	createExplainPronounRequest,
	explainPronounRequestAtom,
} from "@/views/pronoun-explainer-atoms";
import { useWorkspaceInteraction } from "@/workspace/workspace-controller";
import type { WorkspaceTarget } from "@/workspace/workspace-subject";
import { api } from "../../convex/_generated/api";
import type { KnowledgePreferences } from "../../shared/knowledge-preferences";
import {
	isTtsLanguage,
	spokenCitationFor,
	type TtsLanguage,
} from "../../shared/spoken-citation";
import { readingInspectionAttributes } from "./reading-note-inspection";
import { useCompoundSenseEscape } from "./use-compound-sense-escape";

export type UnitReadingNote = Extract<
	NonNullable<FunctionReturnType<typeof api.readingNotes.get>>,
	{ readonly kind: "Reading" }
>;

export const READONLY_PERSONAL_ANNOTATION = {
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

export function ReadingNoteBody({
	presentation,
	hosted,
	visitorId,
	activeNote,
	storedNote,
	activeRequestId,
	knowledgeSettings,
	settingsLoaded,
	hasDeckTail,
	arrival,
}: {
	readonly presentation: "Card" | "Sheet";
	readonly hosted: boolean;
	readonly visitorId: string;
	readonly activeNote: NoteDataFor<"Reading">;
	readonly storedNote: UnitReadingNote | null;
	readonly activeRequestId?: string;
	readonly knowledgeSettings: KnowledgePreferences;
	readonly settingsLoaded: boolean;
	readonly hasDeckTail?: boolean;
	readonly arrival: ReadingArrivalCues;
}) {
	const { follow } = useWorkspaceInteraction();
	const compoundSenseEscape = useCompoundSenseEscape({
		presentation,
		lemmaId: storedNote?.reading.lemma.lemmaId,
		visitorId,
	});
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
		if (!storedNote || !settingsLoaded) return;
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
		settingsLoaded,
		storedNote,
		visitorId,
	]);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- triggers one idempotent bounded shadow-promotion pass (K = 10, ADR 0059) when unpromoted incoming shadows wait on this Reading
	useEffect(() => {
		if (!storedNote || (storedNote.unpromotedIncomingCount ?? 0) <= 0) {
			return;
		}
		const scopeKey = `${visitorId}:${storedNote.target.readingId}`;
		if (promotedScopeRef.current === scopeKey) return;
		promotedScopeRef.current = scopeKey;
		void ensureShadowPromotions({
			readingId: storedNote.target.readingId,
			visitorId,
		}).catch(() => {});
	}, [ensureShadowPromotions, storedNote, visitorId]);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- speaks the citation once when a newly dealt Reading Card has committed with speak-on-click enabled (never re-speaks on Card → Cover expansion)
	useEffect(() => {
		if (!storedNote || presentation !== "Card" || autoSpokenRef.current)
			return;
		autoSpokenRef.current = true;
		if (!speakOnClick || !ttsAvailable) return;
		const spoken = autoSpokenCitationForNote(storedNote);
		if (!spoken) return;
		void playTts(
			{ language: spoken.language, scope: "citation", text: spoken.text },
			{ auto: true },
		);
	}, [playTts, presentation, speakOnClick, storedNote, ttsAvailable]);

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

	const readingInspection = readingInspectionAttributes({
		storedNote,
		activeRequestId,
		knowledgeActivity,
		settingsLoaded,
		needsBaseKnowledge,
		missingTranslationCount: missingTranslationLanguages.length,
	});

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
				...(compoundSenseEscape ? { compoundSenseEscape } : {}),
				arrival,
				inspection: readingInspection,
				follow,
			}
		: {
				presentation,
				knowledgeSettings,
				sourceContexts: sourceContextsCapability,
				personalAnnotation: READONLY_PERSONAL_ANNOTATION,
				arrival,
				inspection: readingInspection,
				follow: followFromResolving,
			};

	const input = { noteData: loadedNote, capabilities };
	return hosted ? renderNoteParts(input).body : renderNote(input);
}
