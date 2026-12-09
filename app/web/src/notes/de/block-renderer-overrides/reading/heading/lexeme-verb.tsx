import { Fragment } from "react";
import {
	type CitationPart,
	citationPartText,
	citedNoteReading,
} from "../../../../universal/blocks/citation";
import type { NoteBlockRenderer } from "../../../../universal/blocks/renderer";
import { ReadingHeading } from "../../../../universal/blocks/renderers/reading/heading/default";
import { AttachedPrefix } from "../../../../universal/blocks/valency-line-view";

/**
 * A German verb Reading's heading: its clean Citation (`fragen`, `auf|passen`,
 * `sich vor|stellen`), with any separable prefix split off by a muted bar.
 * Discovered Valency Patterns live in the dedicated Valency Block (ADR 0034).
 */
export const renderHeadingDeLexemeVerb = ((context) => {
	const { noteData, PresentationCapabilities, Citation } = context;
	const { hasSepPrefix } = noteData.reading.lemma.coreFeatures;
	const citation = Citation(citedNoteReading(noteData));
	return (
		<ReadingHeading
			note={noteData}
			capabilities={PresentationCapabilities}
			citation={citation}
			title={citation.map((part, index) => (
				<Fragment key={`${index}:${part.kind}`}>
					{index > 0 ? " " : null}
					{citedPart(part, hasSepPrefix)}
				</Fragment>
			))}
		/>
	);
}) satisfies NoteBlockRenderer<"de", "Reading", "Lexeme", "VERB">;

function citedPart(part: CitationPart, separablePrefix: string | null) {
	if (part.kind === "Reflexive" || part.kind === "Expletive") {
		return citationPartText(part);
	}
	const verb = part.text;
	return separablePrefix &&
		verb.startsWith(separablePrefix) &&
		verb.length > separablePrefix.length ? (
		<AttachedPrefix prefix={separablePrefix} verb={verb} />
	) : (
		verb
	);
}
