import type {
	AttestationMember,
	SurfaceFeatures,
	SurfaceSpelling,
} from "./generated/unit-parts.js";
import type { Family, Kind, Language } from "./generated/units.js";

/**
 * Shallow, non-union read view of any Lemma's shared envelope. Every concrete
 * `Lemma<L, F, K>` is assignable to `LemmaHeader<L>` without narrowing the
 * route union; use `Lemma` when route-correlated Core Features are needed.
 */
export type LemmaHeader<L extends Language = Language> = {
	readonly unitKind: "Lemma";
	readonly language: L;
	readonly family: Family<L>;
	readonly kind: Kind<L>;
	readonly canonicalForm: string;
	readonly coreFeatures: { readonly [feature: string]: unknown };
	readonly syncretic?: readonly string[];
};

/**
 * Shallow, non-union read view of any Surface's shared envelope. Every
 * concrete `Surface<L, F, K>` is assignable to `SurfaceHeader<L>`.
 */
export type SurfaceHeader<L extends Language = Language> = {
	readonly unitKind: "Surface";
	readonly language: L;
	readonly lemma: LemmaHeader<L>;
	readonly normalizedSurface: string;
	readonly spelling: SurfaceSpelling;
	readonly surfaceFeatures: SurfaceFeatures;
	readonly inflectionalFeatures?: {
		readonly [feature: string]: unknown;
	} | null;
	readonly syncretic?: readonly string[];
};

/**
 * Shallow, non-union read view of any Reading's shared envelope. Every
 * concrete `Reading<L, F, K>` (including Foreign Readings, which omit
 * `emojiDescription`) is assignable to `ReadingHeader<L>`.
 */
export type ReadingHeader<L extends Language = Language> = {
	readonly unitKind: "Reading";
	readonly lemma: LemmaHeader<L>;
	readonly emojiDescription?: string;
};

/**
 * Shallow, non-union read view of any Attestation's shared envelope. Every
 * concrete `Attestation<L, F, K>` is assignable to `AttestationHeader<L>`.
 */
export type AttestationHeader<L extends Language = Language> = {
	readonly unitKind: "Attestation";
	readonly surface: SurfaceHeader<L>;
	readonly members: readonly AttestationMember[];
	readonly realizationCoverage: "Full" | "Partial";
};
