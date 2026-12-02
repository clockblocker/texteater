import { z } from "zod";
import { UNIVERSAL_FEATURE_SCHEMA } from "../../universal/features/catalog.js";

// Nominal/agreement gender (de/het) vs 3sg personal pronoun gender (hij/zij/het).
const NlGenderSchema = UNIVERSAL_FEATURE_SCHEMA.gender.extract(["Com", "Neut"]);
const NlPronounGenderSchema = UNIVERSAL_FEATURE_SCHEMA.gender.extract([
	"Com",
	"Fem",
	"Masc",
	"Neut",
]);
const NlMoodSchema = UNIVERSAL_FEATURE_SCHEMA.mood.extract(["Ind", "Sub"]);
const NlImperativeMoodSchema = UNIVERSAL_FEATURE_SCHEMA.mood.extract(["Imp"]);
const NlNumberSchema = UNIVERSAL_FEATURE_SCHEMA.number.extract([
	"Plur",
	"Sing",
]);
const NlPersonSchema = UNIVERSAL_FEATURE_SCHEMA.person.extract(["1", "2", "3"]);
const NlTenseSchema = UNIVERSAL_FEATURE_SCHEMA.tense.extract(["Past", "Pres"]);
const NlVoiceSchema = UNIVERSAL_FEATURE_SCHEMA.voice.extract(["Pass", "Cau"]);
const NlFiniteFormSchema = UNIVERSAL_FEATURE_SCHEMA.verbForm.extract(["Fin"]);
const NlInfinitiveFormSchema = UNIVERSAL_FEATURE_SCHEMA.verbForm.extract([
	"Inf",
]);
const NlParticipleFormSchema = UNIVERSAL_FEATURE_SCHEMA.verbForm.extract([
	"Part",
]);
const NlPronounCaseSchema = UNIVERSAL_FEATURE_SCHEMA.case.extract([
	"Acc",
	"Dat",
	"Gen",
	"Nom",
]);
const NlPartitiveCaseSchema = UNIVERSAL_FEATURE_SCHEMA.case.extract(["Par"]);
const NlDefiniteSchema = UNIVERSAL_FEATURE_SCHEMA.definite.extract([
	"Def",
	"Ind",
]);
const NlDegreeSchema = UNIVERSAL_FEATURE_SCHEMA.degree.extract([
	"Cmp",
	"Pos",
	"Sup",
]);
const NlPoliteSchema = UNIVERSAL_FEATURE_SCHEMA.polite.extract(["Form"]);
const NlVariantSchema = UNIVERSAL_FEATURE_SCHEMA.variant.extract(["Short"]);
const NlPronTypeSchema = UNIVERSAL_FEATURE_SCHEMA.pronType.extract([
	"Art",
	"Dem",
	"Ind",
	"Int",
	"Neg",
	"Prs",
	"Rcp",
	"Rel",
	"Tot",
]);
const NlPartTypeSchema = UNIVERSAL_FEATURE_SCHEMA.partType.extract([
	"Inf",
	"Mod",
	"Res",
]);
const NlPolaritySchema = UNIVERSAL_FEATURE_SCHEMA.polarity.extract(["Neg"]);
const NlArticleSchema = UNIVERSAL_FEATURE_SCHEMA.article.extract(["Definite"]);

/**
 * The Dutch Feature Pool (system ADR 0032, nl/ADR-0008): Dutch picks from the
 * universal pool only the features its routes use, narrowed to Dutch's values.
 */
export const NL_FEATURE_SCHEMA = {
	comparable: UNIVERSAL_FEATURE_SCHEMA.comparable,
	hasSepPrefix: UNIVERSAL_FEATURE_SCHEMA.hasSepPrefix,
	poss: UNIVERSAL_FEATURE_SCHEMA.poss,
	sourceLang: UNIVERSAL_FEATURE_SCHEMA.sourceLang,
	gender: NlGenderSchema,
	pronounGender: NlPronounGenderSchema,
	finiteMood: NlMoodSchema,
	imperativeMood: NlImperativeMoodSchema,
	number: NlNumberSchema,
	person: NlPersonSchema,
	tense: NlTenseSchema,
	voice: NlVoiceSchema,
	finiteForm: NlFiniteFormSchema,
	infinitiveForm: NlInfinitiveFormSchema,
	participleForm: NlParticipleFormSchema,
	pronounCase: NlPronounCaseSchema,
	partitiveCase: NlPartitiveCaseSchema,
	definite: NlDefiniteSchema,
	degree: NlDegreeSchema,
	polite: NlPoliteSchema,
	variant: NlVariantSchema,
	pronType: NlPronTypeSchema,
	partType: NlPartTypeSchema,
	polarity: NlPolaritySchema,
	article: NlArticleSchema,
} as const;

// Whole-Surface form and finite coordinates are independent of construction (nl/ADR-0001).
const composition = {
	expletive: z.literal("Subject").nullable(),
	perfect: UNIVERSAL_FEATURE_SCHEMA.perfect.nullable(),
	future: UNIVERSAL_FEATURE_SCHEMA.future.nullable(),
};
const finite = {
	mood: NL_FEATURE_SCHEMA.finiteMood.nullable(),
	number: NL_FEATURE_SCHEMA.number.nullable(),
	person: NL_FEATURE_SCHEMA.person.nullable(),
	tense: NL_FEATURE_SCHEMA.tense.nullable(),
	verbForm: NL_FEATURE_SCHEMA.finiteForm,
};
const nonfinite = {
	mood: z.null(),
	number: z.null(),
	person: z.null(),
	tense: z.null(),
};
const forms = [
	finite,
	{ ...finite, mood: NL_FEATURE_SCHEMA.imperativeMood, tense: z.null() },
	{ ...nonfinite, verbForm: NL_FEATURE_SCHEMA.infinitiveForm },
	// Only a verbal participle lives here; an adjectival one routes to ADJ (nl/ADR-0003).
	{
		...nonfinite,
		verbForm: NL_FEATURE_SCHEMA.participleForm,
		participleForm: UNIVERSAL_FEATURE_SCHEMA.participleForm.nullable(),
	},
] as const;

export const NlVerbalInflectionalFeatureBagSchema = z.union(
	forms.flatMap((form) => [
		z.strictObject({
			...form,
			...composition,
			voice: z.null(),
			passive: z.null(),
		}),
		z.strictObject({
			...form,
			...composition,
			voice: NL_FEATURE_SCHEMA.voice.extract(["Pass"]),
			passive: UNIVERSAL_FEATURE_SCHEMA.passive,
		}),
		// Causative laten (nl/ADR-0002): a voice with no passive subtype.
		z.strictObject({
			...form,
			...composition,
			voice: NL_FEATURE_SCHEMA.voice.extract(["Cau"]),
			passive: z.null(),
		}),
	]),
);
