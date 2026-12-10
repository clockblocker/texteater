import { NoteMorphReveal } from "lego";
import { formatLemmaMetadata } from "../../../../caption/metadata";
import type { RoutePresentationCapabilities } from "../../../../note/capabilities";
import type { NoteDataFor } from "../../../../note/data";
import { ConceptChipRow } from "../../common/concept-chips";

/**
 * Lemma Note sub-header directly beneath the Heading (ADR 0060):
 * pairs quiet grammatical metadata (folded in Card, revealed in Sheet via
 * `NoteMorphReveal`) with compact clickable Grammar Concept chips. Participle
 * concepts stay woven directly inside the Participial adjectives section when
 * that section is present.
 */
export function LemmaSubHeader({
	note,
	capabilities,
}: {
	readonly note: NoteDataFor<"Lemma">;
	readonly capabilities: RoutePresentationCapabilities;
}) {
	const metadata = formatLemmaMetadata(note.presented);
	const hasParticipialSection = note.participialAdjectives.length > 0;
	const concepts = (note.concepts ?? []).filter(
		(chip) => !(hasParticipialSection && chip.reason === "participle"),
	);

	if (metadata.length === 0 && concepts.length === 0) return null;

	return (
		<div data-slot="lemma-subheader" className="flex flex-col gap-1.5">
			{metadata.length > 0 ? (
				<NoteMorphReveal visibility="sheet">
					<div
						data-slot="lemma-metadata"
						className="flex flex-wrap items-center gap-y-1 text-xs leading-[1.4] text-ink-muted"
					>
						{metadata.map((item) => (
							<span key={item}>{item}</span>
						))}
					</div>
				</NoteMorphReveal>
			) : null}
			{concepts.length > 0 ? (
				<ConceptChipRow
					concepts={concepts}
					follow={capabilities.follow}
					cardCap={3}
					interactiveOnDeck
					dataSlot="lemma-concept-chips"
				/>
			) : null}
		</div>
	);
}
