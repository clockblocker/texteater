import type { NoteLayoutBlockKind } from "../../blocks/kind";

export const WEIGHT_FOR_NOTE_LAYOUT_BLOCK_KIND = {
	Definition: 1,
	Breakdown: 2,
	Translations: 3,
	Guide: 4,
	Relations: 5,
	Valency: 6,
	PersonalAnnotation: 7,
	Fusion: 8,
	Routes: 9,
	Formations: 10,
} as const satisfies Record<NoteLayoutBlockKind, number>;
