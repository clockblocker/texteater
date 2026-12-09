import { v } from "convex/values";
import {
	formulaRoleValues,
	locutionTypeValues,
	sayingTypeValues,
	translationPieceKindValues,
} from "dumrel";
import { literalUnion } from "../../model/validators";
import { participleMeaningValidator } from "./relations";

const readingValueLemmaValidator = v.object({
	unitKind: v.literal("Lemma"),
	language: v.string(),
	family: v.string(),
	kind: v.string(),
	canonicalForm: v.string(),
	coreFeatures: v.any(),
});

/** A Unit Shadow a pending link names (ADR 0050). */
const linkTargetShadowValidator = v.object({
	language: v.string(),
	canonicalForm: v.string(),
	family: v.string(),
	kind: v.string(),
});
/** Where a Breakdown piece or a Source links: a Lemma, or a pending Shadow. */
const linkTargetValidator = v.union(
	readingValueLemmaValidator,
	linkTargetShadowValidator,
);
const breakdownPiecesValidator = v.array(
	v.union(
		v.object({
			letters: v.string(),
			target: v.optional(linkTargetValidator),
		}),
		v.object({
			letters: v.string(),
			parts: v.array(linkTargetValidator),
		}),
	),
);

/** A Translation: its Translation Pieces in reading order (ADR 0055). */
const translationsValidator = v.array(
	v.array(
		v.object({
			kind: literalUnion(translationPieceKindValues),
			text: v.string(),
		}),
	),
);

const readingValueReadingValidator = v.object({
	unitKind: v.literal("Reading"),
	lemma: readingValueLemmaValidator,
	/** A Foreign Reading has none (ADR 0045). */
	emojiDescription: v.optional(v.string()),
});

export const governedCaseValidator = v.union(
	v.literal("Acc"),
	v.literal("Dat"),
	v.literal("Gen"),
);

/**
 * One concrete Valency Pattern realized by an occurrence of a Reading
 * (ADR 0034): a structural discriminated union over complement kinds. Exact
 * per-language payload vocabularies (`governedCase`, `standIn`, `marker`,
 * `form`) are enforced at write time by Dumrel's compiled validator, keeping
 * this Convex wire validator language-agnostic.
 */
export const valencyPatternValidator = v.array(
	v.union(
		v.object({
			kind: v.literal("Case"),
			governedCase: v.string(),
		}),
		v.object({
			kind: v.literal("Preposition"),
			preposition: readingValueLemmaValidator,
			governedCase: v.optional(v.string()),
		}),
		v.object({
			kind: v.literal("Adverbial"),
			standIn: v.string(),
		}),
		v.object({
			kind: v.literal("Predicative"),
			marker: v.string(),
		}),
		v.object({
			kind: v.literal("Clause"),
			form: v.string(),
			preposition: v.optional(readingValueLemmaValidator),
		}),
		v.object({
			kind: v.literal("Reflexive"),
			governedCase: v.optional(v.string()),
			preposition: v.optional(readingValueLemmaValidator),
		}),
		v.object({
			kind: v.union(
				v.literal("Subject"),
				v.literal("DirectObject"),
				v.literal("IndirectObject"),
			),
		}),
	),
);

/**
 * A Reading's Knowledge as the Reading Note returns it; Dumrel's parse has
 * already checked every aspect.
 */
export const readingKnowledgeValidator = v.object({
	transcription: v.optional(v.string()),
	displayForm: v.optional(v.string()),
	hebrewParadigm: v.optional(
		v.object({
			forms: v.array(
				v.object({
					form: v.string(),
					features: v.object({
						gender: v.optional(literalUnion(["Masc", "Fem"])),
						number: v.optional(
							literalUnion(["Sing", "Plur", "Dual"]),
						),
						person: v.optional(literalUnion(["1", "2", "3"])),
						tense: v.optional(literalUnion(["Past", "Fut"])),
						verbForm: v.optional(literalUnion(["Inf", "Part"])),
						mood: v.optional(v.literal("Imp")),
						definite: v.optional(
							literalUnion(["Ind", "Def", "Cons"]),
						),
						voice: v.optional(literalUnion(["Act", "Mid", "Pass"])),
						polarity: v.optional(literalUnion(["Pos", "Neg"])),
					}),
				}),
			),
		}),
	),
	definition: v.optional(v.string()),
	translations: v.optional(
		v.object({
			en: v.optional(translationsValidator),
			ru: v.optional(translationsValidator),
		}),
	),
	breakdown: v.optional(
		v.object({
			constituents: v.optional(breakdownPiecesValidator),
			morphemes: v.optional(breakdownPiecesValidator),
		}),
	),
	valency: v.optional(v.array(valencyPatternValidator)),
	source: v.optional(
		v.object({
			target: linkTargetValidator,
			meaning: v.optional(participleMeaningValidator),
		}),
	),
	// The per-Reading aspects of ADR 0039, which Knowledge production writes
	// (#887); Dumrel's parse has already checked them.
	locutionType: v.optional(literalUnion(locutionTypeValues)),
	sayingType: v.optional(
		v.object({
			type: literalUnion(sayingTypeValues),
			attribution: v.optional(v.string()),
		}),
	),
	formulaRole: v.optional(literalUnion(formulaRoleValues)),
	semanticRelations: v.optional(
		v.union(
			v.object({
				targetKind: v.optional(v.literal("lemma")),
				synonym: v.optional(v.array(readingValueLemmaValidator)),
				nearSynonym: v.optional(v.array(readingValueLemmaValidator)),
				antonym: v.optional(v.array(readingValueLemmaValidator)),
				nearAntonym: v.optional(v.array(readingValueLemmaValidator)),
				hypernym: v.optional(v.array(readingValueLemmaValidator)),
				hyponym: v.optional(v.array(readingValueLemmaValidator)),
				meronym: v.optional(v.array(readingValueLemmaValidator)),
				holonym: v.optional(v.array(readingValueLemmaValidator)),
				endonym: v.optional(v.array(readingValueLemmaValidator)),
				exonym: v.optional(v.array(readingValueLemmaValidator)),
			}),
			v.object({
				targetKind: v.literal("reading"),
				synonym: v.optional(v.array(readingValueReadingValidator)),
				nearSynonym: v.optional(v.array(readingValueReadingValidator)),
				antonym: v.optional(v.array(readingValueReadingValidator)),
				nearAntonym: v.optional(v.array(readingValueReadingValidator)),
				hypernym: v.optional(v.array(readingValueReadingValidator)),
				hyponym: v.optional(v.array(readingValueReadingValidator)),
				meronym: v.optional(v.array(readingValueReadingValidator)),
				holonym: v.optional(v.array(readingValueReadingValidator)),
				endonym: v.optional(v.array(readingValueReadingValidator)),
				exonym: v.optional(v.array(readingValueReadingValidator)),
			}),
		),
	),
});
