/**
 * What `resolve.grammar` and `resolve.reading` take and return (#859).
 * Grammar takes the stored unit a click landed on, the Sentence and its
 * neighbours, and the stored Lemmas that may name it; out comes the
 * unit's Attestation, or the judge's Unresolved, or a Catalog Miss.
 * Reading takes that Attestation, the stored Emoji Descriptions of its
 * Lemma and the one Grammar drafted; out comes a Reuse, a New or a Catalog
 * Miss. All are answers; the
 * error channel says only that no usable answer came back.
 */
import type * as Dumling from "dumling/types";
import type * as Effect from "effect/Effect";
import type {
	Route,
	SegmentedSentence,
	SegmentLanguage,
	Unit,
} from "../segment/segmented-sentence.js";

/**
 * A stored Lemma the host found under some text of the Sentence, and the
 * texts it was found under. Only one found under the unit's own words, on
 * the unit's route, reaches the Canonical Form call, as a hint.
 */
export type LemmaCandidate<L extends SegmentLanguage = SegmentLanguage> = {
	readonly lemma: Dumling.Lemma<L>;
	readonly foundUnder: readonly string[];
};

/** The Sentences just before and after the clicked one, as far as they exist. */
export type NeighbourSentences = {
	readonly before?: string;
	readonly after?: string;
};

export type ResolveGrammarInput<L extends SegmentLanguage = SegmentLanguage> = {
	readonly language: L;
	/** Dumgen's own Segmented Sentence, as intake stored it; never a failed one. */
	readonly sentence: SegmentedSentence;
	/** The stored unit, as intake returned it; the clicked Segment stays with the host. */
	readonly unit: Unit;
	/** Read only when context around the Sentence settles an occurrence (e.g. pronoun referents). */
	readonly neighbours: NeighbourSentences;
	readonly lemmaCandidates: readonly LemmaCandidate<L>[];
	/**
	 * Told once what jev judged of an open-route click, as soon as its
	 * first request is answered and while Luna may still be writing the
	 * headword (#1326). It runs beside the rest of the click, which waits
	 * for it before it returns; it cannot fail the click.
	 */
	readonly onJudged?: (judged: JudgedGrammar<L>) => Effect.Effect<void>;
};

/**
 * What `resolve.grammar` has judged of an open-route click before its
 * headword is written: the route and jev's answers to the first request,
 * read as the Attestation will hold them, with no Canonical Form and no
 * normalized Surface. `pending` names what the headword may still change:
 * e.g. a common NOUN's gender or case, or another language-specific feature.
 */
export type JudgedGrammar<L extends SegmentLanguage = SegmentLanguage> = {
	readonly route: Route;
	readonly coreFeatures: Readonly<Record<string, unknown>>;
	/** Null where the route inflects but this form shows nothing; absent where it never inflects. */
	readonly inflectionalFeatures?: Readonly<Record<string, unknown>> | null;
	readonly surfaceFeatures: Dumling.Surface<L>["surfaceFeatures"];
	readonly spelling: Dumling.Surface<L>["spelling"];
	/** Each member's Segment and orthography, in member order. */
	readonly members: readonly {
		readonly segment: number;
		readonly orthography: Dumling.Attestation<L>["members"][number]["orthography"];
	}[];
	readonly realizationCoverage: "Full" | "Partial";
	readonly pending: readonly string[];
};

/**
 * The click's answer. Unresolved is the judge's verdict, or intake's, and
 * is never re-asked (ADR 0023). A Catalog Miss is a Closed Route whose
 * authored inventory lacks the unit (ADR 0021).
 */
export type GrammarResolution<L extends SegmentLanguage = SegmentLanguage> =
	| {
			readonly _tag: "Resolved";
			readonly attestation: Dumling.Attestation<L>;
			/**
			 * The Emoji Description Luna drafted, for `resolve.reading`'s
			 * `drafted`: in the Canonical Form call, or, where code wrote the
			 * headword of a Lemma with no stored or authored Reading, alone
			 * beside jev (ADR 0031). Absent where `resolve.reading` writes
			 * none, where nothing was drafted, or where the draft is no Emoji
			 * Description.
			 */
			readonly drafted?: string;
	  }
	| { readonly _tag: "Unresolved" }
	| {
			readonly _tag: "CatalogMiss";
			readonly route: Route;
			readonly message: string;
	  };

/**
 * What `resolve.reading` takes (#859): the Attestation `resolve.grammar`
 * returned, the Sentence and the stored unit it resolved, and the Emoji
 * Descriptions of the Lemma's stored Readings. The unit only marks the
 * target in the Sentence.
 */
export type ResolveReadingInput<L extends SegmentLanguage = SegmentLanguage> = {
	readonly attestation: Dumling.Attestation<L>;
	/** Dumgen's own Segmented Sentence, as intake stored it; never a failed one. */
	readonly sentence: SegmentedSentence;
	/** The stored unit the Attestation resolves. */
	readonly unit: Unit;
	/** The Emoji Descriptions of the Lemma's stored Readings, as stored. */
	readonly candidates: readonly string[];
	/**
	 * The candidates whose stored Valency Frame has an Optional Reflexive
	 * Slot, as `(sich) ausruhen` has (ADR 0052): read only when the language
	 * supplies a `reflexivePolicy`. A click whose members hold a lexical
	 * reflexive is offered them beside the marked Readings.
	 */
	readonly optionallyReflexive?: readonly string[];
	/**
	 * The Emoji Description Luna wrote for this click before the host
	 * refused its New as stale (ADR 0031): the judge runs again over the
	 * current candidates, and a second NoMatch takes this one instead of
	 * writing another.
	 */
	readonly written?: string;
	/**
	 * The Emoji Description `resolve.grammar` drafted for this click; never
	 * the stored descriptions shaped it (ADR 0031). A draft that is one of
	 * the descriptions the judge would be offered is reused with no judge
	 * call. Any other stands only after the judge's NoMatch, or with no
	 * stored Reading to judge, where Luna would otherwise write one.
	 */
	readonly drafted?: string;
};

/**
 * The Reading's answer: a stored candidate the click reuses, as stored, or
 * a New Emoji Description, which Luna wrote or an authored Reading names
 * (ADR 0021), or a Catalog Miss when a Closed Route's Lemma has no
 * authored Reading. tf-demo recognizes an authored Reading by its value.
 */
export type ReadingResolution =
	| { readonly _tag: "Reuse"; readonly emojiDescription: string }
	| { readonly _tag: "New"; readonly emojiDescription: string }
	| {
			readonly _tag: "CatalogMiss";
			readonly route: Route;
			readonly message: string;
	  };

/** One existing stored Lemma and its Readings offered to `resolve.dictionaryLookup`. */
export type DictionaryLookupCandidate<
	L extends SegmentLanguage = SegmentLanguage,
> = {
	readonly lemma: Dumling.Lemma<L>;
	readonly readings: readonly {
		readonly emojiDescription: string;
		readonly gloss?: string;
	}[];
};

/**
 * What `resolve.dictionaryLookup` takes (ADR 0050): an unmet Tier C Lexeme,
 * Locution, or Saying Unit Shadow looked up on demand without a Scroll
 * occurrence. `contextHint` disambiguates homographs (e.g. `Seefahrt` →
 * `die See`) and MUST be omitted on `Drifted` participles so Luna never
 * invents a compound-only ghost sense.
 */
export type ResolveDictionaryLookupInput<
	L extends SegmentLanguage = SegmentLanguage,
> = {
	readonly language: L;
	readonly family: "Lexeme" | "Locution" | "Saying";
	readonly kind: string;
	readonly canonicalForm: string;
	readonly contextHint?: string;
	readonly existingCandidates?: readonly DictionaryLookupCandidate<L>[];
	/** When true, ask Luna for a valid distinct standalone sense not already in `existingCandidates`. */
	readonly forceNewReading?: boolean;
};

/** Output of `resolve.dictionaryLookup`: a validated Dumling Lemma + Emoji Description. */
export type DictionaryLookupResolution<
	L extends SegmentLanguage = SegmentLanguage,
> =
	| {
			readonly _tag: "Reuse";
			readonly lemma: Dumling.Lemma<L>;
			readonly emojiDescription: string;
	  }
	| {
			readonly _tag: "New";
			readonly lemma: Dumling.Lemma<L>;
			readonly emojiDescription: string;
			readonly senseHint: string;
	  }
	| { readonly _tag: "Unresolved"; readonly reason: string };

/**
 * What `resolve.morphemeRoot` takes (ADR 0051, ADR 0059): an open-class
 * `Morpheme/Root` looked up explicitly via the Root Hub's `Explain root` CTA.
 */
export type ResolveMorphemeRootInput<
	L extends SegmentLanguage = SegmentLanguage,
> = {
	readonly language: L;
	readonly canonicalForm: string;
	/** Attested derived words sharing this root from the Root Hub (e.g. `["spannen", "entspannen"]`). */
	readonly exampleWords?: readonly string[];
	readonly existingReadings?: readonly {
		readonly emojiDescription: string;
		readonly gloss?: string;
	}[];
};

/** Output of `resolve.morphemeRoot`: a validated `Morpheme/Root` Lemma + explanation. */
export type MorphemeRootResolution<
	L extends SegmentLanguage = SegmentLanguage,
> =
	| {
			readonly _tag: "Reuse";
			readonly lemma: Dumling.Lemma<L, "Morpheme", "Root">;
			readonly emojiDescription: string;
	  }
	| {
			readonly _tag: "New";
			readonly lemma: Dumling.Lemma<L, "Morpheme", "Root">;
			readonly emojiDescription: string;
			readonly definition: string;
			readonly translations: {
				readonly en: readonly string[];
				readonly ru: readonly string[];
			};
	  }
	| { readonly _tag: "Unresolved"; readonly reason: string };
