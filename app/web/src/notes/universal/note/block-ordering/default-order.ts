import type { NoteLayoutBlockKind } from "../../blocks/kind";

export const WEIGHT_FOR_NOTE_LAYOUT_BLOCK_KIND = {
	Definition: 1,
	Breakdown: 2,
	Translations: 3,
	Relations: 4,
	Valency: 5,
	Paradigm: 5.5,
	PersonalAnnotation: 6,
	Fusion: 7,
	Routes: 8,
	Formations: 9,
} as const satisfies Record<NoteLayoutBlockKind, number>;
