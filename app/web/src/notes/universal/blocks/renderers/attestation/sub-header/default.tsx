import type { RoutePresentationCapabilities } from "../../../../note/capabilities";
import type { NoteDataFor } from "../../../../note/data";
import { ConceptChipRow } from "../../common/concept-chips";

/**
 * Attestation Note sub-header directly beneath the Heading (ADR 0060):
 * surfaces clickable 80/20 Grammar Concept chips right where the learner looks
 * when inspecting an attested form. Fusion concepts stay woven directly inside
 * the Fusion block when one is present, preventing duplicate chips.
 */
export function AttestationSubHeader({
	note,
	capabilities,
}: {
	readonly note: NoteDataFor<"Attestation">;
	readonly capabilities: RoutePresentationCapabilities;
}) {
	const hasFusionBlock = note.presented.fusions.length > 0;
	const concepts = (note.concepts ?? []).filter(
		(chip) => !(hasFusionBlock && chip.reason === "fusion"),
	);
	if (concepts.length === 0) return null;

	return (
		<div
			data-slot="attestation-subheader"
			className="flex flex-col gap-1.5"
		>
			<ConceptChipRow
				concepts={concepts}
				follow={capabilities.follow}
				cardCap={3}
				interactiveOnDeck
				dataSlot="attestation-concept-chips"
			/>
		</div>
	);
}
