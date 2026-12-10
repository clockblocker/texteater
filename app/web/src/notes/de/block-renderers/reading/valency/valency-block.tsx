import { LinkButton, NoteList, NoteSection } from "lego";
import { useState } from "react";
import { ValencyGovernmentPivots } from "../../../../universal/blocks/government-pivots";
import type { ReadingDefaultRenderer } from "../../../../universal/blocks/renderer";
import { RouteMark } from "../../../../universal/blocks/renderers/common/route-mark";
import {
	type ValencyLinePart,
	valencyLineText,
} from "../../../../universal/blocks/valency-line";
import { ValencyLineView } from "../../../../universal/blocks/valency-line-view";
import {
	DEFAULT_VALENCY_LINE_STYLE,
	germanValencyPatternLine,
} from "./valency-line";

/** Show up to 4 accumulated patterns before folding the rest behind `Show N more`. */
const FOLDED_AFTER = 4;

/**
 * The German Reading Valency Block (ADR 0034): lists each concrete Valency
 * Pattern the learner has encountered for this Reading as a bullet item
 * (`• jN fragen`, `• nach jM fragen`, `• darauf, dass … achten`), folding
 * long lists behind `Show N more`. Returns `null` when no pattern carries
 * a governed complement or lexical reflexive.
 */
type ValencyLineEntry = {
	readonly key: string;
	readonly parts: readonly ValencyLinePart[];
};

type ReadingContext = Parameters<ReadingDefaultRenderer>[0];

function valencyLinesFor(
	noteData: ReadingContext["noteData"],
): readonly ValencyLineEntry[] {
	const { lemma, emojiDescription } = noteData.reading;
	const patterns = noteData.knowledge.valency ?? [];
	const lines: ValencyLineEntry[] = [];
	const seen = new Set<string>();
	for (const pattern of patterns) {
		const parts = germanValencyPatternLine(
			lemma,
			pattern,
			DEFAULT_VALENCY_LINE_STYLE,
			emojiDescription,
		);
		if (!parts) continue;
		const key = valencyLineText(parts);
		if (seen.has(key)) continue;
		seen.add(key);
		lines.push({ key, parts });
	}
	return lines;
}

export const renderDeReadingValency = ((context) => {
	const lines = valencyLinesFor(context.noteData);
	if (lines.length === 0) return null;
	return <ReadingValencyBlock context={context} lines={lines} />;
}) satisfies ReadingDefaultRenderer;

function ReadingValencyBlock({
	context: { noteData, PresentationCapabilities },
	lines,
}: {
	readonly context: ReadingContext;
	readonly lines: readonly ValencyLineEntry[];
}) {
	const [open, setOpen] = useState(false);
	const [arrived] = useState(() =>
		Boolean(PresentationCapabilities.arrival?.secondary),
	);
	const { lemma } = noteData.reading;

	const folded = lines.length - FOLDED_AFTER;
	const shown = open || folded <= 0 ? lines : lines.slice(0, FOLDED_AFTER);

	return (
		<NoteSection
			label="Valency"
			className={arrived ? "note-arrival" : undefined}
		>
			<NoteList
				gap="tight"
				className="list-disc ps-4 marker:text-ink-faint"
			>
				{shown.map(({ key, parts }) => (
					<li
						key={key}
						data-slot="valency-pattern"
						lang={lemma.language}
					>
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
			{noteData.reflexiveDrillDown ? (
				<p className="mt-1.5" data-slot="reflexive-drill-down">
					<LinkButton
						onClick={() => {
							if (noteData.reflexiveDrillDown) {
								PresentationCapabilities.follow(
									noteData.reflexiveDrillDown.target,
								);
							}
						}}
					>
						<RouteMark hop="leadsTo" />
						<span
							aria-hidden="true"
							className="me-[0.35em] text-ink"
						>
							{noteData.reflexiveDrillDown.emojiDescription}
						</span>
						<bdi>{noteData.reflexiveDrillDown.canonicalForm}</bdi>
					</LinkButton>
				</p>
			) : null}
			<ValencyGovernmentPivots
				language={lemma.language}
				valency={noteData.knowledge.valency ?? []}
				follow={PresentationCapabilities.follow}
			/>
		</NoteSection>
	);
}
