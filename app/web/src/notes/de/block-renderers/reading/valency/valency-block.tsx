import {
	GrammarChip,
	LinkButton,
	NoteList,
	NoteMorphReveal,
	NoteSection,
} from "lego";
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
 * (`• jN fragen`, `• nach jM fragen`, `• darauf achten, dass …`), folding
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
	const valencyChips = collectGermanValencyChips(
		noteData.knowledge.valency ?? [],
	);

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
					className="mt-1 cursor-pointer rounded-sm px-1 text-[length:var(--note-aside-size,0.875rem)] tabular-nums text-ink-muted hover-fine:hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
					onClick={() => setOpen(!open)}
				>
					{open ? "Show less" : `Show ${folded} more`}
				</button>
			) : null}
			{valencyChips.length > 0 ? (
				<NoteMorphReveal visibility="sheet">
					<div
						data-slot="valency-concept-chips"
						className="mt-2 flex flex-wrap items-center gap-2"
					>
						{valencyChips.map((chip) => (
							<GrammarChip
								key={chip.guideId}
								kind="link"
								label={chip.label}
								title={chip.title}
								onClick={() =>
									PresentationCapabilities.follow({
										kind: "Guide",
										guideId: chip.guideId,
										title: chip.title,
									})
								}
							/>
						))}
					</div>
				</NoteMorphReveal>
			) : null}
			{noteData.reflexiveDrillDown ? (
				<NoteMorphReveal visibility="sheet">
					<p
						className="mt-1.5 flex items-baseline"
						data-slot="reflexive-drill-down"
					>
						<RouteMark hop="leadsTo" />
						<LinkButton
							onClick={() => {
								if (noteData.reflexiveDrillDown) {
									PresentationCapabilities.follow(
										noteData.reflexiveDrillDown.target,
									);
								}
							}}
						>
							<span
								aria-hidden="true"
								className="me-[0.35em] text-ink"
							>
								{noteData.reflexiveDrillDown.emojiDescription}
							</span>
							<bdi>
								{noteData.reflexiveDrillDown.canonicalForm}
							</bdi>
						</LinkButton>
					</p>
				</NoteMorphReveal>
			) : null}
			<ValencyGovernmentPivots
				language={lemma.language}
				valency={noteData.knowledge.valency ?? []}
				follow={PresentationCapabilities.follow}
			/>
		</NoteSection>
	);
}

const GERMAN_VALENCY_CASE_CHIPS: Readonly<
	Record<
		string,
		{
			readonly guideId: string;
			readonly label: string;
			readonly title: string;
		}
	>
> = {
	Acc: { guideId: "de/case-acc", label: "Acc", title: "Accusative case" },
	Dat: { guideId: "de/case-dat", label: "Dat", title: "Dative case" },
	Gen: { guideId: "de/case-gen", label: "Gen", title: "Genitive case" },
};

function collectGermanValencyChips(
	patterns: readonly (readonly {
		readonly kind: string;
		readonly governedCase?: string;
		readonly preposition?: { readonly canonicalForm: string };
	}[])[],
) {
	const seen = new Set<string>();
	const chips: {
		readonly guideId: string;
		readonly label: string;
		readonly title: string;
	}[] = [];
	const push = (chip: {
		readonly guideId: string;
		readonly label: string;
		readonly title: string;
	}) => {
		if (seen.has(chip.guideId)) return;
		seen.add(chip.guideId);
		chips.push(chip);
	};
	for (const pattern of patterns) {
		for (const slot of pattern) {
			if (slot.kind === "Reflexive") {
				push({
					guideId: "de/lexical-reflexive-sich",
					label: "Reflexive",
					title: "Reflexive verbs with sich",
				});
			}
			if (slot.kind === "Clause" && slot.preposition !== undefined) {
				push({
					guideId: "de/correlates",
					label: "Correlates",
					title: "Clausal Correlates (es / da- + dass / zu)",
				});
			}
			const governed = slot.governedCase
				? GERMAN_VALENCY_CASE_CHIPS[slot.governedCase]
				: undefined;
			if (governed) push(governed);
		}
	}
	return chips;
}
