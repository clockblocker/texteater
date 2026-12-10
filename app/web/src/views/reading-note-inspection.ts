import type { ReadingInspectionAttributes } from "@/notes/universal/note/capabilities";

/** Projects Reading Note settlement & correlation metadata for NoteFrame inspection hooks. */
export function readingInspectionAttributes(options: {
	readonly storedNote: {
		readonly target: { readonly readingId: string };
		readonly knowledgeState: {
			readonly status: "Absent" | "Partial" | "Full";
			readonly activity: "Idle" | "Loading" | "Failed";
		};
	} | null;
	readonly activeRequestId?: string;
	readonly knowledgeActivity: "Idle" | "Loading" | "Failed";
	readonly settingsLoaded: boolean;
	readonly needsBaseKnowledge: boolean;
	readonly missingTranslationCount: number;
}): ReadingInspectionAttributes {
	const { storedNote, activeRequestId } = options;
	if (!storedNote) {
		return {
			state: "resolving",
			...(activeRequestId ? { requestId: activeRequestId } : {}),
		};
	}
	const state =
		options.knowledgeActivity === "Failed"
			? "knowledge-failed"
			: options.knowledgeActivity === "Loading" || !options.settingsLoaded
				? "knowledge-loading"
				: options.needsBaseKnowledge ||
						options.missingTranslationCount > 0
					? "knowledge-incomplete"
					: "settled";
	return {
		state,
		knowledgeStatus: storedNote.knowledgeState.status,
		knowledgeActivity: storedNote.knowledgeState.activity,
		...(activeRequestId ? { requestId: activeRequestId } : {}),
		readingId: storedNote.target.readingId,
	};
}
