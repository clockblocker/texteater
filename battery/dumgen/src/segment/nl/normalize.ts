/**
 * Shared Dutch surface normalization and fusion-lookup helpers used across
 * segmentation, target marking, and grammatical resolution (nl/ADR-0010).
 */
import { dutchFusions } from "dumcorpus/inventories";
import { foldCase } from "dumling";
import type { Segment } from "../segmented-sentence.js";

/** Normalizes typographic apostrophes (`’`, `‘`, `´`, `` ` ``) to ASCII `'`. */
export const normalizeDutchApostrophe = (text: string): string =>
	text.replace(/[’‘´`]/gu, "'");

/** Lowercased Dutch token key using `surface` when expanded, normalizing apostrophes. */
export const dutchWordOf = (seg: Pick<Segment, "text" | "surface">): string =>
	foldCase(normalizeDutchApostrophe(seg.surface ?? seg.text), "nl");

/** Frozen Dutch `'s` + genitive-adverb nouns (`'s morgens`, `'s avonds`, ...). */
export const dutchFrozenSAdverbNouns = new Set([
	"morgens",
	"ochtend",
	"ochtends",
	"middags",
	"avonds",
	"nachts",
	"zomers",
	"winters",
	"maandags",
	"dinsdags",
	"woensdags",
	"donderdags",
	"vrijdags",
	"zaterdags",
	"zondags",
]);

/** Enclitic `-ie` (`gaat-ie`, `heeft-ie`) treated as a 2-piece Dutch fusion. */
const encliticIeSuffix = /^-ie$/iu;

export type AdjacentDutchFusion = {
	readonly spelling: string;
	readonly component: 0 | 1;
	readonly components: readonly [
		{ readonly span: string; readonly surface: string },
		{ readonly span: string; readonly surface: string },
	];
	readonly otherIndex: number;
};

/**
 * Checks whether `segments[segmentIndex]` is one half of a split adjacent
 * Dutch fusion (`zo'n`, `Zo'n`, `zo’n`, `da's`, or enclitic `-ie` like `gaat-ie`),
 * preserving the exact attested spans from the two segments (nl/ADR-0010).
 */
export function findAdjacentDutchFusion(
	segments: readonly { readonly kind?: string; readonly text: string }[],
	segmentIndex: number,
): AdjacentDutchFusion | undefined {
	const current = segments[segmentIndex];
	if (
		!current ||
		(current.kind !== undefined && current.kind !== "ResolvableText")
	)
		return undefined;
	const prev = segments[segmentIndex - 1];
	const next = segments[segmentIndex + 1];

	const pairs: readonly (readonly [number, number, 0 | 1, number])[] = [
		...(next && (next.kind === undefined || next.kind === "ResolvableText")
			? ([[segmentIndex, segmentIndex + 1, 0, segmentIndex + 1]] as const)
			: []),
		...(prev && (prev.kind === undefined || prev.kind === "ResolvableText")
			? ([[segmentIndex - 1, segmentIndex, 1, segmentIndex - 1]] as const)
			: []),
	];

	for (const [start, end, component, otherIndex] of pairs) {
		const left = segments[start]?.text ?? "";
		const right = segments[end]?.text ?? "";
		const spelling = `${left}${right}`;
		const key = foldCase(normalizeDutchApostrophe(spelling), "nl");
		const entry = dutchFusions[key];
		if (entry && entry.components.length === 2) {
			const [c0, c1] = entry.components;
			if (c0 && c1) {
				return {
					spelling,
					component,
					components: [
						{ span: left, surface: c0.surface },
						{ span: right, surface: c1.surface },
					],
					otherIndex,
				};
			}
		}
		if (encliticIeSuffix.test(right) && /^[\p{L}\p{M}]{2,}$/u.test(left)) {
			return {
				spelling,
				component,
				components: [
					{ span: left, surface: foldCase(left, "nl") },
					{ span: right, surface: "hij" },
				],
				otherIndex,
			};
		}
	}
	return undefined;
}
