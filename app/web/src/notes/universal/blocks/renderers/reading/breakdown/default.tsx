import { NoteList, NoteMorphReveal, NoteSection } from "lego";
import { useState } from "react";

import { ReaderSentence } from "@/views/reader-sentence";
import type { WorkspaceTarget } from "@/workspace/workspace-subject";
import {
	defaultHeadednessForLanguage,
	showZeroEndingFor,
} from "../../../../../../../shared/languages/morpheme-script";
import {
	isScrollLanguage,
	isSupportedTargetLanguage,
} from "../../../../../../../shared/supported-target-language";
import type { DefinitionCapabilities } from "../../../../note/capabilities";
import type { NoteDataFor } from "../../../../note/data";
import type { CitationPresenter } from "../../../citation";
import type { ReadingDefaultRenderer } from "../../../renderer";
import {
	FormationsSection,
	type WordFamilyRootChip,
} from "../../common/formations";
import { type BreakdownData, ConstituentsLine } from "./constituents-line";
import { MorphemesLine } from "./morphemes-line";
import { SourceLine } from "./source-line";

type Follow = (target: WorkspaceTarget) => void;
type ReadingNoteData = NoteDataFor<"Reading">;
type Constituent = NonNullable<BreakdownData["constituents"]>[number];
type Morpheme = NonNullable<BreakdownData["morphemes"]>[number];

function stripAffixHyphens(text: string): string {
	return text.replace(/^-+|-+$/gu, "");
}

function foldForComparison(text: string, language: string): string {
	return stripAffixHyphens(text).normalize("NFC").toLocaleLowerCase(language);
}

function sameTarget(a: Morpheme["target"], b: Constituent["target"]): boolean {
	if (!a && !b) return true;
	if (!a || !b) return false;
	return (
		a.family === b.family &&
		a.kind === b.kind &&
		a.canonicalForm === b.canonicalForm
	);
}

const SPECIAL_MORPHEME_KINDS = new Set(["Root", "Postfix", "Transfix"]);

function morphemeMatchesConstituent(
	morph: Morpheme,
	cons: Constituent,
	language: string,
): boolean {
	if (
		SPECIAL_MORPHEME_KINDS.has(morph.kind) &&
		!sameTarget(morph.target, cons.target)
	) {
		return false;
	}
	if (morph.target && !sameTarget(morph.target, cons.target)) {
		return false;
	}
	const expectedForm = cons.target?.canonicalForm ?? cons.letters;
	if (
		foldForComparison(morph.letters, language) !==
		foldForComparison(expectedForm, language)
	) {
		return false;
	}
	return !(language === "ja" && morph.letters !== expectedForm);
}

/**
 * 4-condition `MorphemesLine` suppression rule (Multilingual Council 6–0 consensus).
 * Suppresses `MorphemesLine` on Sheet ONLY when ALL 4 hold:
 * 1. No `Merge` atoms and 1-to-1 structural parity with `constituents` (no deeper split).
 * 2. Zero morphophonological surface shift (no umlaut/ablaut/allomorph change like `Gäst←Gast`).
 * 3. Zero hidden Root Hub / Postfix / Transfix / distinct morpheme target not shown in `constituents`.
 * 4. Japanese: never suppress when morphemes may carry reading/rendaku detail distinct from constituents.
 */
export function shouldShowMorphemesLine({
	constituents,
	morphemes,
	language,
}: {
	readonly constituents: readonly Constituent[] | undefined;
	readonly morphemes: readonly Morpheme[] | undefined;
	readonly language: string;
}): boolean {
	if (!morphemes || morphemes.length === 0) return false;
	const showZero = showZeroEndingFor(language);
	const visibleMorphemes = morphemes.filter(
		(piece) =>
			piece.kind !== "Filler" && !(piece.letters === "" && !showZero),
	);
	if (visibleMorphemes.length === 0) return false;
	if (!constituents || constituents.length === 0) return true;

	const visibleConstituents = constituents.filter(
		(piece) => piece.target || /\p{L}/u.test(piece.letters),
	);
	if (
		visibleMorphemes.some((piece) => piece.kind === "Merge") ||
		visibleMorphemes.length !== visibleConstituents.length
	) {
		return true;
	}
	return !visibleMorphemes.every((morph, i) => {
		const cons = visibleConstituents[i];
		return (
			cons !== undefined &&
			morphemeMatchesConstituent(morph, cons, language)
		);
	});
}

function breakdownSectionLabel({
	interactiveBreakdown,
	constituents,
	sourceLinks,
	family,
}: {
	readonly interactiveBreakdown: ReadingNoteData["breakdownText"] | undefined;
	readonly constituents: readonly Constituent[] | undefined;
	readonly sourceLinks: NonNullable<ReadingNoteData["sourceLinks"]>;
	readonly family: string;
}): string {
	const phraseme = family === "Locution" || family === "Saying";
	if (interactiveBreakdown || (constituents && phraseme)) return "Words";
	if (constituents && constituents.length > 0) return "Built from";
	if (sourceLinks.length > 0) return "Origin";
	return "Morphemes";
}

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
	const [activeTargetKey, setActiveTargetKey] = useState<string | null>(null);
	const constituents = breakdown?.constituents;
	const morphemes = breakdown?.morphemes;
	const interactiveBreakdown =
		breakdownText && breakdownSelection ? breakdownText : undefined;

	const showMorphemes = shouldShowMorphemesLine({
		constituents,
		morphemes,
		language,
	});

	// If MorphemesLine was suppressed on a word carrying a Root target, expose a quiet Root Hub chip in Word family.
	const suppressedRootChip: WordFamilyRootChip | undefined = !showMorphemes
		? (() => {
				const rootPiece = morphemes?.find(
					(piece) =>
						piece.kind === "Root" &&
						piece.target?.link !== null &&
						piece.target?.link !== undefined,
				);
				if (!rootPiece?.target?.link) return undefined;
				return {
					canonicalForm: rootPiece.target.canonicalForm,
					...(rootPiece.target.gloss
						? { gloss: rootPiece.target.gloss }
						: {}),
					link: rootPiece.target.link,
				};
			})()
		: undefined;

	const hasStructureContent = Boolean(
		interactiveBreakdown ||
			(constituents && constituents.length > 0) ||
			sourceLinks.length > 0 ||
			showMorphemes,
	);
	const sheetOnly =
		foldInCard ||
		(!constituents && !interactiveBreakdown && sourceLinks.length === 0);

	const sectionLabel = breakdownSectionLabel({
		interactiveBreakdown,
		constituents,
		sourceLinks,
		family,
	});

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
		<>
			{hasStructureContent ? (
				<NoteSection
					label={sectionLabel}
					data-block-kind="breakdown"
					cardBand="utility"
					visibility={sheetOnly ? "sheet" : "always"}
					className={arrived ? "note-arrival" : undefined}
				>
					<NoteList as="div" gap="default">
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
								highlightedTargetKey={activeTargetKey}
								onHoverTargetKey={setActiveTargetKey}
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
						{showMorphemes && morphemes ? (
							<NoteMorphReveal visibility="sheet">
								<MorphemesLine
									owner={readingId}
									pieces={morphemes}
									language={language}
									follow={follow}
									highlightedTargetKey={activeTargetKey}
									onHoverTargetKey={setActiveTargetKey}
								/>
							</NoteMorphReveal>
						) : null}
					</NoteList>
				</NoteSection>
			) : null}

			{formations.length > 0 || suppressedRootChip ? (
				<FormationsSection
					formations={formations}
					follow={follow}
					cite={cite}
					onOpenHubLens={onOpenHubLens}
					baseCanonicalForm={canonicalForm}
					defaultHeadedness={defaultHeadednessForLanguage(language)}
					rootChip={suppressedRootChip}
				/>
			) : null}
		</>
	);
}

/**
 * What a Reading is built from (ADR 0050, ADR 0051, ADR 0059): its 4-tier
 * Constituents (`Built from`), Source (`Origin`), precision Morphemes rail
 * with Inline Inspector (`Morphemes`), and sibling Sheet `Word family` section.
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
			foldInCard={(noteData.knowledge?.valency?.length ?? 0) > 0}
			animateArrival={Boolean(
				PresentationCapabilities.arrival?.secondary,
			)}
		/>
	);
}) satisfies ReadingDefaultRenderer;
