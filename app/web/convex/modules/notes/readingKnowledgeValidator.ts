import { v } from "convex/values";
import {
	attitudeValues,
	formulaRoleValues,
	keigoLevelValues,
	lexicalStratumValues,
	locutionTypeValues,
	registerValues,
	sayingTypeValues,
	translationPieceKindValues,
	varietyValues,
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

const mixedRelationTargetValidator = v.union(
	readingValueLemmaValidator,
	readingValueReadingValidator,
);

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

export const registerValidator = literalUnion(registerValues);
export const attitudeValidator = literalUnion(attitudeValues);
export const varietyValidator = literalUnion(varietyValues);
export const lexicalStratumValidator = literalUnion(lexicalStratumValues);
export const keigoLevelValidator = literalUnion(keigoLevelValues);

function relationFieldsValidator<
	T extends
		| typeof readingValueLemmaValidator
		| typeof readingValueReadingValidator
		| typeof mixedRelationTargetValidator,
>(targetValidator: T) {
	return {
		synonym: v.optional(v.array(targetValidator)),
		nearSynonym: v.optional(v.array(targetValidator)),
		antonym: v.optional(v.array(targetValidator)),
		nearAntonym: v.optional(v.array(targetValidator)),
		converse: v.optional(v.array(targetValidator)),
		causativeOf: v.optional(v.array(targetValidator)),
		baseVerbOf: v.optional(v.array(targetValidator)),
		passiveOf: v.optional(v.array(targetValidator)),
		activeOf: v.optional(v.array(targetValidator)),
		hypernym: v.optional(v.array(targetValidator)),
		hyponym: v.optional(v.array(targetValidator)),
		meronym: v.optional(v.array(targetValidator)),
		holonym: v.optional(v.array(targetValidator)),
		endonym: v.optional(v.array(targetValidator)),
		exonym: v.optional(v.array(targetValidator)),
	};
}

/**
 * A Reading's Knowledge as the Reading Note returns it; Dumrel's parse has
 * already checked every aspect.
 */
export const readingKnowledgeValidator = v.object({
	transcription: v.optional(v.string()),
	displayForm: v.optional(v.string()),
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
			headPieceIndex: v.optional(v.union(v.number(), v.null())),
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
	// Pragmatic & sociolinguistic metadata (ADR 0059).
	register: v.optional(registerValidator),
	attitude: v.optional(attitudeValidator),
	variety: v.optional(v.array(varietyValidator)),
	stratum: v.optional(lexicalStratumValidator),
	keigo: v.optional(keigoLevelValidator),
	semanticRelations: v.optional(
		v.union(
			v.object({
				targetKind: v.optional(v.literal("lemma")),
				...relationFieldsValidator(readingValueLemmaValidator),
			}),
			v.object({
				targetKind: v.literal("reading"),
				...relationFieldsValidator(readingValueReadingValidator),
				endonym: v.optional(v.array(readingValueLemmaValidator)),
			}),
			v.object({
				targetKind: v.literal("mixed"),
				...relationFieldsValidator(mixedRelationTargetValidator),
			}),
		),
	),
});
