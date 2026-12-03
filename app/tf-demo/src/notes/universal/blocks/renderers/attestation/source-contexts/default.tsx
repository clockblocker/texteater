import { NoteSection } from "lego";
import { CornerUpLeftIcon } from "lucide-react";

import type { GrammaticalDefaultRenderer } from "../../../renderer";
import { citedOrigin, SourceQuote } from "../../common/source-quote";

/** The one Sentence this Attestation lives in, with its members lit. */
export const renderDefaultAttestationSource = (({
	noteData,
	PresentationCapabilities,
	Citation,
}) => {
	const { source } = noteData;
	if (!source.sentenceSnippet) return null;
	const { explainPronoun, clickedSegmentIndex } = PresentationCapabilities;
	const canExplainPronoun =
		noteData.presented.surface.lemma.kind === "PRON" &&
		explainPronoun !== undefined &&
		source.origin.kind === "Scroll" &&
		source.sentenceId !== undefined &&
		source.memberSegmentIndices.length > 0;
	const sortedPronoun = canExplainPronoun
		? [...source.memberSegmentIndices].sort((left, right) => left - right)
		: null;
	const explainSegmentIndex =
		sortedPronoun !== null
			? clickedSegmentIndex !== undefined &&
				sortedPronoun.includes(clickedSegmentIndex)
				? clickedSegmentIndex
				: (sortedPronoun[0] as number)
			: null;

	return (
		<NoteSection label="Source">
			<SourceQuote
				segments={source.segments}
				memberSegmentIndices={source.memberSegmentIndices}
				language={noteData.presented.surface.language}
				origin={citedOrigin(source.origin, Citation)}
				follow={() => PresentationCapabilities.follow(source.target)}
			/>
			{canExplainPronoun &&
			source.sentenceId !== undefined &&
			sortedPronoun !== null &&
			explainSegmentIndex !== null ? (
				<div className="mt-1.5 ps-[var(--note-quote-indent,0.875rem)]">
					<button
						type="button"
						data-slot="pronoun-explain-trigger"
						onPointerDown={(event) => {
							event.stopPropagation();
						}}
						onClick={(event) => {
							event.stopPropagation();
							if (event.detail > 0) event.currentTarget.blur();
							explainPronoun({
								sentenceId: source.sentenceId as string,
								pronoun: sortedPronoun,
								segmentIndex: explainSegmentIndex,
							});
						}}
						className="relative inline-flex cursor-pointer touch-manipulation items-center gap-1.5 rounded-full border border-pen/30 bg-pen/10 px-2.5 py-1 text-xs leading-none font-medium text-pen transition-[color,background-color,border-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] after:absolute after:-inset-1.5 after:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pen/60 active:scale-[0.96] motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:hover:border-pen/50 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-pen/15"
					>
						<CornerUpLeftIcon
							aria-hidden="true"
							className="size-3.5 shrink-0 stroke-[1.9] rtl:-scale-x-100"
						/>
						<span>Refers to…</span>
					</button>
				</div>
			) : null}
		</NoteSection>
	);
}) satisfies GrammaticalDefaultRenderer<"Attestation">;
