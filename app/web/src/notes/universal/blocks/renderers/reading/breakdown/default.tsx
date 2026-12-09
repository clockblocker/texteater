import { NoteList, NoteMorphReveal, NoteSection } from "lego";

import { ReaderSentence } from "@/views/reader-sentence";
import type { WorkspaceTarget } from "@/workspace/workspace-subject";
import { isScrollLanguage } from "../../../../../../../shared/supported-target-language";
import type { DefinitionCapabilities } from "../../../../note/capabilities";
import type { NoteDataFor } from "../../../../note/data";
import type { ReadingDefaultRenderer } from "../../../renderer";
import { ConstituentsLine } from "./constituents-line";
import { MorphemesLine } from "./morphemes-line";
import { SourceLine } from "./source-line";

type Follow = (target: WorkspaceTarget) => void;

type ReadingNoteData = NoteDataFor<"Reading">;

function BreakdownSentence({
	sentence,
	language,
	capabilities,
}: {
	readonly sentence: NonNullable<ReadingNoteData["breakdownText"]>;
	readonly language: string;
	readonly capabilities: DefinitionCapabilities;
}) {
	return (
		<div
			data-breakdown-line="constituents"
			data-slot="breakdown-sentence"
			className="text-pretty"
		>
			<ReaderSentence
				sentence={sentence}
				scrollTargetLanguage={
					isScrollLanguage(language) ? language : undefined
				}
				className="m-0 text-pretty"
				unitSeparator=" · "
				underlineIdle
				selectedSegmentKey={capabilities.selectedSegmentKey}
				onSegmentClick={(clicked, index, anchor) =>
					capabilities.selectSegment(
						clicked.sentenceId,
						index,
						anchor,
					)
				}
			/>
			{capabilities.error ? (
				<p className="mt-2 text-sm text-destructive" role="alert">
					{capabilities.error}
				</p>
			) : null}
		</div>
	);
}

function ReadingBreakdown({
	breakdown,
	breakdownText,
	breakdownSelection,
	sourceLinks,
	readingId,
	language,
	family,
	follow,
}: {
	readonly breakdown: ReadingNoteData["breakdown"];
	readonly breakdownText: ReadingNoteData["breakdownText"];
	readonly breakdownSelection?: DefinitionCapabilities;
	readonly sourceLinks: NonNullable<ReadingNoteData["sourceLinks"]>;
	readonly readingId: string;
	readonly language: string;
	readonly family: string;
	readonly follow: Follow;
}) {
	const constituents = breakdown?.constituents;
	const morphemes = breakdown?.morphemes;
	const interactiveBreakdown =
		breakdownText && breakdownSelection ? breakdownText : undefined;
	if (
		!constituents &&
		!interactiveBreakdown &&
		!morphemes &&
		sourceLinks.length === 0
	) {
		return null;
	}
	const sheetOnly =
		!constituents && !interactiveBreakdown && sourceLinks.length === 0;
	return (
		<NoteSection
			label="Parts"
			data-block-kind="breakdown"
			visibility={sheetOnly ? "sheet" : "always"}
		>
			{/* the morphemes line keeps room above its letters for the school
			    marks, and that room is the gap: the lines read as one block */}
			<NoteList as="div" gap="tight">
				{interactiveBreakdown && breakdownSelection ? (
					<BreakdownSentence
						sentence={interactiveBreakdown}
						language={language}
						capabilities={breakdownSelection}
					/>
				) : constituents ? (
					<ConstituentsLine
						pieces={constituents}
						ownerFamily={family}
						language={language}
						follow={follow}
					/>
				) : null}
				{sourceLinks.map((link) => (
					<SourceLine
						key={
							link.target.kind === "Shadow"
								? link.target.shadowId
								: link.target.lemmaId
						}
						link={link}
						follow={follow}
					/>
				))}
				{morphemes ? (
					<NoteMorphReveal visibility="sheet">
						<MorphemesLine
							owner={readingId}
							pieces={morphemes}
							language={language}
							follow={follow}
						/>
					</NoteMorphReveal>
				) : null}
			</NoteList>
		</NoteSection>
	);
}

/**
 * What a Reading is built from (ADR 0050, ADR 0051): its Constituents one
 * level down, its morphemes under the school marks, and the Source an
 * unsegmentable formation names instead of Constituents. On a Sheet, a
 * phraseme's Constituents upgrade to a clickable Breakdown Sentence whose
 * pieces resolve through the click path; every other piece opens the Note
 * of the unit it links to.
 */
export const renderDefaultReadingBreakdown = (({
	noteData,
	PresentationCapabilities,
}) => (
	<ReadingBreakdown
		breakdown={noteData.breakdown}
		breakdownText={noteData.breakdownText}
		breakdownSelection={PresentationCapabilities.breakdown}
		sourceLinks={noteData.sourceLinks ?? []}
		readingId={noteData.reading.readingId}
		language={noteData.reading.lemma.language}
		family={noteData.reading.lemma.family}
		follow={PresentationCapabilities.follow}
	/>
)) satisfies ReadingDefaultRenderer;
