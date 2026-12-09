import { sharedLanguageAdapter } from "./languages/registry";

/**
 * A verbal Reading's subject expletive slot (`es` in German, `het` in Dutch):
 * - `Required` when every non-empty Valency Pattern lacks a nominative/subject
 *   (`geben 🌍` -> `es geben`), OR when a complementless impersonal verb
 *   (`valency: []`) has >= 1 committed finite Surface and >= 80% carry
 *   `expletive: "Subject"` (`es regnet` -> `es regnen`).
 * - `Optional` when the Reading's patterns mix personal (`Nom`/`Subject`) and
 *   subjectless frames (`fehlen` -> `(es) fehlen`).
 */
export type ExpletiveSlot = {
	readonly status: "Required" | "Optional";
	readonly pronoun: string;
};

type PatternComplement = {
	readonly kind: string;
	readonly governedCase?: string;
};

type ValencyPatternLike = readonly PatternComplement[];

type ExpletiveLemmaLike = {
	readonly language?: string;
	readonly kind?: string;
	readonly canonicalForm?: string;
};

export type SurfaceExpletiveSample = {
	readonly inflectionalFeatures?: unknown;
};

export const IMPERSONAL_FINITE_SURFACE_THRESHOLD = 0.8;

/** The language's subject expletive pronoun (`es`, `het`), or null when none. */
export function expletivePronounOf(language: string): string | null {
	return sharedLanguageAdapter(language)?.expletivePronoun ?? null;
}

export function supportsExpletiveSubject(language: string): boolean {
	return expletivePronounOf(language) !== null;
}

function startsWithPronoun(
	canonicalForm: string | undefined,
	pronoun: string,
	language: string,
): boolean {
	if (!canonicalForm) return false;
	const firstWord = canonicalForm.trim().split(/\s+/u)[0];
	return firstWord?.toLocaleLowerCase(language) === pronoun;
}

function patternHasSubject(pattern: ValencyPatternLike): boolean {
	return pattern.some(
		(complement) =>
			(complement.kind === "Case" && complement.governedCase === "Nom") ||
			complement.kind === "Subject",
	);
}

/**
 * Derives a verbal Reading's Expletive Slot from its accumulated Valency Patterns.
 * Returns null for non-verbs, languages without subject expletives, Locutions that
 * already begin with the expletive (`es eilig haben`), or empty valency frames.
 */
export function expletiveSlotFromValency(
	valency: readonly ValencyPatternLike[] | undefined,
	lemma: ExpletiveLemmaLike,
): ExpletiveSlot | null {
	if (lemma.kind !== undefined && lemma.kind !== "VERB") return null;
	if (!lemma.language) return null;
	const pronoun = expletivePronounOf(lemma.language);
	if (!pronoun) return null;
	if (startsWithPronoun(lemma.canonicalForm, pronoun, lemma.language)) {
		return null;
	}
	const nonEmpty = (valency ?? []).filter((pattern) => pattern.length > 0);
	if (nonEmpty.length === 0) return null;

	let withSubject = 0;
	let withoutSubject = 0;
	for (const pattern of nonEmpty) {
		if (patternHasSubject(pattern)) withSubject += 1;
		else withoutSubject += 1;
	}
	if (withoutSubject === 0) return null;
	return {
		status: withSubject === 0 ? "Required" : "Optional",
		pronoun,
	};
}

/**
 * Derives a complementless impersonal verb's Expletive Slot from its committed
 * finite Surfaces (`verbForm === "Fin"`, `>= 1` finite Surface, `>= 0.8` carry
 * `expletive === "Subject"` -> `Required`).
 */
export function expletiveSlotFromFiniteSurfaces(
	surfaces: readonly SurfaceExpletiveSample[],
	lemma: ExpletiveLemmaLike,
): ExpletiveSlot | null {
	if (lemma.kind !== undefined && lemma.kind !== "VERB") return null;
	if (!lemma.language) return null;
	const pronoun = expletivePronounOf(lemma.language);
	if (!pronoun) return null;
	if (startsWithPronoun(lemma.canonicalForm, pronoun, lemma.language)) {
		return null;
	}
	let finiteCount = 0;
	let expletiveCount = 0;
	for (const surface of surfaces) {
		const bag = surface.inflectionalFeatures;
		if (typeof bag !== "object" || bag === null) continue;
		const record = bag as Readonly<Record<string, unknown>>;
		if (record.verbForm !== "Fin") continue;
		finiteCount += 1;
		if (record.expletive === "Subject") expletiveCount += 1;
	}
	if (finiteCount < 1) return null;
	return expletiveCount / finiteCount >= IMPERSONAL_FINITE_SURFACE_THRESHOLD
		? { status: "Required", pronoun }
		: null;
}

/**
 * Combined derivation: uses non-empty valency patterns when present, and falls
 * back to committed finite Surfaces for complementless impersonal verbs.
 */
export function expletiveSlotOf(
	valency: readonly ValencyPatternLike[] | undefined,
	lemma: ExpletiveLemmaLike,
	finiteSurfaces?: readonly SurfaceExpletiveSample[],
): ExpletiveSlot | null {
	const nonEmpty = (valency ?? []).filter((pattern) => pattern.length > 0);
	if (nonEmpty.length > 0) {
		return expletiveSlotFromValency(nonEmpty, lemma);
	}
	return finiteSurfaces
		? expletiveSlotFromFiniteSurfaces(finiteSurfaces, lemma)
		: null;
}
