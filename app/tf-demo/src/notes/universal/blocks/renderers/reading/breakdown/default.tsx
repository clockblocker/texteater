import { NoteList, NoteMorphReveal, NoteSection } from "lego";

import type { WorkspaceTarget } from "@/workspace/workspace-subject";
import type { NoteDataFor } from "../../../../note/data";
import type { ReadingDefaultRenderer } from "../../../renderer";
import { ConstituentsLine } from "./constituents-line";
import { MorphemesLine } from "./morphemes-line";
import { SourceLine } from "./source-line";

type Follow = (target: WorkspaceTarget) => void;

type ReadingNoteData = NoteDataFor<"Reading">;

function ReadingBreakdown({
	breakdown,
	sourceLinks,
	readingId,
	language,
	family,
	follow,
}: {
	readonly breakdown: ReadingNoteData["breakdown"];
	readonly sourceLinks: NonNullable<ReadingNoteData["sourceLinks"]>;
	readonly readingId: string;
	readonly language: string;
	readonly family: string;
	readonly follow: Follow;
}) {
	const constituents = breakdown?.constituents;
	const morphemes = breakdown?.morphemes;
	if (!constituents && !morphemes && sourceLinks.length === 0) return null;
	const sheetOnly = !constituents && sourceLinks.length === 0;
	return (
		<NoteSection
			label="Breakdown"
			visibility={sheetOnly ? "sheet" : "always"}
		>
			{/* the morphemes line keeps room above its letters for the school
			    marks, and that room is the gap: the lines read as one block */}
			<NoteList as="div" gap="tight">
				{constituents ? (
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
 * unsegmentable formation names instead of Constituents. Each piece opens
 * the Note of the unit it links to.
 */
export const renderDefaultReadingBreakdown = (({
	noteData,
	PresentationCapabilities,
}) => (
	<ReadingBreakdown
		breakdown={noteData.breakdown}
		sourceLinks={noteData.sourceLinks ?? []}
		readingId={noteData.reading.readingId}
		language={noteData.reading.lemma.language}
		family={noteData.reading.lemma.family}
		follow={PresentationCapabilities.follow}
	/>
)) satisfies ReadingDefaultRenderer;
