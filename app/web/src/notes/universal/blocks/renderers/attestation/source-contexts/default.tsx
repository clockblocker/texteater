import { NoteMorphReveal, NoteSection } from "lego";

import type { GrammaticalDefaultRenderer } from "../../../renderer";
import {
	PronounExplainTrigger,
	pronounExplainTargetFor,
} from "../../common/pronoun-explain-trigger";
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
	const explainTarget = explainPronoun
		? pronounExplainTargetFor({
				lemmaKind: noteData.presented.surface.lemma.kind,
				source,
				clickedSegmentIndex,
			})
		: null;

	return (
		<>
			{explainPronoun && explainTarget ? (
				<NoteMorphReveal visibility="card">
					<PronounExplainTrigger
						target={explainTarget}
						onExplain={explainPronoun}
						indented={false}
					/>
				</NoteMorphReveal>
			) : null}
			<NoteSection
				label="Source"
				data-block-kind="source-contexts"
				visibility="sheet"
			>
				<SourceQuote
					segments={source.segments}
					memberSegmentIndices={source.memberSegmentIndices}
					language={noteData.presented.surface.language}
					origin={citedOrigin(source.origin, Citation)}
					follow={() =>
						PresentationCapabilities.follow(source.target)
					}
				/>
				{explainPronoun && explainTarget ? (
					<PronounExplainTrigger
						target={explainTarget}
						onExplain={explainPronoun}
					/>
				) : null}
			</NoteSection>
		</>
	);
}) satisfies GrammaticalDefaultRenderer<"Attestation">;
