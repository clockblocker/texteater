import type * as Dumling from "dumling/types";
import {
	adverb,
	adjective as comparabilityAdjective,
} from "./comparability.js";
import { type GrundformRule, inflectionalFeatures } from "./features.js";
import { lemmaRule } from "./lemma-rule.js";

const infinitive: GrundformRule = {
	features: {
		verbForm: ["Inf"],
		mood: [null],
		person: [null],
		tense: [null],
		number: [null],
		voice: [null],
		expletive: [null],
		perfect: [null],
		future: [null],
		passive: [null],
	},
};

const adjective = comparabilityAdjective([
	"case",
	"definite",
	"gender",
	"number",
]);

function noun(surface: Dumling.Surface): GrundformRule {
	if (inflectionalFeatures(surface)?.number === "Plur")
		return {
			...lemmaRule(
				"Plural evidence does not establish whether this Lemma has a plural-only canonical form",
			),
			features: {},
		};
	return { features: { number: ["Sing"] } };
}

/**
 * Dutch PRON/DET pillars identify their cell in Core, so spelling decides on
 * those Core coordinates; any coordinate absent from Core is checked on the
 * Surface. Stems cite their bare/nominative singular (or plural for plural-only
 * stems such as `beide`), so plural Surface evidence requires a Lemma rule.
 */
function dutchClosedClass(surface: Dumling.Surface): GrundformRule {
	const core: Readonly<Record<string, unknown>> = surface.lemma.coreFeatures;
	const bag = inflectionalFeatures(surface);
	if (bag === null) return { features: {} };
	const features: Record<string, readonly (string | null)[]> = {};
	const hasCore = (coordinate: string) => (core[coordinate] ?? null) !== null;

	if (surface.lemma.kind === "DET") {
		features.degree = ["Pos", null];
		if (!hasCore("gender")) features.gender = ["Com", "Neut", null];
	} else {
		if (!hasCore("case")) features.case = ["Nom", null];
		if (!hasCore("gender"))
			features.gender = ["Com", "Fem", "Masc", "Neut", null];
	}
	if (!hasCore("number")) {
		if (bag.number === "Plur")
			return {
				...lemmaRule(
					"Plural evidence does not establish whether this closed-class stem has a plural-only canonical form",
				),
				features,
			};
		features.number = ["Sing", null];
	}
	return { features };
}

export const dutchRules = {
	"nl/Lexeme/ADJ": adjective,
	"nl/Lexeme/ADV": adverb,
	"nl/Lexeme/AUX": infinitive,
	"nl/Lexeme/DET": dutchClosedClass,
	"nl/Lexeme/NOUN": noun,
	"nl/Lexeme/PRON": dutchClosedClass,
	"nl/Lexeme/PROPN": noun,
	"nl/Lexeme/VERB": infinitive,
	"nl/Locution/ADJ": adjective,
	"nl/Locution/ADV": adverb,
	"nl/Locution/DET": dutchClosedClass,
	"nl/Locution/NOUN": noun,
	"nl/Locution/PRON": dutchClosedClass,
	"nl/Locution/VERB": infinitive,
} as const;
