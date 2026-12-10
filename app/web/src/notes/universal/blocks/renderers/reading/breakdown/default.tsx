import { NoteList, NoteMorphReveal, NoteSection } from "lego";
import { useState } from "react";

import { ReaderSentence } from "@/views/reader-sentence";
import type { WorkspaceTarget } from "@/workspace/workspace-subject";
import {
	isScrollLanguage,
	isSupportedTargetLanguage,
} from "../../../../../../../shared/supported-target-language";
import type { DefinitionCapabilities } from "../../../../note/capabilities";
import type { NoteDataFor } from "../../../../note/data";
import type { CitationPresenter } from "../../../citation";
import type { ReadingDefaultRenderer } from "../../../renderer";
import { FormationsSection } from "../../common/formations";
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
						{ sentence: clicked, language },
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
	formations,
	readingId,
	canonicalForm,
	language,
	family,
	kind,
	cite,
	follow,
	foldInCard,
	animateArrival,
}: {
	readonly breakdown: ReadingNoteData["breakdown"];
	readonly breakdownText: ReadingNoteData["breakdownText"];
	readonly breakdownSelection?: DefinitionCapabilities;
	readonly sourceLinks: NonNullable<ReadingNoteData["sourceLinks"]>;
	readonly formations: NonNullable<ReadingNoteData["formations"]>;
	readonly readingId: string;
	readonly canonicalForm: string;
	readonly language: string;
	readonly family: string;
	readonly kind: string;
	readonly cite: CitationPresenter;
	readonly follow: Follow;
	readonly foldInCard: boolean;
	readonly animateArrival: boolean;
}) {
	const [arrived] = useState(() => animateArrival);
	const constituents = breakdown?.constituents;
	const morphemes = breakdown?.morphemes;
	const interactiveBreakdown =
		breakdownText && breakdownSelection ? breakdownText : undefined;
	const sheetOnly =
		foldInCard ||
		(!constituents && !interactiveBreakdown && sourceLinks.length === 0);
	const onOpenHubLens = isSupportedTargetLanguage(language)
		? () =>
				follow({
					kind: "Lens",
					lensKind: "hub",
					language,
					canonicalForm,
					family,
					formKind: kind,
				})
		: undefined;
	return (
		<NoteSection
			label="Parts"
			data-block-kind="breakdown"
			cardBand="utility"
			visibility={sheetOnly ? "sheet" : "always"}
			className={arrived ? "note-arrival" : undefined}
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
				{formations.length > 0 ? (
					<NoteMorphReveal visibility="sheet">
						<FormationsSection
							formations={formations}
							follow={follow}
							cite={cite}
							onOpenHubLens={onOpenHubLens}
							inline
						/>
					</NoteMorphReveal>
				) : null}
			</NoteList>
		</NoteSection>
	);
}

/**
 * What a Reading is built from (ADR 0050, ADR 0051, ADR 0059): its Constituents
 * one level down, its morphemes under the school marks, the Source an
 * unsegmentable formation names instead of Constituents, and on Sheets, the
 * Formations built on this word with a direct link to its Hub-Spoke Family Lens.
 */
export const renderDefaultReadingBreakdown = (({
	noteData,
	PresentationCapabilities,
	Citation,
}) => {
	const sourceLinks = noteData.sourceLinks ?? [];
	const formations = noteData.formations ?? [];
	const interactiveBreakdown =
		noteData.breakdownText && PresentationCapabilities.breakdown
			? noteData.breakdownText
			: undefined;
	if (
		!noteData.breakdown?.constituents &&
		!interactiveBreakdown &&
		!noteData.breakdown?.morphemes &&
		sourceLinks.length === 0 &&
		formations.length === 0
	) {
		return null;
	}
	return (
		<ReadingBreakdown
			breakdown={noteData.breakdown}
			breakdownText={noteData.breakdownText}
			breakdownSelection={PresentationCapabilities.breakdown}
			sourceLinks={sourceLinks}
			formations={formations}
			readingId={noteData.reading.readingId}
			canonicalForm={noteData.reading.lemma.canonicalForm}
			language={noteData.reading.lemma.language}
			family={noteData.reading.lemma.family}
			kind={noteData.reading.lemma.kind}
			cite={Citation}
			follow={PresentationCapabilities.follow}
			foldInCard={(noteData.knowledge.valency?.length ?? 0) > 0}
			animateArrival={Boolean(
				PresentationCapabilities.arrival?.secondary,
			)}
		/>
	);
}) satisfies ReadingDefaultRenderer;
