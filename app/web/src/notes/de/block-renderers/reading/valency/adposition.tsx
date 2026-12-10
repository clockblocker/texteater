import { GrammarChip, NoteSection } from "lego";
import { Fragment, useState } from "react";

import type { ReadingDefaultRenderer } from "../../../../universal/blocks/renderer";
import {
	readingSourceContextsRenderer,
	type SourceContextCaption,
} from "../../../../universal/blocks/renderers/reading/source-contexts/default";
import { ValencySlot } from "../../../../universal/blocks/valency-pieces";
import {
	type AdpositionLine,
	type AdpositionLinePart,
	germanAdpositionLines,
	germanRealizedCaseMark,
} from "./adposition-line";

/**
 * The German ADP Valency Block: the adposition with its complement and the
 * cases dumcorpus's ADP Case Table allows, as in
 * `` auf `etw` · Akk: wohin? · Dat: wo? ``, one line per position. An
 * adposition the table does not list has no block.
 */
const ADP_CASE_GUIDE: Readonly<
	Record<string, { readonly guideId: string; readonly title: string }>
> = {
	Akk: { guideId: "de/case-acc", title: "Accusative case" },
	Dat: { guideId: "de/case-dat", title: "Dative case" },
	Gen: { guideId: "de/case-gen", title: "Genitive case" },
};

export const renderDeAdpositionValency = (({
	noteData,
	PresentationCapabilities,
}) => {
	const { lemma } = noteData.reading;
	const lines = germanAdpositionLines(lemma);
	if (lines.length === 0) return null;
	const isTwoWay = lines.some(
		(line) =>
			line.cases.some((c) => c.label === "Akk" && c.gloss === "wohin?") &&
			line.cases.some((c) => c.label === "Dat" && c.gloss === "wo?"),
	);

	return (
		<DeAdpositionValencyBlock
			lines={lines}
			language={lemma.language}
			isTwoWay={isTwoWay}
			follow={PresentationCapabilities.follow}
			animateArrival={Boolean(
				PresentationCapabilities.arrival?.secondary,
			)}
		/>
	);
}) satisfies ReadingDefaultRenderer;

function DeAdpositionValencyBlock({
	lines,
	language,
	isTwoWay,
	follow,
	animateArrival,
}: {
	readonly lines: readonly AdpositionLine[];
	readonly language: string;
	readonly isTwoWay: boolean;
	readonly follow: Parameters<ReadingDefaultRenderer>[0]["PresentationCapabilities"]["follow"];
	readonly animateArrival: boolean;
}) {
	const [arrived] = useState(() => animateArrival);
	return (
		<NoteSection
			label="Valency"
			className={arrived ? "note-arrival" : undefined}
		>
			{lines.map((line) => (
				<p key={lineKey(line)} data-slot="valency-line" lang={language}>
					{line.parts.map((part, index) => (
						<Fragment key={`${part.part}:${part.text}`}>
							{index > 0 ? " " : null}
							{renderPart(part)}
						</Fragment>
					))}
					{line.cases.map((note) => {
						const guide = ADP_CASE_GUIDE[note.label];
						const text = note.gloss
							? `${note.label}: ${note.gloss}`
							: note.label;
						return (
							<span key={note.label} data-slot="valency-case">
								<span className="text-ink-muted"> · </span>
								{guide ? (
									<button
										type="button"
										onClick={() =>
											follow({
												kind: "Guide",
												guideId: guide.guideId,
												title: guide.title,
											})
										}
										className="cursor-pointer rounded-sm underline decoration-border-pill underline-offset-4 transition-colors hover-fine:hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
									>
										{text}
									</button>
								) : (
									text
								)}
							</span>
						);
					})}
				</p>
			))}
			{isTwoWay ? (
				<div
					data-slot="adposition-concept-chips"
					className="mt-2 flex flex-wrap items-center gap-2"
				>
					<GrammarChip
						kind="link"
						label="Two-way prepositions"
						title="Two-way prepositions (Wechselpräpositionen)"
						onClick={() =>
							follow({
								kind: "Guide",
								guideId: "de/wechselpraepositionen",
								title: "Two-way prepositions",
							})
						}
					/>
				</div>
			) : null}
		</NoteSection>
	);
}

function lineKey(line: AdpositionLine): string {
	return line.parts.map((part) => part.text).join(" ");
}

function renderPart(part: AdpositionLinePart) {
	return part.part === "Token" ? (
		<ValencySlot>{part.text}</ValencySlot>
	) : (
		part.text
	);
}

/** Each ADP Source Context shows the case its complement took. */
const realizedCaseCaption: SourceContextCaption = (sourceContext, lemma) =>
	sourceContext.realizedCase ? (
		<p
			data-slot="realized-case"
			className="mt-1 text-sm text-ink-muted"
			lang={lemma.language}
		>
			{germanRealizedCaseMark(lemma, sourceContext.realizedCase)}
		</p>
	) : null;

export const renderDeAdpositionSourceContexts =
	readingSourceContextsRenderer(realizedCaseCaption);
