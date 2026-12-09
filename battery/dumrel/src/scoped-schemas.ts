import { normalizeForm } from "dumling";
import type * as Dumling from "dumling/types";
import { type ZodType, z } from "zod";
import type { UnitShadowSchema } from "./generated/dumling-schemas.js";
import type {
	Breakdown,
	BreakdownPiece,
	KnowledgeChange,
	LinkTarget,
	ParadigmChange,
	PendingSemanticRelation,
	ReadingKnowledge,
	SemanticRelations,
	Source,
	ValencyComplement,
	ValencyPattern,
} from "./generated/types.js";
import { hebrewParadigmSchema } from "./hebrew-paradigm-schema.js";
import {
	germanConjugationClassValues,
	germanPluralPatternValues,
} from "./languages/de/vocabulary.js";
import { dimensionIdValues } from "./languages/registry.js";
import { governedCaseSchema } from "./valency-schemas.js";
import {
	directSemanticRelationValues,
	formulaRoleValues,
	locutionTypeValues,
	paradigmProvenanceValues,
	participleMeaningValues,
	sayingTypeValues,
	translationLanguageValues,
	translationPieceKindValues,
} from "./vocabulary.js";

const normalizedTextSchema = z.string().overwrite(normalizeForm).min(1);

export const directSemanticRelationSchema = z.enum(
	directSemanticRelationValues,
);
export const translationLanguageSchema = z.enum(translationLanguageValues);
export const translationPieceKindSchema = z.enum(translationPieceKindValues);
/** One piece of a Translation, of a kind the vocabulary names (ADR 0055). */
export const translationPieceSchema = z.strictObject({
	kind: translationPieceKindSchema,
	text: normalizedTextSchema,
});
/**
 * One equivalent of a Reading's meaning, its pieces in reading order:
 * `have to do` `with` `something`. Its text is the pieces joined by a space.
 */
export const translationSchema = z.array(translationPieceSchema).min(1);
const translationListSchema = z.array(translationSchema).min(1);

export const participleMeaningSchema = z.enum(participleMeaningValues);

/**
 * A Plural Pattern, derived from each plural form in a NOUN Lemma's Paradigm,
 * never stored itself (ADR 0038).
 */
export const pluralPatternSchema = z.enum(germanPluralPatternValues);
/**
 * A Conjugation Class, derived from each Präteritum form in a VERB Lemma's
 * Paradigm, never stored itself (ADR 0038).
 */
export const conjugationClassSchema = z.enum(germanConjugationClassValues);

/**
 * A Variation Dimension (ADR 0048): one part of a route's paradigm that may
 * take alternatives. Its route's Paradigm Policy says whether a Lemma has it.
 */
export const dimensionIdSchema = z.enum(dimensionIdValues);
export const paradigmProvenanceSchema = z.enum(paradigmProvenanceValues);
/**
 * One Paradigm Variant: one form or marker of one dimension (`Bänke`,
 * `NoPlural`, `stand auf`), its content id, and where it came from.
 */
export const paradigmVariantSchema = z.strictObject({
	id: z.string().min(1),
	value: normalizedTextSchema,
	provenance: paradigmProvenanceSchema,
});
/**
 * One dimension of a Lemma Paradigm: its variants, sorted by id, and the
 * Licence of each Reading that states one, keyed by the Reading's identity
 * key. A Reading with no Licence is Unstated and takes every variant.
 */
export const paradigmDimensionSchema = z.strictObject({
	variants: z.array(paradigmVariantSchema).min(1),
	licences: z.record(z.string().min(1), z.array(z.string().min(1)).min(1)),
});
/**
 * A Lemma's Paradigm (ADR 0048): per Variation Dimension, the alternatives its
 * forms take and its Readings' Licences. It is grammatical, not Knowledge,
 * and no part of the Lemma's identity. A Lemma with no variants has no
 * dimensions.
 */
export const lemmaParadigmSchema = z.strictObject({
	dimensions: z.partialRecord(dimensionIdSchema, paradigmDimensionSchema),
});

/** A Locution Reading's Idiom or Collocation type; never a Lemma split (ADR 0039). */
export const locutionTypeSchema = z.enum(locutionTypeValues);
/**
 * A Saying Reading's type, with its attribution where that is known: the
 * author, and the work where known (`Sein oder Nichtsein`: WingedWord,
 * "Shakespeare, Hamlet"; `Wissen ist Macht`: "Francis Bacon, Meditationes
 * Sacrae"). Never a Lemma split (ADR 0039).
 */
export const sayingTypeSchema = z.strictObject({
	type: z.enum(sayingTypeValues),
	attribution: normalizedTextSchema.optional(),
});
/** What an INTJ Reading does as a routine formula (ADR 0039). */
export const formulaRoleSchema = z.enum(formulaRoleValues);

function translationLanguagesObjectSchema<Value extends z.ZodType>(
	value: Value,
) {
	// Object.fromEntries widens keys to string; every key comes from
	// translationLanguageValues, matching the Record shape.
	return z.strictObject(
		Object.fromEntries(
			translationLanguageValues.map((language) => [language, value]),
		) as Record<(typeof translationLanguageValues)[number], Value>,
	);
}

const setKinds = z.enum(["Contribute", "Correct"]);
export const breakdownPartSchema = z.enum(["constituents", "morphemes"]);
const atomicAspectSchema = z.enum([
	"transcription",
	"displayForm",
	"definition",
]);

export const semanticRelationSchema = z.enum([
	"synonym",
	"nearSynonym",
	"antonym",
	"nearAntonym",
	"hypernym",
	"hyponym",
	"meronym",
	"holonym",
	"endonym",
	"exonym",
]);

/**
 * The Knowledge aspects a source route can enable or request, keyed once
 * and parameterized by the schema each aspect holds.
 */
function knowledgeAspectsSchema<Leaf extends z.ZodType>(leaf: Leaf) {
	return z.strictObject({
		transcription: leaf,
		displayForm: leaf,
		definition: leaf,
		valency: leaf,
		source: leaf,
		locutionType: leaf,
		sayingType: leaf,
		formulaRole: leaf,
		hebrewParadigm: leaf,
		translations: translationLanguagesObjectSchema(leaf).optional(),
		semanticRelations: z
			.strictObject({
				synonym: leaf,
				nearSynonym: leaf,
				antonym: leaf,
				nearAntonym: leaf,
				hypernym: leaf,
				hyponym: leaf,
				meronym: leaf,
				holonym: leaf,
				endonym: leaf,
				exonym: leaf,
			})
			.optional(),
	});
}
export const knowledgeSettingsSchema = knowledgeAspectsSchema(
	z.boolean().optional(),
);
export const knowledgeRequestMaskSchema = knowledgeAspectsSchema(
	z.null().optional(),
);

export const governmentRelationSchema = z.enum(["governs", "governedBy"]);

/** Language-scoped Dumrel schemas wired strictly to `L`'s Dumling and valency schemas. */
export type DumrelSchemasFor<L extends Dumling.Language> = Readonly<{
	lemmaSchema: ZodType<Dumling.Lemma<L>>;
	readingSchema: ZodType<Dumling.Reading<L>>;
	unitShadowSchema: UnitShadowSchema<L>;
	knowledgeRouteSchema: ZodType<Extract<Dumling.LemmaRoute, { language: L }>>;
	valencyComplementSchema: ZodType<ValencyComplement<L>>;
	valencyPatternSchema: ZodType<ValencyPattern<L>>;
	valencyFrameSchema: ZodType<ValencyPattern<L>[]>;
	linkTargetSchema: ZodType<LinkTarget<L>>;
	breakdownPieceSchema: ZodType<BreakdownPiece<L>>;
	breakdownPiecesSchema: ZodType<BreakdownPiece<L>[]>;
	breakdownSchema: ZodType<Breakdown<L>>;
	sourceSchema: ZodType<Source<L>>;
	lemmaParadigmSchema: typeof lemmaParadigmSchema;
	paradigmChangeSchema: ZodType<ParadigmChange<L>>;
	semanticRelationsSchema: ZodType<SemanticRelations<L>>;
	readingKnowledgeSchema: ZodType<ReadingKnowledge<L>>;
	knowledgeChangeSchema: ZodType<KnowledgeChange<L>>;
	pendingSemanticRelationSchema: ZodType<PendingSemanticRelation<L>>;
	knowledgeSelectionInputSchema: ZodType<{
		route: Extract<Dumling.LemmaRoute, { language: L }>;
		settings?: z.output<typeof knowledgeSettingsSchema> | undefined;
	}>;
	readingWithKnowledgeSchema: ZodType<{
		reading: Dumling.Reading<L>;
		knowledge: ReadingKnowledge<L>;
	}>;
	semanticProjectionInputSchema: ZodType<
		Array<{
			reading: Dumling.Reading<L>;
			knowledge: ReadingKnowledge<L>;
		}>
	>;
	semanticRelationProjectionSchema: ZodType<{
		source: Dumling.Reading<L>;
		relation: z.output<typeof semanticRelationSchema>;
		target: Dumling.Lemma<L> | Dumling.Reading<L>;
		provenance: "direct" | "inferred";
	}>;
	governmentProjectionSchema: ZodType<{
		source: Dumling.Reading<L>;
		relation: z.output<typeof governmentRelationSchema>;
		target: Dumling.Lemma<L> | Dumling.Reading<L>;
		governedCase: z.output<typeof governedCaseSchema> | null;
		provenance: "direct" | "inferred";
	}>;
	sourceProjectionSchema: ZodType<
		| {
				source: Dumling.Reading<L>;
				relation: "source";
				target: LinkTarget<L>;
				meaning?: z.output<typeof participleMeaningSchema> | undefined;
				provenance: "direct";
		  }
		| {
				source: Dumling.Lemma<L>;
				relation: "participialAdjective";
				target: Dumling.Reading<L>;
				provenance: "inferred";
		  }
	>;
}>;

export function buildScopedSchemas<
	LemmaS extends z.ZodType,
	ReadingS extends z.ZodType,
	ShadowS extends z.ZodType,
	RouteS extends z.ZodType,
	ComplementS extends z.ZodType,
>(inputs: {
	readonly lemmaSchema: LemmaS;
	readonly readingSchema: ReadingS;
	readonly unitShadowSchema: ShadowS;
	readonly knowledgeRouteSchema: RouteS;
	readonly valencyComplementSchema: ComplementS;
	readonly valencyPatternSchema?: z.ZodArray<ComplementS>;
	readonly valencyFrameSchema?: z.ZodArray<z.ZodArray<ComplementS>>;
}) {
	const scopedValencyPatternSchema =
		inputs.valencyPatternSchema ??
		z.array(inputs.valencyComplementSchema).min(1);
	const scopedValencyFrameSchema =
		inputs.valencyFrameSchema ?? z.array(scopedValencyPatternSchema).min(1);
	const scopedLinkTargetSchema = z.union([
		inputs.lemmaSchema,
		inputs.unitShadowSchema,
	]);
	const scopedBreakdownPieceSchema = z.union([
		z.strictObject({
			letters: z.string(),
			target: scopedLinkTargetSchema.optional(),
		}),
		z.strictObject({
			letters: z.string().min(1),
			parts: z.tuple(
				[scopedLinkTargetSchema, scopedLinkTargetSchema],
				scopedLinkTargetSchema,
			),
		}),
	]);
	const scopedBreakdownPiecesSchema = z
		.array(scopedBreakdownPieceSchema)
		.min(1);
	const scopedBreakdownSchema = z.strictObject({
		constituents: scopedBreakdownPiecesSchema.optional(),
		morphemes: scopedBreakdownPiecesSchema.optional(),
	});
	const scopedSourceSchema = z.strictObject({
		target: scopedLinkTargetSchema,
		meaning: participleMeaningSchema.optional(),
	});
	const scopedParadigmChangeSchema = z.union([
		z.strictObject({
			kind: z.literal("Contribute"),
			dimension: dimensionIdSchema,
			value: normalizedTextSchema,
			provenance: paradigmProvenanceSchema,
		}),
		z.strictObject({
			kind: z.literal("Correct"),
			dimension: dimensionIdSchema,
			variant: z.string().min(1),
			value: normalizedTextSchema,
		}),
		z.strictObject({
			kind: z.enum(["License", "Unlicense"]),
			dimension: dimensionIdSchema,
			reading: inputs.readingSchema,
			variants: z.array(z.string().min(1)).min(1),
		}),
		z.strictObject({
			kind: z.literal("Retract"),
			dimension: dimensionIdSchema,
			variant: z.string().min(1),
		}),
	]);
	const lemmaRelationsSchema = z.strictObject({
		targetKind: z.literal("lemma").optional(),
		synonym: z.array(inputs.lemmaSchema).optional(),
		nearSynonym: z.array(inputs.lemmaSchema).optional(),
		antonym: z.array(inputs.lemmaSchema).optional(),
		nearAntonym: z.array(inputs.lemmaSchema).optional(),
		hypernym: z.array(inputs.lemmaSchema).optional(),
		holonym: z.array(inputs.lemmaSchema).optional(),
		endonym: z.array(inputs.lemmaSchema).optional(),
	});
	const readingRelationsSchema = z.strictObject({
		targetKind: z.literal("reading"),
		synonym: z.array(inputs.readingSchema).optional(),
	});
	const scopedSemanticRelationsSchema = z.union([
		readingRelationsSchema,
		lemmaRelationsSchema,
	]);
	const scopedReadingKnowledgeSchema = z.strictObject({
		hebrewParadigm: hebrewParadigmSchema.optional(),
		transcription: normalizedTextSchema.optional(),
		displayForm: normalizedTextSchema.optional(),
		definition: normalizedTextSchema.optional(),
		translations: translationLanguagesObjectSchema(
			translationListSchema.optional(),
		).optional(),
		breakdown: scopedBreakdownSchema.optional(),
		semanticRelations: scopedSemanticRelationsSchema.optional(),
		valency: scopedValencyFrameSchema.optional(),
		source: scopedSourceSchema.optional(),
		locutionType: locutionTypeSchema.optional(),
		sayingType: sayingTypeSchema.optional(),
		formulaRole: formulaRoleSchema.optional(),
	});
	const readingRelationSetSchema = z.strictObject({
		kind: setKinds,
		aspect: z.literal("semanticRelations"),
		relation: z.literal("synonym"),
		targetKind: z.literal("reading"),
		value: z.array(inputs.readingSchema),
	});
	const lemmaRelationSetSchema = z.strictObject({
		kind: setKinds,
		aspect: z.literal("semanticRelations"),
		relation: directSemanticRelationSchema,
		targetKind: z.literal("lemma").optional(),
		value: z.array(inputs.lemmaSchema),
	});
	const scopedKnowledgeChangeSchema = z.union([
		z.strictObject({
			kind: setKinds,
			aspect: z.literal("hebrewParadigm"),
			value: hebrewParadigmSchema,
		}),
		z.strictObject({
			kind: z.literal("Retract"),
			aspect: z.literal("hebrewParadigm"),
		}),
		z.strictObject({
			kind: setKinds,
			aspect: atomicAspectSchema,
			value: normalizedTextSchema,
		}),
		z.strictObject({
			kind: z.literal("Retract"),
			aspect: atomicAspectSchema,
		}),
		z.strictObject({
			kind: setKinds,
			aspect: z.literal("translations"),
			language: translationLanguageSchema,
			value: translationListSchema,
		}),
		z.strictObject({
			kind: z.literal("Retract"),
			aspect: z.literal("translations"),
			language: translationLanguageSchema,
		}),
		readingRelationSetSchema,
		lemmaRelationSetSchema,
		z.strictObject({
			kind: z.literal("Retract"),
			aspect: z.literal("semanticRelations"),
			relation: z.literal("synonym"),
			targetKind: z.literal("reading"),
		}),
		z.strictObject({
			kind: z.literal("Retract"),
			aspect: z.literal("semanticRelations"),
			relation: directSemanticRelationSchema,
			targetKind: z.literal("lemma").optional(),
		}),
		z.strictObject({
			kind: setKinds,
			aspect: z.literal("valency"),
			value: scopedValencyFrameSchema,
		}),
		z.strictObject({
			kind: z.literal("Retract"),
			aspect: z.literal("valency"),
			pattern: scopedValencyPatternSchema.optional(),
		}),
		z.strictObject({
			kind: setKinds,
			aspect: z.literal("source"),
			value: scopedSourceSchema,
		}),
		z.strictObject({
			kind: z.literal("Retract"),
			aspect: z.literal("source"),
		}),
		z.strictObject({
			kind: setKinds,
			aspect: z.literal("breakdown"),
			part: breakdownPartSchema,
			value: scopedBreakdownPiecesSchema,
		}),
		z.strictObject({
			kind: z.literal("Retract"),
			aspect: z.literal("breakdown"),
			part: breakdownPartSchema,
		}),
		z.strictObject({
			kind: setKinds,
			aspect: z.literal("locutionType"),
			value: locutionTypeSchema,
		}),
		z.strictObject({
			kind: setKinds,
			aspect: z.literal("sayingType"),
			value: sayingTypeSchema,
		}),
		z.strictObject({
			kind: setKinds,
			aspect: z.literal("formulaRole"),
			value: formulaRoleSchema,
		}),
		z.strictObject({
			kind: z.literal("Retract"),
			aspect: z.enum(["locutionType", "sayingType", "formulaRole"]),
		}),
	]);
	const scopedPendingSemanticRelationSchema = z.strictObject({
		relation: directSemanticRelationSchema,
		target: inputs.unitShadowSchema,
	});
	const scopedKnowledgeSelectionInputSchema = z.strictObject({
		route: inputs.knowledgeRouteSchema,
		settings: knowledgeSettingsSchema.optional(),
	});
	const scopedReadingWithKnowledgeSchema = z.strictObject({
		reading: inputs.readingSchema,
		knowledge: scopedReadingKnowledgeSchema,
	});
	const scopedSemanticProjectionInputSchema = z.array(
		scopedReadingWithKnowledgeSchema,
	);
	const scopedSemanticRelationProjectionSchema = z.strictObject({
		source: inputs.readingSchema,
		relation: semanticRelationSchema,
		target: z.union([inputs.lemmaSchema, inputs.readingSchema]),
		provenance: z.enum(["direct", "inferred"]),
	});
	const scopedGovernmentProjectionSchema = z.strictObject({
		source: inputs.readingSchema,
		relation: governmentRelationSchema,
		target: z.union([inputs.lemmaSchema, inputs.readingSchema]),
		governedCase: governedCaseSchema.nullable(),
		provenance: z.enum(["direct", "inferred"]),
	});
	const scopedSourceProjectionSchema = z.union([
		z.strictObject({
			source: inputs.readingSchema,
			relation: z.literal("source"),
			target: scopedLinkTargetSchema,
			meaning: participleMeaningSchema.optional(),
			provenance: z.literal("direct"),
		}),
		z.strictObject({
			source: inputs.lemmaSchema,
			relation: z.literal("participialAdjective"),
			target: inputs.readingSchema,
			provenance: z.literal("inferred"),
		}),
	]);
	return {
		lemmaSchema: inputs.lemmaSchema,
		readingSchema: inputs.readingSchema,
		unitShadowSchema: inputs.unitShadowSchema,
		knowledgeRouteSchema: inputs.knowledgeRouteSchema,
		valencyComplementSchema: inputs.valencyComplementSchema,
		valencyPatternSchema: scopedValencyPatternSchema,
		valencyFrameSchema: scopedValencyFrameSchema,
		linkTargetSchema: scopedLinkTargetSchema,
		breakdownPieceSchema: scopedBreakdownPieceSchema,
		breakdownPiecesSchema: scopedBreakdownPiecesSchema,
		breakdownSchema: scopedBreakdownSchema,
		sourceSchema: scopedSourceSchema,
		lemmaParadigmSchema,
		paradigmChangeSchema: scopedParadigmChangeSchema,
		semanticRelationsSchema: scopedSemanticRelationsSchema,
		readingKnowledgeSchema: scopedReadingKnowledgeSchema,
		knowledgeChangeSchema: scopedKnowledgeChangeSchema,
		pendingSemanticRelationSchema: scopedPendingSemanticRelationSchema,
		knowledgeSelectionInputSchema: scopedKnowledgeSelectionInputSchema,
		readingWithKnowledgeSchema: scopedReadingWithKnowledgeSchema,
		semanticProjectionInputSchema: scopedSemanticProjectionInputSchema,
		semanticRelationProjectionSchema:
			scopedSemanticRelationProjectionSchema,
		governmentProjectionSchema: scopedGovernmentProjectionSchema,
		sourceProjectionSchema: scopedSourceProjectionSchema,
	};
}
