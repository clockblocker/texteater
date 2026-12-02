import type * as Dumling from "dumling/types";
import type { DimensionId } from "./generated/types.js";
import type { RoutePolicy } from "./route-policy.js";

/**
 * How one Variation Dimension's values are spelled: the markers it may hold
 * instead of a form, and why a form is not one a dictionary cites, if it
 * isn't.
 */
export type DimensionRule = {
	readonly markers: readonly string[];
	readonly formIssue: (
		form: string,
		lemma: Dumling.Lemma,
	) => string | undefined;
};

/**
 * One language's Paradigm Policy: the Variation Dimensions each source route's
 * Lemmas have, keyed by Family and Kind, so a key that names no route fails
 * to type-check.
 */
export type ParadigmPolicy<
	L extends Dumling.Language,
	D extends DimensionId = DimensionId,
> = RoutePolicy<L, readonly D[]>;

/**
 * A language's paired Paradigm Policy and dimension rules. Pairing them via
 * {@link defineLanguageParadigm} enforces at compile time that every dimension
 * declared by any route in `policy` has a corresponding rule in `rules`.
 */
export type LanguageParadigm<
	L extends Dumling.Language,
	D extends DimensionId = DimensionId,
> = {
	readonly policy: ParadigmPolicy<L, D>;
	readonly rules: Readonly<Partial<Record<DimensionId, DimensionRule>>>;
};

export function defineLanguageParadigm<
	L extends Dumling.Language,
	const D extends DimensionId,
>(definition: {
	readonly policy: ParadigmPolicy<L, D>;
	readonly rules: Readonly<Record<D, DimensionRule>>;
}): LanguageParadigm<L, D> {
	return definition;
}
