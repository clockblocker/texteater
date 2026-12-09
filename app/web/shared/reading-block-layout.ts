import { reconcileSerializedBlockLayout } from "./note-block-layout";
import type { SupportedTargetLanguage } from "./supported-target-language";

/**
 * Stored Reading Block layouts and their algebra, which the direct
 * manipulation in {@link https://github.com/clockblocker/texteater/issues/408}
 * will edit. The Anchor Blocks, Heading and Source Contexts, are pinned
 * (tf-demo ADR 0006), so no layout can store them.
 */
export const READING_BLOCK_KIND_VALUES = [
	"Definition",
	"Breakdown",
	"Translations",
	"Relations",
	"Valency",
	"PersonalAnnotation",
	"Paradigm",
] as const;

export type ReadingBlockKind = (typeof READING_BLOCK_KIND_VALUES)[number];

export type ReadingBlockRoute = {
	readonly targetLanguage: SupportedTargetLanguage;
	readonly family: string;
	readonly kind: string;
};

export type SerializedReadingBlockLayout = {
	readonly order: readonly ReadingBlockKind[];
	readonly hidden: readonly ReadingBlockKind[];
};

/**
 * Layout preferences contain presentation order and visibility only. The Note
 * renderer registry decides which Blocks are available for a grammatical route.
 */
export const DEFAULT_DE_READING_LANGUAGE_LAYOUT = {
	order: [
		"Definition",
		"Breakdown",
		"Translations",
		"Relations",
		"Valency",
		"PersonalAnnotation",
	],
	hidden: [],
} as const satisfies SerializedReadingBlockLayout;

const DEFAULT_NL_READING_LANGUAGE_LAYOUT = {
	order: [
		"Definition",
		"Breakdown",
		"Translations",
		"Relations",
		"Valency",
		"PersonalAnnotation",
	],
	hidden: [],
} as const satisfies SerializedReadingBlockLayout;

/** Default Reading Block layout per supported target language. */
export const DEFAULT_READING_LANGUAGE_LAYOUTS: Readonly<
	Record<SupportedTargetLanguage, SerializedReadingBlockLayout>
> = {
	de: DEFAULT_DE_READING_LANGUAGE_LAYOUT,
	nl: DEFAULT_NL_READING_LANGUAGE_LAYOUT,
	he: {
		order: [
			"Valency",
			"Paradigm",
			"Relations",
			"Translations",
			"Definition",
			"PersonalAnnotation",
		],
		hidden: [],
	},
};

export function reconcileReadingBlockLayout(
	layout: SerializedReadingBlockLayout,
	available: readonly ReadingBlockKind[] = DEFAULT_DE_READING_LANGUAGE_LAYOUT.order,
	preferredOrder: readonly ReadingBlockKind[] = available,
): { order: ReadingBlockKind[]; hidden: ReadingBlockKind[] } {
	return reconcileSerializedBlockLayout(layout, available, preferredOrder);
}

export function assertReadingBlockOrder(
	order: readonly ReadingBlockKind[],
	available: readonly ReadingBlockKind[] = READING_BLOCK_KIND_VALUES,
): void {
	if (
		order.length === 0 ||
		new Set(order).size !== order.length ||
		order.some((blockKind) => !available.includes(blockKind))
	) {
		throw new Error(
			"Reading Block order must contain configured Blocks at most once.",
		);
	}
}

export function assertReadingBlockSupported(
	blockKind: ReadingBlockKind,
	available: readonly ReadingBlockKind[] = READING_BLOCK_KIND_VALUES,
): void {
	if (!available.includes(blockKind)) {
		throw new Error(`Unsupported Reading Block: ${blockKind}.`);
	}
}
