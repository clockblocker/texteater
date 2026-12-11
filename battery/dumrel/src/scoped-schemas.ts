import type * as Dumling from "dumling/types";
import { type ZodType, z } from "zod";
import {
	atomicAspectSchema,
	attitudeSchema,
	breakdownPartSchema,
	conjugationClassSchema,
	dimensionIdSchema,
	directSemanticRelationSchema,
	formulaRoleSchema,
	governmentRelationSchema,
	keigoLevelSchema,
	knowledgeRequestMaskSchema,
	knowledgeSettingsSchema,
	lemmaParadigmSchema,
	lexicalStratumSchema,
	locutionTypeSchema,
	nonEndonymDirectRelationSchema,
	normalizedTextSchema,
	paradigmDimensionSchema,
	paradigmProvenanceSchema,
	paradigmVariantSchema,
	participleMeaningSchema,
	pendingCoreFeaturesFilterSchema,
	pluralPatternSchema,
	registerSchema,
	sayingTypeSchema,
	semanticRelationSchema,
	setKinds,
	translationLanguageSchema,
	translationLanguagesObjectSchema,
	translationListSchema,
	translationPieceKindSchema,
	translationPieceSchema,
	translationSchema,
	varietySchema,
} from "./aspect-schemas.js";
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
import type { governedCaseSchema } from "./valency-schemas.js";
import { governedCaseSchema as runtimeGovernedCaseSchema } from "./valency-schemas.js";

export {
	attitudeSchema,
	breakdownPartSchema,
	conjugationClassSchema,
	dimensionIdSchema,
	directSemanticRelationSchema,
	formulaRoleSchema,
	governmentRelationSchema,
	keigoLevelSchema,
	knowledgeRequestMaskSchema,
	knowledgeSettingsSchema,
	lemmaParadigmSchema,
	lexicalStratumSchema,
	locutionTypeSchema,
	paradigmDimensionSchema,
	paradigmProvenanceSchema,
	paradigmVariantSchema,
	participleMeaningSchema,
	pendingCoreFeaturesFilterSchema,
	pluralPatternSchema,
	registerSchema,
	sayingTypeSchema,
	semanticRelationSchema,
	translationLanguageSchema,
	translationPieceKindSchema,
	translationPieceSchema,
	translationSchema,
	varietySchema,
};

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
	LemmaS extends z.core.$ZodType,
	ReadingS extends z.core.$ZodType,
	ShadowS extends z.core.$ZodType,
	RouteS extends z.core.$ZodType,
	ComplementS extends z.core.$ZodType,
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
		headPieceIndex: z.number().int().nonnegative().nullable().optional(),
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
		converse: z.array(inputs.lemmaSchema).optional(),
		causativeOf: z.array(inputs.lemmaSchema).optional(),
		passiveOf: z.array(inputs.lemmaSchema).optional(),
		hypernym: z.array(inputs.lemmaSchema).optional(),
		holonym: z.array(inputs.lemmaSchema).optional(),
		endonym: z.array(inputs.lemmaSchema).optional(),
	});
	const readingRelationsSchema = z.strictObject({
		targetKind: z.literal("reading"),
		synonym: z.array(inputs.readingSchema).optional(),
		nearSynonym: z.array(inputs.readingSchema).optional(),
		antonym: z.array(inputs.readingSchema).optional(),
		nearAntonym: z.array(inputs.readingSchema).optional(),
		converse: z.array(inputs.readingSchema).optional(),
		causativeOf: z.array(inputs.readingSchema).optional(),
		passiveOf: z.array(inputs.readingSchema).optional(),
		hypernym: z.array(inputs.readingSchema).optional(),
		holonym: z.array(inputs.readingSchema).optional(),
		endonym: z.array(inputs.lemmaSchema).optional(),
	});
	const mixedTargetSchema = z.union([
		inputs.lemmaSchema,
		inputs.readingSchema,
	]);
	const mixedRelationsSchema = z.strictObject({
		targetKind: z.literal("mixed"),
		synonym: z.array(mixedTargetSchema).optional(),
		nearSynonym: z.array(mixedTargetSchema).optional(),
		antonym: z.array(mixedTargetSchema).optional(),
		nearAntonym: z.array(mixedTargetSchema).optional(),
		converse: z.array(mixedTargetSchema).optional(),
		causativeOf: z.array(mixedTargetSchema).optional(),
		passiveOf: z.array(mixedTargetSchema).optional(),
		hypernym: z.array(mixedTargetSchema).optional(),
		holonym: z.array(mixedTargetSchema).optional(),
		endonym: z.array(inputs.lemmaSchema).optional(),
	});
	const scopedSemanticRelationsSchema = z.union([
		readingRelationsSchema,
		mixedRelationsSchema,
		lemmaRelationsSchema,
	]);
	const scopedReadingKnowledgeSchema = z.strictObject({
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
		register: registerSchema.optional(),
		attitude: attitudeSchema.optional(),
		variety: z.array(varietySchema).min(1).optional(),
		stratum: lexicalStratumSchema.optional(),
		keigo: keigoLevelSchema.optional(),
	});
	const readingRelationSetSchema = z.strictObject({
		kind: setKinds,
		aspect: z.literal("semanticRelations"),
		relation: nonEndonymDirectRelationSchema,
		targetKind: z.literal("reading"),
		value: z.array(inputs.readingSchema),
	});
	const mixedRelationSetSchema = z.strictObject({
		kind: setKinds,
		aspect: z.literal("semanticRelations"),
		relation: nonEndonymDirectRelationSchema,
		targetKind: z.literal("mixed"),
		value: z.array(mixedTargetSchema),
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
		mixedRelationSetSchema,
		lemmaRelationSetSchema,
		z.strictObject({
			kind: z.literal("Retract"),
			aspect: z.literal("semanticRelations"),
			relation: nonEndonymDirectRelationSchema,
			targetKind: z.literal("reading"),
		}),
		z.strictObject({
			kind: z.literal("Retract"),
			aspect: z.literal("semanticRelations"),
			relation: nonEndonymDirectRelationSchema,
			targetKind: z.literal("mixed"),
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
			headPieceIndex: z
				.number()
				.int()
				.nonnegative()
				.nullable()
				.optional(),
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
			kind: setKinds,
			aspect: z.literal("register"),
			value: registerSchema,
		}),
		z.strictObject({
			kind: setKinds,
			aspect: z.literal("attitude"),
			value: attitudeSchema,
		}),
		z.strictObject({
			kind: setKinds,
			aspect: z.literal("variety"),
			value: z.array(varietySchema).min(1),
		}),
		z.strictObject({
			kind: setKinds,
			aspect: z.literal("stratum"),
			value: lexicalStratumSchema,
		}),
		z.strictObject({
			kind: setKinds,
			aspect: z.literal("keigo"),
			value: keigoLevelSchema,
		}),
		z.strictObject({
			kind: z.literal("Retract"),
			aspect: z.enum([
				"locutionType",
				"sayingType",
				"formulaRole",
				"register",
				"attitude",
				"variety",
				"stratum",
				"keigo",
			]),
		}),
	]);
	const scopedPendingSemanticRelationSchema = z.strictObject({
		relation: directSemanticRelationSchema,
		target: inputs.unitShadowSchema,
		coreFeaturesFilter: pendingCoreFeaturesFilterSchema.optional(),
		displayFormHint: normalizedTextSchema.optional(),
		senseGlossHint: normalizedTextSchema.optional(),
		rejectedReadingKeys: z.array(z.string().min(1)).optional(),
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
		governedCase: runtimeGovernedCaseSchema.nullable(),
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
