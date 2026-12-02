import { foldCase } from "dumling";
import type * as Dumling from "dumling/types";
import { defineLanguageParadigm } from "./paradigm-policy-types.js";
import { pluralMarkerValues } from "./vocabulary.js";

/** The separable particle a Dutch VERB Lemma names in Core, or undefined. */
function separablePrefixOf(lemma: Dumling.Lemma): string | undefined {
	const core: Readonly<Record<string, unknown>> = lemma.coreFeatures;
	return typeof core.hasSepPrefix === "string"
		? foldCase(core.hasSepPrefix, lemma.language)
		: undefined;
}

/**
 * Why a Dutch finite past form is not one a dictionary cites, or undefined:
 * one word, or a separable verb's finite word and particle split off (`belde
 * op`, `nam mee`).
 */
function finiteFormIssue(
	name: string,
	ending?: { readonly test: RegExp; readonly message: string },
) {
	return (form: string, lemma: Dumling.Lemma): string | undefined => {
		const particle = separablePrefixOf(lemma);
		const words = foldCase(form, lemma.language).split(" ");
		const fits =
			words.every((word) => /^\S+$/u.test(word)) &&
			(particle === undefined
				? words.length === 1
				: words.length === 2 && words[1] === particle);
		if (!fits)
			return particle === undefined
				? `A Dutch ${name} form is one word, without a reflexive pronoun`
				: `A separable verb's ${name} form is its finite word and particle split off, without a reflexive pronoun: «… ${particle}»`;
		if (ending && !ending.test.test(words[0] ?? "")) return ending.message;
		return undefined;
	};
}

/**
 * Why a Dutch past participle (`voltooid deelwoord`) is not one a dictionary
 * cites, or undefined: one word ending in -d, -t, or -n (`geleefd`, `gewerkt`,
 * `gelopen`, `opgebeld`, `opgestaan`), opening with its particle when
 * separable (nl/ADR-0004).
 */
function participleIssue(
	form: string,
	lemma: Dumling.Lemma,
): string | undefined {
	const particle = separablePrefixOf(lemma);
	const folded = foldCase(form, lemma.language);
	if (
		/^\S+[dtn]$/u.test(folded) &&
		(particle === undefined ||
			(folded.startsWith(particle) && folded.length > particle.length))
	)
		return undefined;
	return particle === undefined
		? "A Dutch past participle is one word ending in -d, -t or -n, without a reflexive pronoun"
		: `A separable verb's past participle is one word opening with its particle «${particle}…» and ending in -d, -t or -n`;
}

const pluralFormIssue = (): undefined => undefined;

const nominal = ["plural"] as const;
const verbal = ["preterite", "preteritePlur", "pastParticiple"] as const;

type DutchDimensionId = (typeof nominal)[number] | (typeof verbal)[number];

/**
 * The Dutch Paradigm Policy and dimension rules (nl/ADR-0004, ADR 0048).
 * Nouns store concrete plural forms (or NoPlural / PluralOnly); verbs store
 * singular preterite, optional plural preterite when the vowel length shifts
 * (`nam`/`namen`, `was`/`waren`), and past participle ending in `-d`, `-t`,
 * or `-n`.
 */
export const dutchParadigm = defineLanguageParadigm<"nl", DutchDimensionId>({
	policy: {
		Lexeme: { NOUN: nominal, VERB: verbal },
	},
	rules: {
		plural: { markers: pluralMarkerValues, formIssue: pluralFormIssue },
		preterite: { markers: [], formIssue: finiteFormIssue("preterite") },
		preteritePlur: {
			markers: [],
			formIssue: finiteFormIssue("plural preterite", {
				test: /n$/u,
				message:
					"A Dutch plural preterite form's finite word ends in -n",
			}),
		},
		pastParticiple: { markers: [], formIssue: participleIssue },
	},
});
