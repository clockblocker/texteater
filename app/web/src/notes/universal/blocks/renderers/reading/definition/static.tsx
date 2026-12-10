import { NoteLinesSkeleton, NoteProse, NoteSection } from "lego";

import { ReaderSentence } from "@/views/reader-sentence";
import { isScrollLanguage } from "../../../../../../../shared/supported-target-language";
import { dirOf } from "../../../../../../../shared/text-direction";
import type { DefinitionCapabilities } from "../../../../note/capabilities";
import { isPrimaryMeaningPending } from "../../../../note/primary-knowledge";
import type { ReadingDefaultRenderer } from "../../../renderer";

type DefinitionText =
	Parameters<ReadingDefaultRenderer>[0]["noteData"]["definitionText"];

/**
 * The Reading's definition. Shows a skeleton while the definition itself is
 * generating, renders unclickable prose as soon as the definition text lands
 * (including while segmentation into units is still pending or on a Card),
 * and upgrades in place to a clickable Sentence once its Definition Text is
 * ready on a Sheet.
 */
export const renderReadingDefinition = (({
	noteData,
	PresentationCapabilities,
}) => {
	const { knowledgeSettings, definition, arrival } = PresentationCapabilities;
	if (!knowledgeSettings.definition) return null;
	const language = noteData.reading.lemma.language;
	const text = noteData.knowledge.definition;
	const definitionText: DefinitionText | undefined = noteData.definitionText;
	const pendingMeaning = isPrimaryMeaningPending(noteData, knowledgeSettings);

	if (pendingMeaning) {
		return (
			<NoteSection
				label=""
				aria-label="Definition"
				data-block-kind="definition"
				aria-busy="true"
			>
				<div key="pending">
					<NoteLinesSkeleton
						className="max-w-[36rem]"
						widths={["w-full", "w-11/12", "w-1/2"]}
					/>
				</div>
			</NoteSection>
		);
	}

	if (text === undefined) return null;

	const content =
		definitionText?.state === "Failed" ? (
			<div
				className="rounded-lg border border-destructive/40 px-2 py-1"
				role="alert"
			>
				<NoteProse
					as="div"
					lang={language}
					dir={dirOf(language)}
					className="text-[length:var(--note-definition-size,0.9rem)] text-ink-soft"
				>
					{text}
				</NoteProse>
				<p className="mt-1 text-sm text-destructive">
					{definitionText.failureMessage ??
						"This definition could not be segmented."}
				</p>
			</div>
		) : definitionText?.state === "Ready" && definition ? (
			<DefinitionSentence
				sentence={definitionText.sentence}
				language={language}
				capabilities={definition}
			/>
		) : (
			<NoteProse
				as="div"
				lang={language}
				dir={dirOf(language)}
				className="text-[length:var(--note-definition-size,0.9rem)] text-ink-soft"
			>
				{text}
			</NoteProse>
		);

	const foldForUsageTip = Boolean(noteData.usageTip);

	return (
		<NoteSection
			label=""
			aria-label="Definition"
			data-block-kind="definition"
			visibility={foldForUsageTip ? "sheet" : "always"}
		>
			<div
				key="ready"
				className={arrival?.meaning ? "note-arrival" : undefined}
			>
				{content}
			</div>
		</NoteSection>
	);
}) satisfies ReadingDefaultRenderer;

function DefinitionSentence({
	sentence,
	language,
	capabilities,
}: {
	readonly sentence: Extract<DefinitionText, { state: "Ready" }>["sentence"];
	readonly language: string;
	readonly capabilities: DefinitionCapabilities;
}) {
	return (
		<>
			<NoteProse
				as="div"
				data-slot="definition-sentence"
				lang={language}
				dir={dirOf(language)}
				className="text-[length:var(--note-definition-size,0.9rem)] text-ink-soft"
			>
				<ReaderSentence
					sentence={sentence}
					scrollTargetLanguage={
						isScrollLanguage(language) ? language : undefined
					}
					className="text-reader__sentence"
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
			</NoteProse>
			{capabilities.error ? (
				<p className="mt-2 text-sm text-destructive" role="alert">
					{capabilities.error}
				</p>
			) : null}
		</>
	);
}
