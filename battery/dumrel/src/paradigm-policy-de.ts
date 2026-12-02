import { foldCase } from "dumling";
import type * as Dumling from "dumling/types";
import { defineLanguageParadigm } from "./paradigm-policy-types.js";
import { pluralMarkerValues } from "./vocabulary.js";

/** The separable particle a VERB Lemma names in Core, or undefined. */
function separablePrefixOf(lemma: Dumling.Lemma): string | undefined {
	const core: Readonly<Record<string, unknown>> = lemma.coreFeatures;
	return typeof core.hasSepPrefix === "string"
		? foldCase(core.hasSepPrefix, lemma.language)
		: undefined;
}

/**
 * Why a German finite form is not one a dictionary cites, or undefined: one
 * word, or a separable verb's finite word and its particle split off (`stand
 * auf`), its finite word ending as `ending` requires.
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
				? `A ${name} form is one word, without a reflexive pronoun`
				: `A separable verb's ${name} form is its finite word and its particle split off, without a reflexive pronoun: «… ${particle}»`;
		if (ending && !ending.test.test(words[0] ?? "")) return ending.message;
		return undefined;
	};
}

/**
 * Why a German Partizip II is not one a dictionary cites, or undefined: one
 * word ending in -t or -n, a separable verb's opening with its particle
 * (`abgefahren`).
 */
function participleIssue(
	form: string,
	lemma: Dumling.Lemma,
): string | undefined {
	const particle = separablePrefixOf(lemma);
	const folded = foldCase(form, lemma.language);
	if (
		/^\S+[tn]$/u.test(folded) &&
		(particle === undefined ||
			(folded.startsWith(particle) && folded.length > particle.length))
	)
		return undefined;
	return particle === undefined
		? "A Partizip II is one word ending in -t or -n, without a reflexive pronoun"
		: `A separable verb's Partizip II is one word that opens with its particle «${particle}…» and ends in -t or -n`;
}

/** A plural form is any form a writer cites (`Mütter`, `Pizzas`); Dumrel can be sure of nothing more. */
const pluralFormIssue = (): undefined => undefined;

const nominal = ["plural"] as const;
const verbal = [
	"preterite",
	"present1",
	"present2",
	"present3",
	"pastParticiple",
	"subjunctivePast",
] as const;

type GermanDimensionId = (typeof nominal)[number] | (typeof verbal)[number];

/**
 * The German Paradigm Policy and dimension rules (ADR 0038). Dumrel checks
 * each variant only for what it can be sure of: a second person Präsens ends
 * in -t, a Partizip II in -t or -n and a Konjunktiv II in -e. It checks no
 * dimension against another, since free alternatives mix across dimensions
 * (`melkte` with `gemolken`).
 */
export const germanParadigm = defineLanguageParadigm<"de", GermanDimensionId>({
	policy: {
		Lexeme: { NOUN: nominal, VERB: verbal },
	},
	rules: {
		plural: { markers: pluralMarkerValues, formIssue: pluralFormIssue },
		preterite: { markers: [], formIssue: finiteFormIssue("Präteritum") },
		present1: { markers: [], formIssue: finiteFormIssue("Präsens") },
		present2: {
			markers: [],
			formIssue: finiteFormIssue("Präsens", {
				test: /t$/u,
				message:
					"A second person singular Präsens form's finite word ends in -t",
			}),
		},
		present3: { markers: [], formIssue: finiteFormIssue("Präsens") },
		pastParticiple: { markers: [], formIssue: participleIssue },
		subjunctivePast: {
			markers: [],
			formIssue: finiteFormIssue("Konjunktiv II", {
				test: /e$/u,
				message: "A Konjunktiv II form's finite word ends in -e",
			}),
		},
	},
});
