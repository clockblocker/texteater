export { ValencyLineStyleContext } from "./de/block-renderers/reading/valency/valency-block";
export {
	DEFAULT_VALENCY_LINE_STYLE,
	type ValencyLineStyle,
} from "./de/block-renderers/reading/valency/valency-line";
export {
	renderFixtureNoteParts,
	renderNote,
	renderNoteParts,
} from "./render-note";
export { citationFor } from "./renderer-registry";
export { citationText, citedNoteReading } from "./universal/blocks/citation";
export type { NotePresentationCapabilitiesFor } from "./universal/blocks/renderer";
export { ResolvingReadingHeading } from "./universal/blocks/renderers/reading/heading/default";
export {
	attestationCaption,
	lemmaCaption,
	lemmaTitle,
	surfaceCaption,
} from "./universal/caption/caption";
export {
	resolvingAttestationCaption,
	resolvingUnitTitle,
} from "./universal/caption/resolving";
export {
	unitTitleParts,
	unitTitleText,
} from "./universal/caption/unit-title";
export {
	type Caption,
	type CaptionToken,
	captionText,
} from "./universal/caption/wording";
export type { PronounExplainTarget } from "./universal/note/capabilities";
export type { NoteData, NoteDataFor } from "./universal/note/data";
export {
	CARD_BODY_UNDER_HEADING,
	defaultCapabilities,
} from "./universal/note/render";
export { resolvingAttestationNoteParts } from "./universal/note/resolving-attestation";
export { NoteSkeletonFor } from "./universal/note/skeleton";
