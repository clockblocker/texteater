import type {
	AxisTab,
	BridgeEntry,
	CardKind,
	DealtDeck,
	EncounterStage,
	LatheStop,
} from "./model";
import { bridgeEntries } from "./story";

export type ConcreteApproach = "adaptive" | "deterministic";

/**
 * Computes which Cards sit in the Deck (ADR 0011 back-to-front order:
 * Attestation -> Surface -> Lemma -> Reading) and whether Adaptive mode
 * compresses a mastered regular Surface into a quiet hairline collar on the
 * Reading card.
 *
 * Key rules tested:
 * - Bare/article-wrapped Nom.Sg Grundform (`der Hund`) deals Reading only.
 * - Cross-Paragraph Amnesia fix: Lemma Hub deals whenever `readingCount > 1`
 *   OR `metLemmaUnitIds.length >= 2` OR derivational Grundform (`Unabhängigkeit`).
 * - Adaptive Deck compresses ONLY `compressibleRegularRule` at `stage === "mastered"`.
 *   Irregulars, splits, fusions, doublets, lapses, and leeches stay full tails.
 * - Deterministic Deck NEVER changes Deck card count with encounter stage.
 */
export function dealDeck(
	entry: BridgeEntry,
	approach: ConcreteApproach,
	stage: EncounterStage,
	metUnitIds: ReadonlySet<string>,
): DealtDeck {
	const cards: CardKind[] = [];
	let compressedCollar: DealtDeck["compressedCollar"] = null;

	if (entry.attestation) {
		cards.push("attestation");
	}

	if (entry.surface) {
		const compress =
			approach === "adaptive" &&
			stage === "mastered" &&
			entry.compressibleRegularRule;
		if (compress) {
			compressedCollar = {
				kind: "surface",
				label: entry.collarLabel ?? entry.surface.title,
				ruleChip: entry.surface.rule.chip,
			};
		} else {
			cards.push("surface");
		}
	}

	const metForLemma = metSiblingCount(entry, metUnitIds);
	const needsLemma =
		entry.readingCount > 1 ||
		metForLemma >= 2 ||
		entry.archetype === "derivation";
	if (needsLemma) {
		cards.push("lemma");
	}

	cards.push("reading");
	return { cards, compressedCollar };
}

/** How many distinct forms of `entry`'s lemma have been met in this session. */
export function metSiblingCount(
	entry: BridgeEntry,
	metUnitIds: ReadonlySet<string>,
): number {
	const seen = new Set<string>();
	seen.add(entry.unitId);
	for (const sibling of entry.lemma.siblings) {
		if (sibling.unitId && metUnitIds.has(sibling.unitId)) {
			seen.add(sibling.unitId);
		}
	}
	return seen.size;
}

/**
 * Other unitIds in the same reading passage that belong to `entry`'s lemma and
 * were already met — rendered as subtle Ground Encounter Echo underlines.
 */
export function groundEchoUnitIds(
	entry: BridgeEntry | null,
	metUnitIds: ReadonlySet<string>,
): ReadonlySet<string> {
	if (!entry) return new Set();
	const echoes = new Set<string>();
	for (const candidate of bridgeEntries) {
		if (
			candidate.lemmaKey === entry.lemmaKey &&
			candidate.unitId !== entry.unitId &&
			metUnitIds.has(candidate.unitId)
		) {
			echoes.add(candidate.unitId);
		}
	}
	return echoes;
}

/** Maps a 0..100 continuous lathe scrub value to the nearest discrete stop. */
export function latheStopAt(
	stops: readonly [LatheStop, LatheStop, LatheStop],
	progress: number,
): { readonly stop: LatheStop; readonly index: 0 | 1 | 2 } {
	if (progress < 34) return { stop: stops[0], index: 0 };
	if (progress < 67) return { stop: stops[1], index: 1 };
	return { stop: stops[2], index: 2 };
}

/** Cover Sheet 5-Axis Facet tabs; `spelling` appears only when ambiguous. */
export function coverAxesOf(entry: BridgeEntry): readonly AxisTab[] {
	const base: AxisTab[] = ["forms", "family", "pattern", "clause"];
	if (entry.cover.spelling && entry.cover.spelling.length > 0) {
		base.push("spelling");
	}
	return base;
}

/** Default pre-seeded met units so clicking `ist … gegangen` shows ¶1/¶2 echoes immediately. */
export function seededMetUnits(): ReadonlySet<string> {
	return new Set(["ging", "geht", "haeusern", "baenke"]);
}
