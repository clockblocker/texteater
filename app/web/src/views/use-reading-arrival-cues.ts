import { useEffect, useRef } from "react";
import {
	isPrimaryMeaningPending,
	type NoteDataFor,
	type ReadingArrivalCues,
} from "@/notes";
import type { ResolutionNote } from "@/views/resolution-deck";
import type { KnowledgePreferences } from "../../shared/knowledge-preferences";

export function useReadingArrivalCues({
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
