import type { NoteLayoutBlockKind } from "../../blocks/kind";

export const WEIGHT_FOR_NOTE_LAYOUT_BLOCK_KIND = {
	Translations: 1,
	Definition: 2,
	Breakdown: 3,
	Guide: 4,
	Relations: 5,
	Valency: 6,
	PersonalAnnotation: 7,
	Fusion: 8,
	Routes: 9,
	Formations: 10,
} as const satisfies Record<NoteLayoutBlockKind, number>;
