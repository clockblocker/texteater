import { foldCase, normalizeForm } from "dumling";
import type * as Dumling from "dumling/types";
import type { DimensionId } from "./generated/types.js";
import { germanParadigm } from "./paradigm-policy-de.js";
import { dutchParadigm } from "./paradigm-policy-nl.js";
import type {
	DimensionRule,
	LanguageParadigm,
	ParadigmPolicy,
} from "./paradigm-policy-types.js";
import { lookupRoute } from "./route-policy.js";

const languageParadigms: {
	readonly [L in Dumling.Language]?: LanguageParadigm<L>;
} = {
	de: germanParadigm,
	nl: dutchParadigm,
};

const paradigmPolicies: {
	readonly [L in Dumling.Language]?: ParadigmPolicy<L>;
} = {
	de: germanParadigm.policy,
	nl: dutchParadigm.policy,
};

/**
 * The Variation Dimensions a route's Paradigm Policy names, in policy order
 * (ADR 0048): German and Dutch NOUNs have `plural`, German VERBs have
 * `preterite`, `present1`, `present2`, `present3`, `pastParticiple` and
 * `subjunctivePast` (ADR 0038), and Dutch VERBs have `preterite`,
 * `preteritePlur` and `pastParticiple` (nl/ADR-0004). Every other route has
 * none, so its Lemmas have no Paradigm and derive their forms from rules.
 */
export function paradigmDimensions(
	route: Dumling.LemmaRoute,
): readonly DimensionId[] {
	return lookupRoute(paradigmPolicies, route) ?? [];
}

/** The rule of a dimension the Lemma's route names, or undefined. */
function ruleOf(
	lemma: Dumling.Lemma,
	dimension: DimensionId,
): DimensionRule | undefined {
	if (!paradigmDimensions(lemma).includes(dimension)) return undefined;
	return languageParadigms[lemma.language]?.rules[dimension];
}

/** Whether a value is one of its dimension's markers, such as `NoPlural`. */
export function isMarker(
	lemma: Dumling.Lemma,
	dimension: DimensionId,
	value: string,
): boolean {
	return ruleOf(lemma, dimension)?.markers.includes(value) ?? false;
}

/**
 * Why a value is no Paradigm Variant of this Lemma's dimension, or undefined:
 * the route names no such dimension, or the form is not one a dictionary
 * cites.
 */
export function variantValueIssue(
	lemma: Dumling.Lemma,
	dimension: DimensionId,
	value: string,
): string | undefined {
	const rule = ruleOf(lemma, dimension);
	if (rule === undefined)
		return `A ${lemma.language} ${lemma.family} ${lemma.kind} Lemma has no ${dimension} dimension`;
	if (value === "" || value !== normalizeForm(value))
		return "A Paradigm Variant's value is normalized and not empty";
	return rule.markers.includes(value)
		? undefined
		: rule.formIssue(value, lemma);
}

/**
 * A Paradigm Variant's id: the content key of its value, so two writers that
 * add `Banken` add one variant (ADR 0048). A form is keyed normalized and
 * case-folded by its language's rules (`Banken` and `banken` are one
 * variant); a marker is its own key.
 */
export function variantIdOf(
	lemma: Dumling.Lemma,
	dimension: DimensionId,
	value: string,
): string {
	const normalized = normalizeForm(value);
	return isMarker(lemma, dimension, normalized)
		? normalized
		: foldCase(normalized, lemma.language);
}
