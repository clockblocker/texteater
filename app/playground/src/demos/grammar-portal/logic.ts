import type {
	BloomSpec,
	CardKind,
	GrammarCase,
	GridCell,
	HistoryMode,
	LicenceReading,
	Sighting,
	SpineLine,
} from "./model";

/** Whether a sighting counts as personally met in the chosen history stage. */
export function isPersonalSighting(
	sighting: Sighting | undefined,
	history: HistoryMode,
): boolean {
	if (!sighting) return false;
	return history === "day-1" ? sighting.metOnDay1 : sighting.metInChapter5;
}

/** Partition Echo Loom lines into personal conquests vs. cold-start corpus seeds. */
export function partitionSightings(
	lines: readonly SpineLine[],
	history: HistoryMode,
): {
	readonly personal: readonly SpineLine[];
	readonly seeds: readonly SpineLine[];
} {
	const personal: SpineLine[] = [];
	const seeds: SpineLine[] = [];
	for (const line of lines) {
		if (isPersonalSighting(line.sighting, history)) {
			personal.push(line);
		} else {
			seeds.push(line);
		}
	}
	return { personal, seeds };
}

/** Cells in a grid BloomSpec that share the exact surface form with the active cell. */
export function syncreticTwinsOf(bloom: BloomSpec): readonly GridCell[] {
	if (
		bloom.kind !== "article-square" &&
		bloom.kind !== "declension-grid" &&
		bloom.kind !== "noun-grid" &&
		bloom.kind !== "verb-ablaut"
	) {
		return [];
	}
	return bloom.cells.filter((cell) => cell.syncreticTwin);
}

/** Active LicenceGroup reading for a conditioned doublet (e.g. Bänke → 🪑). */
export function resolveLicenceGroup(bloom: BloomSpec): LicenceReading | null {
	if (bloom.kind !== "licence-doublet") return null;
	return bloom.groups.find((group) => group.active) ?? null;
}

/** True when a case has a zero-marked inflected cell (e.g. plural Mädchen). */
export function isZeroMarkedCase(grammarCase: GrammarCase): boolean {
	const { bloom } = grammarCase.surface;
	if (bloom.kind !== "noun-grid") return false;
	return bloom.cells.some((cell) => cell.active && cell.zeroMarked);
}

/** False for multi-word Locutions where Bloom Cell refuses to fake a paradigm table. */
export function hasParadigmTable(grammarCase: GrammarCase): boolean {
	return grammarCase.surface.bloom.kind !== "locution-frame";
}

/** ADR 0011 back-to-front deal order: Attestation (if any) → Surface → Lemma → Reading. */
export function deckCardsFor(grammarCase: GrammarCase): readonly CardKind[] {
	const cards: CardKind[] = [];
	if (grammarCase.attestation) cards.push("attestation");
	cards.push("surface", "lemma", "reading");
	return cards;
}
