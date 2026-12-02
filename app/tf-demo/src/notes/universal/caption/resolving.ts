import type { FunctionReturnType } from "convex/server";
import type { api } from "../../../../convex/_generated/api";
import { SCROLL_TARGET_LANGUAGE } from "../../../../shared/supported-target-language";
import { attestationCaption, attestationNextTitle } from "./caption";
import { captionLanguages } from "./heading-caption";
import { type UnitTitlePart, unitTitleParts } from "./unit-title";
import type { Caption } from "./wording";

type ResolutionNote = NonNullable<
	FunctionReturnType<typeof api.resolutionSessions.getResolutionNote>
>;

/**
 * The caption of a running Resolution's Attestation step, from what Grammar
 * read the clicked words as. None before Grammar has read them.
 */
export function resolvingAttestationCaption(
	note: ResolutionNote,
): Caption | null {
	const { grammar } = note;
	const language =
		note.unit && note.unit.route !== "Unresolved"
			? note.unit.route.language
			: SCROLL_TARGET_LANGUAGE;
	const languages = captionLanguages(language);
	if (!grammar || !languages) return null;
	return attestationCaption(
		{
			members: grammar.members,
			valencyMembers: grammar.valencyMembers,
			kind: grammar.kind,
			segments: note.source.segments,
			memberSegmentIndices: note.source.memberSegmentIndices,
		},
		attestationNextTitle({
			language,
			normalizedSurface: grammar.normalizedSurface,
			grundform: grammar.grundform,
			spelling: grammar.spelling,
			lemma: grammar,
		}),
		languages,
	);
}

/**
 * The title of a running Resolution's unit: its members as the Session
 * knows them so far, the clicked piece emphasised.
 */
export function resolvingUnitTitle(note: ResolutionNote): UnitTitlePart[] {
	return unitTitleParts(
		note.source.segments,
		note.source.memberSegmentIndices,
		note.route.clickedSegmentIndex,
	);
}
