import { CornerUpLeftIcon } from "lucide-react";
import type { PronounExplainTarget } from "../../../note/capabilities";

type PronounExplainSource = {
	readonly origin: { readonly kind: string };
	readonly sentenceId?: string;
	readonly memberSegmentIndices: readonly number[];
};

/**
 * Builds the reader pronoun explainer target for a quoted Scroll occurrence of
 * a PRON lemma, preferring the clicked segment when it belongs to the pronoun.
 */
export function pronounExplainTargetFor({
	lemmaKind,
	source,
	clickedSegmentIndex,
}: {
	readonly lemmaKind: string;
	readonly source: PronounExplainSource;
	readonly clickedSegmentIndex?: number;
}): PronounExplainTarget | null {
	if (
		lemmaKind !== "PRON" ||
		source.origin.kind !== "Scroll" ||
		source.sentenceId === undefined ||
		source.memberSegmentIndices.length === 0
	) {
		return null;
	}
	const pronoun = [...source.memberSegmentIndices].sort(
		(left, right) => left - right,
	);
	const segmentIndex =
		clickedSegmentIndex !== undefined &&
		pronoun.includes(clickedSegmentIndex)
			? clickedSegmentIndex
			: (pronoun[0] as number);
	return {
		sentenceId: source.sentenceId,
		pronoun,
		segmentIndex,
	};
}

/**
 * Inline action under a PRON Source Context quote that lights up sticky
 * antecedent pen marks in the open reader. Opts out of `<RestingControls>` so
 * tapping it on a Deck Card activates the button instead of lifting the Card.
 */
export function PronounExplainTrigger({
	target,
	onExplain,
	indented = true,
}: {
	readonly target: PronounExplainTarget;
	readonly onExplain: (target: PronounExplainTarget) => void;
	readonly indented?: boolean;
}) {
	return (
		<div
			className={
				indented
					? "mt-1.5 ps-[var(--note-quote-indent,0.875rem)]"
					: "mt-2.5"
			}
		>
			<button
				type="button"
				data-slot="pronoun-explain-trigger"
				data-deck-interactive="true"
				onPointerDown={(event) => {
					event.stopPropagation();
				}}
				onClick={(event) => {
					event.stopPropagation();
					if (event.detail > 0) event.currentTarget.blur();
					onExplain(target);
				}}
				className="relative inline-flex cursor-pointer touch-manipulation items-center gap-1.5 rounded-full border border-pen/30 bg-pen/10 px-2.5 py-1 text-xs leading-none font-medium text-pen transition-[color,background-color,border-color,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] after:absolute after:-inset-1.5 after:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pen/60 active:scale-[0.96] motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:hover:border-pen/50 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-pen/15"
			>
				<CornerUpLeftIcon
					aria-hidden="true"
					className="size-3.5 shrink-0 stroke-[1.9] rtl:-scale-x-100"
				/>
				<span>Refers to…</span>
			</button>
		</div>
	);
}
