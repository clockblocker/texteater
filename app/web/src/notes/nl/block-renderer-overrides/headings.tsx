import { Fragment, type ReactNode } from "react";
import {
	coreGenders,
	type GrammaticalGender,
} from "../../../../shared/grammatical-gender";
import {
	type CitationPart,
	citationPartText,
	citedNoteReading,
} from "../../universal/blocks/citation";
import type {
	GrammaticalDefaultRenderer,
	NoteBlockRenderer,
} from "../../universal/blocks/renderer";
import { AttestationHeading } from "../../universal/blocks/renderers/attestation/heading/default";
import { ReadingHeading } from "../../universal/blocks/renderers/reading/heading/default";
import { SurfaceHeading } from "../../universal/blocks/renderers/surface/heading/default";
import { valencyLineText } from "../../universal/blocks/valency-line";
import {
	AttachedPrefix,
	ValencyLineView,
} from "../../universal/blocks/valency-line-view";
import { dutchSurfaceLine } from "../surface-line";

const DUTCH_ARTICLE: Readonly<Partial<Record<GrammaticalGender, string>>> = {
	Com: "de",
	Neut: "het",
};

/**
 * A Dutch noun Reading's heading (nl/ADR-0008): prints `de/het ` for
 * free-gender mixed nouns (`de/het matras`, `de/het deksel`) and `de ` for
 * pluralia tantum (`gender: null`, e.g. `de hersenen`, `de kosten`), while
 * single-gender nouns carry their `common` or `neuter` headword tone.
 */
export const renderHeadingNlLexemeNoun = ((context) => {
	const { noteData, PresentationCapabilities, Citation } = context;
	const { lemma } = noteData.reading;
	const lead = nounArticleLead(lemma);
	const citation = Citation(citedNoteReading(noteData));
	return (
		<ReadingHeading
			note={noteData}
			capabilities={PresentationCapabilities}
			citation={citation}
			title={
				lead ? (
					<>
						{lead}
						{lemma.canonicalForm}
					</>
				) : undefined
			}
		/>
	);
}) satisfies NoteBlockRenderer<"nl", "Reading", "Lexeme", "NOUN">;

function nounArticleLead(lemma: {
	readonly family: string;
	readonly kind: string;
	readonly canonicalForm: string;
	readonly coreFeatures: unknown;
}): ReactNode {
	const genders = coreGenders(lemma);
	if (genders.length === 0) {
		return <span className="text-ink-muted">de </span>;
	}
	if (genders.length < 2) return null;
	const resolved = genders.flatMap((gender) => {
		const article = DUTCH_ARTICLE[gender];
		return article ? [article] : [];
	});
	if (resolved.length < 2) return null;
	return <span className="text-ink-muted">{resolved.join("/")} </span>;
}

/**
 * A Dutch verb Reading's heading: its Citation (`wachten`, `op|bellen`,
 * `zich herinneren`) with any separable prefix split off by a muted bar.
 */
export const renderHeadingNlLexemeVerb = ((context) => {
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
					{citedVerbPart(part, hasSepPrefix)}
				</Fragment>
			))}
		/>
	);
}) satisfies NoteBlockRenderer<"nl", "Reading", "Lexeme", "VERB">;

function citedVerbPart(part: CitationPart, separablePrefix: string | null) {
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

/** A Dutch Surface's heading: base-order form with separable prefix bar and caseless `zich`. */
export const renderHeadingNlSurface = ((context) => (
	<SurfaceHeading
		context={context}
		title={(active) => {
			if (!active) return context.noteData.target.normalizedSurface;
			const { activeReading } = context.noteData;
			const reading =
				activeReading && activeReading.lemmaId === active.lemmaId
					? activeReading
					: null;
			return (
				<ValencyLineView
					parts={dutchSurfaceLine(active.presented, reading)}
				/>
			);
		}}
	/>
)) satisfies NoteBlockRenderer<"nl", "Surface">;

/** A Dutch Attestation's heading, naming its base-order Surface cleanly. */
export const renderHeadingNlAttestation = ((context) => (
	<AttestationHeading
		context={context}
		surfaceTitle={valencyLineText(
			dutchSurfaceLine(
				context.noteData.presented.surface,
				context.noteData.reading,
			),
		)}
	/>
)) satisfies GrammaticalDefaultRenderer<"Attestation">;
