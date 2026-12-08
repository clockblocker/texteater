import { foldCase, normalizeForm } from "dumling";
import type * as Dumling from "dumling/types";
import type { DimensionId } from "./generated/types.js";
import { dumrelLanguagePacks } from "./languages/registry.js";
import type { DimensionRule } from "./paradigm-policy-types.js";
import { lookupLanguageRoute } from "./route-policy.js";

/**
 * The Variation Dimensions a route's Paradigm Policy names, in policy order
 * (ADR 0048). Each language declares its Paradigm Policy and rules in
 * `languages/<L>/pack.ts`. Every route with none derives its forms from rules.
 */
export function paradigmDimensions(
	route: Dumling.LemmaRoute,
): readonly DimensionId[] {
	const pack = dumrelLanguagePacks[route.language];
	return "paradigm" in pack && pack.paradigm
		? (lookupLanguageRoute<readonly DimensionId[]>(
				pack.paradigm.policy,
				route,
			) ?? [])
		: [];
}

/** The rule of a dimension the Lemma's route names, or undefined. */
function ruleOf(
	lemma: Dumling.Lemma,
	dimension: DimensionId,
): DimensionRule | undefined {
	if (!paradigmDimensions(lemma).includes(dimension)) return undefined;
	const pack = dumrelLanguagePacks[lemma.language];
	if (!("paradigm" in pack) || !pack.paradigm) return undefined;
	const rules: Readonly<Record<string, DimensionRule | undefined>> =
		pack.paradigm.rules;
	return rules[dimension];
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
