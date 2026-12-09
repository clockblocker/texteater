/**
 * The shapes `segment.inUnits` hands on: a Segment, a unit with its route,
 * and the Segmented Sentence and Segmented Text they make up (Dumgen ADR
 * 0004, ADR 0007).
 */
import { routeOf } from "dumling";
import type * as Dumling from "dumling/types";

/**
 * The languages Dumgen runs, each with a module in `languages.ts`.
 */
export const segmentLanguages = ["de", "nl", "he"] as const;

export type SegmentLanguage = (typeof segmentLanguages)[number];

/** Whether `language` is one of the registered `SegmentLanguage`s. */
export function isSegmentLanguage(
	language: string,
): language is SegmentLanguage {
	return (segmentLanguages as readonly string[]).includes(language);
}

/** Whether a language separates words with spaces (`"whitespace"`) or writes words adjacently (`"none"`, e.g. Japanese, Chinese). */
export type WordSeparation = "whitespace" | "none";

/**
 * The one clickable piece of a Segmented Sentence, or the whitespace,
 * punctuation or opaque text between them. A fused word yields one Segment
 * per component, each with the `surface` it stands for: `m` of `im` stands
 * for `dem`. Adjacent `ResolvableText` segments belong to one fusion when they
 * share a `fusionGroup` id (required in whitespace-free scripts; whitespace
 * languages fall back to adjacency when `fusionGroup` is omitted).
 */
export type Segment = {
	readonly kind:
		| "ResolvableText"
		| "OpaqueText"
		| "Whitespace"
		| "Punctuation";
	readonly text: string;
	readonly surface?: string;
	readonly fusionGroup?: number;
};

/**
 * The Families a biggest unit routes to: every Dumling Family but Morpheme,
 * which belongs to `segment.inMorphemes`.
 */
type UnitFamily<L extends SegmentLanguage> = Exclude<
	Dumling.Family<L>,
	"Morpheme"
>;

/**
 * Where a click on a unit routes: language, Family and a Kind of that
 * Family, as Dumling names them (`{ language: "de", family: "Locution",
 * kind: "ADV" }`).
 */
type Routes = {
	[L in SegmentLanguage]: {
		[F in UnitFamily<L>]: {
			readonly language: L;
			readonly family: F;
			readonly kind: Dumling.Kind<L, F>;
		};
	}[UnitFamily<L>];
};

export type Route<Language extends SegmentLanguage = SegmentLanguage> =
	Routes[Language];

/**
 * The Route a Dumling Lemma route names, as a fresh object, or undefined
 * where no click routes: a language Dumgen doesn't run, or a Morpheme, which
 * belongs to `segment.inMorphemes`.
 */
export function segmentRouteOf(route: Dumling.LemmaRoute): Route | undefined {
	const fresh = routeOf(route);
	if (!isSegmentLanguage(fresh.language) || fresh.family === "Morpheme")
		return undefined;
	// TypeScript does not narrow `fresh`'s correlated union after `isSegmentLanguage`
	// and `family !== "Morpheme"`, both of which establish membership in `Route`.
	return fresh as Route;
}

/**
 * The authored DET or PRON identity the route judge picked for a one-piece
 * unit whose spelling realizes authored members (#864): its Kind, Canonical
 * Form, pronoun type, and `poss` when the identity is possessive. It always
 * agrees with the unit's route, and the click builds the unit's Lemma from
 * it, asking only about the occurrence's cell.
 */
export type ClosedClassIdentity = {
	readonly kind: "DET" | "PRON";
	readonly canonicalForm: string;
	readonly pronType: string | null;
	readonly poss?: "Yes";
};

/**
 * One biggest unit (Dumgen ADR 0007): the indices of its Segments in its
 * Sentence's Segments, ascending, discontinuous ones included (#767), and
 * its route or `Unresolved`. A borderline unit also carries route
 * variants, its route first; the evaluator reads
 * them and a click ignores them (#860). A one-piece DET or PRON unit
 * carries the closed-class identity it was routed by, if any (#864).
 */
export type Unit<L extends SegmentLanguage = SegmentLanguage> = {
	segments: number[];
	route: Routes[L] | "Unresolved";
	variants?: Routes[L][];
	identity?: ClosedClassIdentity;
};

/**
 * One Sentence as intake leaves it: its Stitched Text, its Segments, which
 * concatenated give the text back, and its units. Every ResolvableText
 * Segment belongs to exactly one unit, unless the Sentence `failed`.
 */
export type SegmentedSentence<L extends SegmentLanguage = SegmentLanguage> = {
	readonly text: string;
	readonly segments: readonly Segment[];
	readonly units: readonly Unit<L>[];
	/**
	 * Present only when the Sentence's segmentation failed (#861): it has no
	 * units, and its Segments are the Segment stage's, or code's alone when
	 * that stage failed too, every written run kept whole. The reason is in
	 * the operation's trace, not here; a click segments the Sentence again.
	 */
	readonly failed?: true;
};

/** A text's paragraphs, each with its Segmented Sentences in order. */
export type SegmentedText<L extends SegmentLanguage = SegmentLanguage> = {
	readonly language: L;
	readonly paragraphs: readonly {
		readonly sentences: readonly SegmentedSentence<L>[];
	}[];
};
