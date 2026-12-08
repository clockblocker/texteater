import { foldCase } from "dumling";
import type * as Dumling from "dumling/types";
import { defineLanguageParadigm } from "../../paradigm-policy-types.js";
import { pluralMarkerValues } from "../../vocabulary.js";
import { germanDimensionIdValues } from "./vocabulary.js";

function separablePrefixOf(lemma: Dumling.Lemma): string | undefined {
	const core: Readonly<Record<string, unknown>> = lemma.coreFeatures;
	return typeof core.hasSepPrefix === "string"
		? foldCase(core.hasSepPrefix, lemma.language)
		: undefined;
}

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

type GermanDimensionId = (typeof germanDimensionIdValues)[number];

/** The German Paradigm Policy and dimension rules (ADR 0038). */
export const germanParadigm = defineLanguageParadigm<"de", GermanDimensionId>({
	dimensions: germanDimensionIdValues,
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
