import { translationLanguageValues, translationText } from "dumrel";
import type * as Dumrel from "dumrel/types";
import {
	NoteBone,
	NoteSection,
	NoteTranslationList,
	NoteTranslationRow,
} from "lego";
import { Fragment, type ReactNode } from "react";

import { isPrimaryMeaningPending } from "../../../../note/primary-knowledge";
import type { ReadingDefaultRenderer } from "../../../renderer";
import { ValencyPreposition, ValencySlot } from "../../../valency-pieces";

type TranslationLanguage = (typeof translationLanguageValues)[number];

/**
 * Renders a Reading's translations using one shared molecule across Card and
 * Sheet forms: grouped uppercase `EN`/`RU` rows separated by `·`. Space-aware
 * single-line tightening in Card is expressed declaratively on
 * `NoteTranslationList`, with no forked Card/Sheet DOM trees.
 */
export const renderDefaultReadingTranslations = (({
	noteData,
	PresentationCapabilities,
}) => {
	const enabled = translationLanguageValues.filter(
		(language) =>
			PresentationCapabilities.knowledgeSettings.translations[language],
	);
	if (enabled.length === 0) return null;

	const pendingMeaning = isPrimaryMeaningPending(
		noteData,
		PresentationCapabilities.knowledgeSettings,
	);
	if (pendingMeaning) {
		// Hold calm static rows until every enabled primary Meaning aspect
		// (translations + definition) lands so Beat 2 reveals as one batch.
		return (
			<NoteSection
				label=""
				aria-label="Translations"
				data-block-kind="translations"
				aria-busy="true"
			>
				<NoteTranslationList key="pending">
					{enabled.map((language) => (
						<NoteTranslationRow key={language} language={language}>
							<NoteBone className={boneWidth(language)} />
						</NoteTranslationRow>
					))}
				</NoteTranslationList>
			</NoteSection>
		);
	}

	const rows = enabled.flatMap((language) => {
		const values = noteData.knowledge.translations?.[language] ?? [];
		return values.length > 0 ? [{ language, values }] : [];
	});
	if (rows.length === 0) return null;

	return (
		<NoteSection
			label=""
			aria-label="Translations"
			data-block-kind="translations"
		>
			<NoteTranslationList
				key="ready"
				className={
					PresentationCapabilities.arrival?.meaning
						? "note-arrival"
						: undefined
				}
			>
				{rows.map(({ language, values }) => (
					<NoteTranslationRow key={language} language={language}>
						{values.map((value, index) => (
							<Fragment key={translationText(value)}>
								{index > 0 ? (
									<span className="text-ink-faint">
										{" · "}
									</span>
								) : null}
								<TranslationPieces translation={value} />
							</Fragment>
						))}
					</NoteTranslationRow>
				))}
			</NoteTranslationList>
		</NoteSection>
	);
}) satisfies ReadingDefaultRenderer;

function boneWidth(language: TranslationLanguage): string {
	return language === "en" ? "w-16" : "w-20";
}

/**
 * A Translation's pieces, a space apart: its Preposition and Slot in the
 * styles the German Valency Line prints its own in, its Text plain
 * (ADR 0055).
 */
function TranslationPieces({
	translation,
}: {
	readonly translation: Dumrel.Translation;
}) {
	return translation.map((piece, index) => (
		<Fragment key={`${index}:${piece.kind}`}>
			{index > 0 ? " " : null}
			{renderPiece(piece)}
		</Fragment>
	));
}

function renderPiece({ kind, text }: Dumrel.TranslationPiece): ReactNode {
	switch (kind) {
		case "Text":
			return text;
		case "Preposition":
			return <ValencyPreposition>{text}</ValencyPreposition>;
		case "Slot":
			return <ValencySlot variant="gloss">{text}</ValencySlot>;
	}
}
