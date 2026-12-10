import { NoteSection } from "lego";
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
export const renderDeAdpositionValency = (({
	noteData,
	PresentationCapabilities,
}) => {
	const { lemma } = noteData.reading;
	const lines = germanAdpositionLines(lemma);
	if (lines.length === 0) return null;

	return (
		<DeAdpositionValencyBlock
			lines={lines}
			language={lemma.language}
			animateArrival={Boolean(
				PresentationCapabilities.arrival?.secondary,
			)}
		/>
	);
}) satisfies ReadingDefaultRenderer;

function DeAdpositionValencyBlock({
	lines,
	language,
	animateArrival,
}: {
	readonly lines: readonly AdpositionLine[];
	readonly language: string;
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
					{line.cases.map((note) => (
						<span key={note.label} data-slot="valency-case">
							<span className="text-ink-muted"> · </span>
							{note.gloss
								? `${note.label}: ${note.gloss}`
								: note.label}
						</span>
					))}
				</p>
			))}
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
