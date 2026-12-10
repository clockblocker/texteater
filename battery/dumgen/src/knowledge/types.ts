/**
 * What `knowledge.produce` takes and returns (#883). It runs once a click's
 * Reading has resolved: the Reading, the occurrence's Attestation and its
 * Sentence come in, with `origin` saying whether this occurrence created
 * the Reading (`New`) or reused a stored one (`TopUp`), and `request`, the
 * aspects tf-demo's coverage says the stored Reading still lacks, and
 * `paradigm`, the Variation Dimensions to write. Out come Knowledge changes,
 * Paradigm Changes, Pending Semantic Relations and per-aspect failures.
 *
 * Every failure is a value: a failed aspect leaves its siblings standing,
 * and the error channel carries only the `E` of the host's
 * `onContribution`. Bad input is a Defect.
 */
import type * as Dumling from "dumling/types";
import type * as Dumrel from "dumrel/types";
import type * as Effect from "effect/Effect";
import type {
	Segment,
	SegmentLanguage,
} from "../segment/segmented-sentence.js";

/**
 * Whether the occurrence created the Reading (`New`) or reused a stored
 * one (`TopUp`). Only a `New` occurrence's attested government joins the
 * proposed frame (#677).
 */
export type KnowledgeOrigin = "New" | "TopUp";

/** The aspects `knowledge.produce` fills, in Dumrel's names. */
export type KnowledgeAspect =
	| "transcription"
	| "definition"
	| "translations"
	| "semanticRelations"
	| "valency"
	| "source"
	| "locutionType"
	| "sayingType"
	| "formulaRole"
	| "register"
	| "attitude"
	| "variety";

/**
 * One aspect, or one leaf of it (a translation language, a relation), or one
 * Variation Dimension, that produced nothing usable (#883 point 3). A later
 * click asks for it again; nothing is retried.
 *
 * - `ProviderFailure`: a call brought no answer.
 * - `InvalidModelOutput`: an answer Dumgen or Dumrel cannot use.
 * - `Unresolved`: the judges or the writer left the aspect undecided, or
 *   the occurrence attests government Knowledge cannot hold.
 * - `CatalogMiss`: a Closed Route, or an exact authored Reading, lacks the
 *   reviewed value (ADR 0021); tf-demo attaches authored Knowledge itself.
 */
export type KnowledgeFailure = {
	readonly aspect: KnowledgeAspect | Dumrel.DimensionId;
	readonly leaf?: string;
	readonly code:
		| "ProviderFailure"
		| "InvalidModelOutput"
		| "Unresolved"
		| "CatalogMiss";
	readonly message: string;
};

/** A Knowledge change on a Reading of language `L`, as Dumrel checks it. */
export type KnowledgeChange<L extends SegmentLanguage = SegmentLanguage> =
	Dumrel.KnowledgeChange<Dumling.Reading<L>>;

/** A Semantic Relation to a Unit Shadow of language `L` that tf-demo resolves later. */
export type PendingRelation<L extends SegmentLanguage = SegmentLanguage> =
	Dumrel.PendingSemanticRelation & {
		readonly target: { readonly language: L };
	};

/** What one run produced, the shape tf-demo's port returns. */
export type KnowledgeProduction<L extends SegmentLanguage = SegmentLanguage> = {
	readonly changes: readonly KnowledgeChange<L>[];
	/**
	 * The Paradigm Changes of the requested dimensions (ADR 0048), in
	 * dimension order: per dimension a Contribute per new variant, then a
	 * License that gives the Reading an explicit Licence over the variants
	 * it takes, stored or new.
	 */
	readonly paradigmChanges: readonly Dumrel.ParadigmChange[];
	readonly pendingRelations: readonly PendingRelation<L>[];
	readonly failures: readonly KnowledgeFailure[];
};

/**
 * The occurrence's Sentence: its Segments as intake stored them, and the
 * Segments its Attestation's target covers, in order. Prompts mark the
 * target; the Sentence is evidence only (#623). With their kinds, a language
 * module may mark a partial multi-segment word written out; Knowledge sets
 * frozen without them keep the written word.
 */
export type KnowledgeSentence = {
	readonly segments: readonly {
		readonly kind?: Segment["kind"];
		readonly text: string;
	}[];
	readonly target: readonly number[];
};

export type ProduceKnowledgeInput<
	E = never,
	L extends SegmentLanguage = SegmentLanguage,
> = {
	readonly language: L;
	/**
	 * The resolved Reading. Its Emoji Description is the sense boundary of
	 * every prompt (#623); a Foreign Reading has none (ADR 0045).
	 */
	readonly reading: Dumling.Reading<L>;
	/**
	 * The occurrence's Attestation, of the Reading's Lemma. Omitted in Citation
	 * mode (ADR 0050, ADR 0034), where `valency` must not be requested.
	 */
	readonly attestation?: Dumling.Attestation<L>;
	/** Occurrence sentence; optional in Citation mode (`contextHint` provides framing). */
	readonly sentence?: KnowledgeSentence;
	/** Optional standalone framing for Citation mode (e.g. `"constituent of Meteoritenhagel"`). */
	readonly contextHint?: string;
	readonly origin: KnowledgeOrigin;
	/**
	 * The aspects to produce. An aspect the Reading's route does not apply
	 * is skipped (Dumgen ADR 0003).
	 */
	readonly request: Dumrel.KnowledgeRequestMask;
	/**
	 * The Variation Dimensions of the Reading's Lemma Paradigm to write
	 * (ADR 0048, Dumgen ADR 0003), with the Lemma's stored Paradigm and its
	 * other Readings. A dimension the route's Paradigm Policy doesn't name
	 * is skipped.
	 *
	 * - A dimension with no stored variant is written as for a Lemma's
	 *   first Reading: Luna writes the forms of the sense, and code turns
	 *   each into a variant the Reading licenses explicitly.
	 * - A dimension with stored variants, for a `New` Reading: Luna writes
	 *   its forms first, without seeing the stored ones. Forms that are the
	 *   stored variants exactly license them. Otherwise the licence judge,
	 *   one jev request for every such dimension, sees the stored and new
	 *   forms together and picks the ones the sense takes; the Reading
	 *   licenses those, and each new one becomes a variant.
	 * - A dimension with stored variants, for a `TopUp` Reading or one the
	 *   stored Paradigm already licenses, is skipped: its Licence, stated or
	 *   Unstated, stays as it is.
	 *
	 * Only this Reading is licensed; the Paradigm Changes apply to `stored`
	 * with `readings` and this Reading.
	 */
	readonly paradigm?: {
		readonly dimensions: readonly Dumrel.DimensionId[];
		/**
		 * The Lemma's stored Paradigm, as Dumdict's Lemma Record holds it;
		 * none, or an empty one, for a Lemma's first Reading.
		 */
		readonly stored?: Dumrel.LemmaParadigm;
		/**
		 * The Lemma's other Readings, every Reading `stored`'s Licences name
		 * among them; this Reading may be listed too.
		 */
		readonly readings?: readonly Dumling.Reading<L>[];
	};
	readonly onContribution?: (
		changes: readonly KnowledgeChange<L>[],
	) => Effect.Effect<void, E>;
};

/**
 * What `knowledge.accumulateTranslations` takes (ADR 0047): a click's
 * occurrence of a Reading that already has translations, and those
 * translations. Only a language given a non-empty set is checked; a
 * language with none is Knowledge Production's to fill.
 */
export type AccumulateTranslationsInput<
	L extends SegmentLanguage = SegmentLanguage,
> = {
	readonly language: L;
	/** The Reading the click resolved to, stored or authored. */
	readonly reading: Dumling.Reading<L>;
	/** The occurrence's Attestation, of the Reading's Lemma. */
	readonly attestation: Dumling.Attestation<L>;
	readonly sentence: KnowledgeSentence;
	/** The Reading's stored translations, by language, as the note holds them. */
	readonly translations: Readonly<
		Partial<
			Record<Dumrel.TranslationLanguage, readonly Dumrel.Translation[]>
		>
	>;
	/**
	 * Optional stored Knowledge context (definition, register, attitude)
	 * passed to the coverage judge so it can spot register/intensity
	 * flattening against the Reading's full sense.
	 */
	readonly definition?: string;
	readonly register?: Dumrel.Register;
	readonly attitude?: Dumrel.Attitude;
};

/**
 * What one accumulation brought: a Contribute per language that gained
 * translations, holding only the new ones, and a failure per language
 * whose call brought nothing usable, which adds nothing.
 */
export type TranslationAccumulation<
	L extends SegmentLanguage = SegmentLanguage,
> = {
	readonly changes: readonly KnowledgeChange<L>[];
	readonly failures: readonly KnowledgeFailure[];
};

/**
 * What `knowledge.accumulateValency` takes (ADR 0034): a click's occurrence
 * of a Reading and the concrete Valency Patterns already stored on it.
 */
export type AccumulateValencyInput<
	L extends SegmentLanguage = SegmentLanguage,
> = {
	readonly language: L;
	/** The Reading the click resolved to, stored or authored. */
	readonly reading: Dumling.Reading<L>;
	/** The occurrence's Attestation, of the Reading's Lemma. */
	readonly attestation: Dumling.Attestation<L>;
	readonly sentence: KnowledgeSentence;
	/** The Reading's stored concrete Valency Patterns, possibly empty. */
	readonly valency: readonly Dumrel.ValencyPattern[];
};

/**
 * What one valency accumulation brought: a Contribute holding `[pattern]`
 * when this occurrence realized a pattern not yet stored, the concrete
 * `realizedPattern` matched or extracted for this Attestation (or null when
 * no governed complement was realized), and any failure.
 */
export type ValencyAccumulation<L extends SegmentLanguage = SegmentLanguage> = {
	readonly changes: readonly KnowledgeChange<L>[];
	readonly realizedPattern: Dumrel.ValencyPattern | null;
	readonly failures: readonly KnowledgeFailure[];
};

/** One candidate `(PendingSemanticRelation, Reading)` pair for Step-3 verification (ADR 0059). */
export type ShadowPromotionPair = {
	readonly id: string;
	readonly relation: Dumrel.DirectSemanticRelation;
	readonly source: {
		readonly canonicalForm: string;
		readonly emojiDescription?: string;
		readonly kind: string;
		readonly definition?: string;
		readonly translations?: readonly string[];
		readonly valency?: readonly string[];
	};
	readonly candidate: {
		readonly readingKey: string;
		readonly canonicalForm: string;
		readonly emojiDescription?: string;
		readonly kind: string;
		readonly definition?: string;
		readonly translations?: readonly string[];
		readonly valency?: readonly string[];
		readonly paradigmForms?: readonly string[];
	};
	readonly senseGlossHint?: string;
	readonly displayFormHint?: string;
};

/** Input to `operations.knowledge.verifyShadowPromotions` (ADR 0059). */
export type VerifyShadowPromotionsInput = {
	readonly language: SegmentLanguage;
	/** Up to 10 candidate pairs verified in one batched Jev call. */
	readonly pairs: readonly ShadowPromotionPair[];
};

/** Per-pair verdict from `operations.knowledge.verifyShadowPromotions`. */
export type ShadowPromotionDecision = {
	readonly id: string;
	readonly readingKey: string;
	readonly decision: "Promote" | "Reject" | "Unsure";
	readonly confidence: number;
};
