import type { Id } from "../convex/_generated/dataModel";
import type { SupportedTargetLanguage } from "./supported-target-language";

/**
 * A Scroll to open. `focusAttestationId` names the occurrence Go to source
 * lands on: the Scroll arrives scrolled to its Sentence with its members lit.
 * `title` is what the Library calls the Scroll. Both are presentation state
 * and add no identity.
 */
export type ScrollTarget = {
	readonly kind: "Scroll";
	readonly scrollId: string;
	readonly focusAttestationId?: string;
	readonly title?: string;
};

/**
 * A Section to open: its Codex. `title` is what the Library or a Codex
 * called it; presentation state, no identity.
 */
export type SectionTarget = {
	readonly kind: "Section";
	readonly sectionId: string;
	readonly title?: string;
};

/**
 * Where Go to source lands: a Scroll at one occurrence, named as the Library
 * names it, so its Cover is titled before the Scroll loads (tf-demo ADR 0008).
 */
export type SourceScrollTarget = ScrollTarget & {
	readonly focusAttestationId: string;
	readonly title: string;
};

export type ReadingNoteTarget = {
	readonly kind: "Reading";
	readonly readingId: string;
};

export type LemmaNoteTarget = {
	readonly kind: "Lemma";
	readonly lemmaId: Id<"lemmas">;
};

export type SurfaceNoteTarget = {
	readonly kind: "Surface";
	readonly language: SupportedTargetLanguage;
	readonly normalizedSurface: string;
};

export type AttestationNoteTarget = {
	readonly kind: "Attestation";
	readonly attestationId: Id<"attestations">;
};

export type ShadowNoteTarget = {
	readonly kind: "Shadow";
	readonly shadowId: string;
};

/** An Authored Guide Sheet opened as a Compass Cover or `/guide/<id>` deep-link (ADR 0058 + ADR 0060). */
export type GuideTarget = {
	readonly kind: "Guide";
	readonly guideId: string;
	readonly bandId?: string;
	readonly title?: string;
};

export type FacetedLensId =
	| "konnektoren"
	| "modalpartikeln"
	| "adpositions"
	| "wh-adverbs"
	| "government";

export type MatrixLensId = "pronominaladverbien" | "de-posture-motion";

export type ComparativeLensAxis = "causativeOf" | "converse" | "antonym";

/** A Structural Lens Sheet (`Wortliste`) opened as a Compass Cover or `/lens/...` deep-link (ADR 0059). */
export type LensTarget =
	| {
			readonly kind: "Lens";
			readonly lensKind: "faceted";
			readonly language: SupportedTargetLanguage;
			readonly lensId: FacetedLensId;
			readonly facetKey?: string;
	  }
	| {
			readonly kind: "Lens";
			readonly lensKind: "matrix";
			readonly language: SupportedTargetLanguage;
			readonly lensId: MatrixLensId;
	  }
	| {
			readonly kind: "Lens";
			readonly lensKind: "comparative";
			readonly language: SupportedTargetLanguage;
			readonly axis: ComparativeLensAxis;
	  }
	| {
			readonly kind: "Lens";
			readonly lensKind: "hub";
			readonly language: SupportedTargetLanguage;
			readonly canonicalForm: string;
			readonly family?: string;
			readonly formKind?: string;
			readonly shadowId?: string;
	  };

/** An on-demand Lexicon Contrast Sheet comparing 2–4 Readings side by side (ADR 0059). */
export type ContrastTarget = {
	readonly kind: "Contrast";
	readonly language: SupportedTargetLanguage;
	readonly readingIds: readonly string[];
};

/** @deprecated Prefer LemmaNoteTarget, SurfaceNoteTarget, or AttestationNoteTarget. */
export type RouteNoteTarget =
	| LemmaNoteTarget
	| SurfaceNoteTarget
	| AttestationNoteTarget;
