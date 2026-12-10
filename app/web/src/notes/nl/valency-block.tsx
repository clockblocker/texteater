import { NoteList, NoteSection } from "lego";
import { useState } from "react";
import { ValencyGovernmentPivots } from "../universal/blocks/government-pivots";
import type { ReadingDefaultRenderer } from "../universal/blocks/renderer";
import type { ValencyLinePart } from "../universal/blocks/valency-line";
import { ValencyLineView } from "../universal/blocks/valency-line-view";
import { dutchValencyPatternLine, valencyLineText } from "./valency-line";

const FOLDED_AFTER = 4;

/**
 * The Dutch Reading Valency Block (ADR 0034, nl/ADR-0009): lists each
 * concrete caseless Dutch Valency Pattern encountered for this Reading
 * (`op iets wachten`, `zich iets herinneren`, `trots op iets`), folding long
 * lists behind `Show N more`.
 */
type ValencyLineEntry = {
	readonly key: string;
	readonly parts: readonly ValencyLinePart[];
};

type ReadingContext = Parameters<ReadingDefaultRenderer>[0];

function dutchValencyLinesFor(
	noteData: ReadingContext["noteData"],
): readonly ValencyLineEntry[] {
	const { lemma, emojiDescription } = noteData.reading;
	const patterns = noteData.knowledge.valency ?? [];
	const lines: ValencyLineEntry[] = [];
	const seen = new Set<string>();
	for (const pattern of patterns) {
		const parts = dutchValencyPatternLine(lemma, pattern, emojiDescription);
		if (!parts) continue;
		const key = valencyLineText(parts);
		if (seen.has(key)) continue;
		seen.add(key);
		lines.push({ key, parts });
	}
	return lines;
}

export const renderNlReadingValency = ((context) => {
	const lines = dutchValencyLinesFor(context.noteData);
	if (lines.length === 0) return null;
	return (
		<DutchReadingValencyBlock
			lines={lines}
			patterns={context.noteData.knowledge.valency ?? []}
			language={context.noteData.reading.lemma.language}
			follow={context.PresentationCapabilities.follow}
			animateArrival={Boolean(
				context.PresentationCapabilities.arrival?.secondary,
			)}
		/>
	);
}) satisfies ReadingDefaultRenderer;

function DutchReadingValencyBlock({
	lines,
	patterns,
	language,
	follow,
	animateArrival,
}: {
	readonly lines: readonly ValencyLineEntry[];
	readonly patterns: NonNullable<
		ReadingContext["noteData"]["knowledge"]["valency"]
	>;
	readonly language: string;
	readonly follow: ReadingContext["PresentationCapabilities"]["follow"];
	readonly animateArrival: boolean;
}) {
	const [open, setOpen] = useState(false);
	const [arrived] = useState(() => animateArrival);

	const folded = lines.length - FOLDED_AFTER;
	const shown = open || folded <= 0 ? lines : lines.slice(0, FOLDED_AFTER);

	return (
		<NoteSection
			label="Valency"
			data-block-kind="valency"
			cardBand="utility"
			className={arrived ? "note-arrival" : undefined}
		>
			<NoteList
				gap="tight"
				className="list-disc ps-4 marker:text-ink-faint"
			>
				{shown.map(({ key, parts }) => (
					<li key={key} data-slot="valency-pattern" lang={language}>
						<ValencyLineView parts={parts} />
					</li>
				))}
			</NoteList>
			{folded > 0 ? (
				<button
					type="button"
					aria-expanded={open}
					className="mt-1 cursor-pointer rounded-sm px-1 text-[length:var(--note-aside-size,0.875rem)] tabular-nums text-ink-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
					onClick={() => setOpen(!open)}
				>
					{open ? "Show less" : `Show ${folded} more`}
				</button>
			) : null}
			<ValencyGovernmentPivots
				language={language}
				valency={patterns}
				follow={follow}
			/>
		</NoteSection>
	);
}
