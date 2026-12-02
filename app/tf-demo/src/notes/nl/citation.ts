import { reflexiveMarker } from "dumcorpus/inventories";
import type { ReflexiveSlot } from "../../../shared/reflexive-slot";
import type {
	CitationPart,
	CitationPresenter,
} from "../universal/blocks/citation";

/**
 * The Dutch Citation of a Reading (ADR 0052, nl/ADR-0009): inserts caseless
 * `zich` (or `(zich)` when optional) right after its governed preposition
 * (`op zich nemen`, `het in zich hebben`), after leading `het` (`het zich
 * gemakkelijk maken`), or first (`zich herinneren`, `(zich) vervelen`).
 */
export const dutchCitation: CitationPresenter = ({
	lemma,
	emojiDescription,
	reflexive,
}) => {
	const slot: ReflexiveSlot | null =
		reflexive ??
		(emojiDescription?.startsWith(reflexiveMarker)
			? { status: "Required", governedCase: null, preposition: null }
			: null);
	if (!slot) return [{ kind: "Words", text: lemma.canonicalForm }];
	const words = lemma.canonicalForm.split(" ");
	const at = reflexivePosition(words, slot.preposition);
	const before = words.slice(0, at).join(" ");
	const after = words.slice(at).join(" ");
	return [
		...(before ? [{ kind: "Words", text: before } as const] : []),
		{
			kind: "Reflexive",
			text: "zich",
			optional: slot.status === "Optional",
		},
		...(after ? [{ kind: "Words", text: after } as const] : []),
	] satisfies CitationPart[];
};

function reflexivePosition(
	words: readonly string[],
	preposition: string | null,
): number {
	const governor = preposition === null ? -1 : words.indexOf(preposition);
	if (governor >= 0) return governor + 1;
	return words[0] === "het" && words.length > 1 ? 1 : 0;
}
