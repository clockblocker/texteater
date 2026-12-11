import { ConvexError, type Infer, type ObjectType, v } from "convex/values";
import type { Route } from "dumgen";
import type * as Dumling from "dumling/types";
import { READING_BLOCK_KIND_VALUES } from "../../shared/reading-block-layout";
import {
	SCROLL_LANGUAGE_VALUES,
	SUPPORTED_TARGET_LANGUAGE_VALUES,
	type SupportedTargetLanguage,
} from "../../shared/supported-target-language";
import { familyValues, kindValues, lemmaRouteKinds } from "./lemmaRoutes";

const segmentKindValues = [
	"ResolvableText",
	"OpaqueText",
	"Whitespace",
	"Punctuation",
] as const;
const memberOrthographyValues = [
	"Standard",
	"Typo",
	"Fused",
	"Shorthand",
] as const;
const realizationCoverageValues = ["Full", "Partial"] as const;
const variantTagValues = [
	"Licensed",
	"Historical",
	"Regional",
	"Expressive",
] as const;

export function literalUnion<const Value extends string>(
	values: readonly [Value, ...Value[]],
) {
	const [first, ...rest] = values;
	return v.union(v.literal(first), ...rest.map((value) => v.literal(value)));
}

export const languageValidator = literalUnion(SCROLL_LANGUAGE_VALUES);

/** A target language tf-demo resolves and holds Notes for. */
export const supportedTargetLanguageValidator = literalUnion(
	SUPPORTED_TARGET_LANGUAGE_VALUES,
);

/**
 * A Sentence's Detected Language: a Scroll language, or `other` for any
 * language Intake does not name. An undetermined Sentence stores none.
 */
export const detectedLanguageValidator = literalUnion([
	...SCROLL_LANGUAGE_VALUES,
	"other",
]);

export const familyValidator = literalUnion(familyValues);
export const kindValidator = literalUnion(kindValues);

type SameMembers<A, B> = [A] extends [B]
	? [B] extends [A]
		? true
		: false
	: false;
type KeysOfUnion<T> = T extends unknown ? keyof T : never;
type DeepReadonly<T> = T extends readonly (infer U)[]
	? readonly DeepReadonly<U>[]
	: T extends Record<string, unknown>
		? { readonly [K in keyof T]: DeepReadonly<T[K]> }
		: T;
// The validators admit every Dumling Family, Kind and route, and nothing else.
true satisfies SameMembers<Infer<typeof familyValidator>, Dumling.Family>;
true satisfies SameMembers<Infer<typeof kindValidator>, Dumling.Kind>;
true satisfies SameMembers<
	(typeof variantTagValues)[number],
	Dumling.VariantTag
>;

export const segmentKindValidator = literalUnion(segmentKindValues);

export const segmentResolutionStateValidator = v.union(
	v.object({
		kind: v.literal("Active"),
		activeSessionCount: v.number(),
	}),
	v.object({ kind: v.literal("Unresolved") }),
	v.object({ kind: v.literal("PermanentFailure") }),
);

/**
 * The Knowledge aspect a structural Shadow reference sits in. A Breakdown
 * piece or a Source refers to its part's Shadow until a Lemma with that
 * identity is stored (ADR 0050).
 */
export const structuralShadowAspectValidator = v.union(
	v.literal("breakdown"),
	v.literal("source"),
);
export type StructuralShadowAspect = Infer<
	typeof structuralShadowAspectValidator
>;

/**
 * Where a Section or Scroll sits in its Section's Codex: that Section, and
 * its order among the Section's Sections and Scrolls together. Absent at
 * the top of the Library.
 */
export const codexPlacementValidator = v.object({
	sectionId: v.id("sections"),
	order: v.number(),
});

/** A hidden Scroll that holds one Reading's Knowledge definition or phraseme Breakdown as a Sentence. */
export const scrollOriginValidator = v.union(
	v.object({
		kind: v.literal("Definition"),
		readingKey: v.string(),
	}),
	v.object({
		kind: v.literal("Breakdown"),
		readingKey: v.string(),
	}),
);

export const definitionTextStateValidator = v.union(
	v.literal("Scheduled"),
	v.literal("Running"),
	v.literal("Ready"),
	v.literal("Failed"),
);

export const segmentInputValidator = v.object({
	kind: segmentKindValidator,
	text: v.string(),
});

/** A Segment to store; `surface` and `fusionGroup` mark fusion pieces. */
export const storedSegmentInputValidator = v.object({
	kind: segmentKindValidator,
	text: v.string(),
	surface: v.optional(v.string()),
	fusionGroup: v.optional(v.number()),
});

/** A stored Segment at its storage key; see server/storedSegments.ts. */
export const storedSegmentValidator = storedSegmentInputValidator.extend({
	index: v.number(),
});

export const orthographyValidator = literalUnion(memberOrthographyValues);

/**
 * A written word holding several words (ADR 0035): its spelling and the
 * ordered components it stands for, each spelling its letters of the word.
 */
export const fusionValidator = v.object({
	spelling: v.string(),
	components: v.array(v.object({ span: v.string(), surface: v.string() })),
});

/**
 * One Attestation member. A `Fused` member is one piece of a fused word and
 * names the Fusion component it realizes; the other orthographies carry
 * nothing else (ADR 0035).
 */
export const attestationMemberValidator = v.union(
	v.object({
		attested: v.string(),
		orthography: v.union(
			v.literal("Standard"),
			v.literal("Typo"),
			v.literal("Shorthand"),
		),
	}),
	v.object({
		attested: v.string(),
		orthography: v.literal("Fused"),
		fusion: fusionValidator,
		component: v.number(),
	}),
);

/**
 * Where a noun's article is attested (ADR 0035): an owned member, a shared
 * article the noun does not own, or a Fusion component with no letters.
 */
export const articleEvidenceValidator = v.union(
	v.object({ kind: v.literal("Owned"), member: v.number() }),
	v.object({
		kind: v.literal("Shared"),
		article: attestationMemberValidator,
	}),
	v.object({
		kind: v.literal("Hidden"),
		fusion: fusionValidator,
		component: v.number(),
	}),
);

/**
 * One realized authored German AUX Reading on a verbal Attestation
 * (`werden 💭`, `haben 📌`, `sein 📋`, `sein ⏳`, etc.; ADR 0058).
 */
const auxiliaryEvidenceEntryValidator = v.object({
	canonicalForm: v.string(),
	emojiDescription: v.string(),
});
export const auxiliaryEvidenceValidator = v.array(
	auxiliaryEvidenceEntryValidator,
);

/**
 * Every Attestation evidence field carried across Convex transport and stored
 * on `attestations`. Shared as one table so the validator, DB schema, commit
 * write, and DB reload stay in lockstep with `Dumling.Attestation`.
 */
export const attestationEvidenceFields = {
	articleEvidence: v.optional(v.union(v.null(), articleEvidenceValidator)),
	expletiveEvidence: v.optional(v.any()),
	valencyEvidence: v.optional(v.any()),
	auxiliaryEvidence: v.optional(auxiliaryEvidenceValidator),
};
export type AttestationEvidenceField = keyof typeof attestationEvidenceFields;
export type StoredAttestationEvidence = ObjectType<
	typeof attestationEvidenceFields
>;
export const attestationEvidenceFieldNames = Object.keys(
	attestationEvidenceFields,
) as readonly AttestationEvidenceField[];

export const realizationCoverageValidator = literalUnion(
	realizationCoverageValues,
);

/** A Canonical spelling, or a Variant with the tags that license it. */
export const surfaceSpellingValidator = v.union(
	v.object({ kind: v.literal("Canonical") }),
	v.object({
		kind: v.literal("Variant"),
		variantTags: v.array(literalUnion(variantTagValues)),
	}),
);
export type StoredSurfaceSpelling = Infer<typeof surfaceSpellingValidator>;

export const grundformValidator = v.union(v.boolean(), v.null());

/** One value, a set of values, or a noun's `mixed` gender (der oder das Balg). */
const featureValueValidator = v.union(
	v.null(),
	v.string(),
	v.array(v.string()),
	v.object({ mixed: v.array(v.string()) }),
);

/** Convex records support bracketed Dumling feature names; objects do not. */
export const featureSetValidator = v.record(v.string(), featureValueValidator);
export type StoredFeatureSet = Infer<typeof featureSetValidator>;

/** A plain Lemma without ADR 0046 Syncretism fields (used inside `syncretized`). */
export const plainLemmaValueValidator = v.object({
	unitKind: v.literal("Lemma"),
	language: languageValidator,
	family: v.string(),
	kind: v.string(),
	canonicalForm: v.string(),
	coreFeatures: featureSetValidator,
});
export type StoredPlainLemma = Infer<typeof plainLemmaValueValidator>;

/**
 * A Dumling Lemma, including ADR 0046 Syncretisms (`syncretic` names the open
 * features; `syncretized` holds the plain candidate cells).
 */
export const lemmaValueValidator = plainLemmaValueValidator.extend({
	syncretic: v.optional(v.array(v.string())),
	syncretized: v.optional(v.array(plainLemmaValueValidator)),
});
export type StoredLemmaValue = Infer<typeof lemmaValueValidator>;

/** A plain Surface without ADR 0046 Syncretism fields (used inside `syncretized`). */
export const plainSurfaceValueValidator = v.object({
	unitKind: v.literal("Surface"),
	language: languageValidator,
	normalizedSurface: v.string(),
	spelling: surfaceSpellingValidator,
	surfaceFeatures: v.union(v.null(), featureSetValidator),
	inflectionalFeatures: v.optional(v.union(v.null(), featureSetValidator)),
	lemma: lemmaValueValidator,
});
export type StoredPlainSurface = Infer<typeof plainSurfaceValueValidator>;

/**
 * A Dumling Surface, including ADR 0046 Surface Syncretisms (`syncretic` names
 * the open inflectional features; `syncretized` holds the plain candidate Surfaces).
 */
export const surfaceValueValidator = plainSurfaceValueValidator.extend({
	syncretic: v.optional(v.array(v.string())),
	syncretized: v.optional(v.array(plainSurfaceValueValidator)),
});
export type StoredSurfaceValue = Infer<typeof surfaceValueValidator>;

/** A Foreign Reading has no Emoji Description (ADR 0045). */
export const readingValueValidator = v.object({
	unitKind: v.literal("Reading"),
	lemma: lemmaValueValidator,
	emojiDescription: v.optional(v.string()),
});

export const attestationValueValidator = v.object({
	...attestationEvidenceFields,
	unitKind: v.literal("Attestation"),
	members: v.array(attestationMemberValidator),
	realizationCoverage: realizationCoverageValidator,
	surface: surfaceValueValidator,
});
export type StoredAttestationValue = Infer<typeof attestationValueValidator>;

// Every Dumling unit field and shape is admitted by its Convex validator,
// and no unexpected keys exist on either side.
true satisfies SameMembers<
	keyof Infer<typeof lemmaValueValidator>,
	KeysOfUnion<Dumling.Lemma>
>;
true satisfies Dumling.Lemma extends DeepReadonly<
	Infer<typeof lemmaValueValidator>
>
	? true
	: false;
true satisfies SameMembers<
	keyof Infer<typeof surfaceValueValidator>,
	KeysOfUnion<Dumling.Surface>
>;
true satisfies Dumling.Surface extends DeepReadonly<
	Infer<typeof surfaceValueValidator>
>
	? true
	: false;
true satisfies SameMembers<
	keyof Infer<typeof readingValueValidator>,
	KeysOfUnion<Dumling.Reading>
>;
true satisfies Dumling.Reading extends DeepReadonly<
	Infer<typeof readingValueValidator>
>
	? true
	: false;
true satisfies SameMembers<
	keyof Infer<typeof attestationValueValidator>,
	KeysOfUnion<Dumling.Attestation>
>;
true satisfies Dumling.Attestation extends DeepReadonly<
	Infer<typeof attestationValueValidator>
>
	? true
	: false;
type DumlingAuxiliaryEvidenceEntry = NonNullable<
	Extract<
		Dumling.Attestation,
		{ readonly auxiliaryEvidence?: unknown }
	>["auxiliaryEvidence"]
>[number];
true satisfies SameMembers<
	keyof Infer<typeof auxiliaryEvidenceEntryValidator>,
	keyof DumlingAuxiliaryEvidenceEntry
>;

/**
 * Where a click on a stored unit routes (Dumgen ADR 0007): any supported
 * target language, a Family other than Morpheme, and one of that language's
 * Kinds.
 */
function languageUnitRouteValidator<L extends SupportedTargetLanguage>(
	language: L,
) {
	return v.union(
		v.object({
			language: v.literal(language),
			family: v.literal("Lexeme"),
			kind: literalUnion(lemmaRouteKinds[language].Lexeme),
		}),
		v.object({
			language: v.literal(language),
			family: v.literal("Locution"),
			kind: literalUnion(lemmaRouteKinds[language].Locution),
		}),
		v.object({
			language: v.literal(language),
			family: v.literal("Saying"),
			kind: v.literal("Saying"),
		}),
		v.object({
			language: v.literal(language),
			family: v.literal("Foreign"),
			kind: v.literal("Foreign"),
		}),
	);
}

type UnitRouteValidatorFor<L extends SupportedTargetLanguage> =
	L extends SupportedTargetLanguage
		? ReturnType<typeof languageUnitRouteValidator<L>>
		: never;

const unitRouteValidator = v.union(
	...(SUPPORTED_TARGET_LANGUAGE_VALUES.map((language) =>
		languageUnitRouteValidator(language),
	) as [
		UnitRouteValidatorFor<SupportedTargetLanguage>,
		...UnitRouteValidatorFor<SupportedTargetLanguage>[],
	]),
);
// A stored route is exactly a Route `segment.inUnits` gives.
true satisfies SameMembers<Infer<typeof unitRouteValidator>, Route>;

/**
 * The authored DET or PRON identity intake's route judge picked for a
 * one-piece unit (#864); a click builds the unit's Lemma from it.
 */
const closedClassIdentityValidator = v.object({
	kind: v.union(v.literal("DET"), v.literal("PRON")),
	canonicalForm: v.string(),
	pronType: v.union(v.string(), v.null()),
	poss: v.optional(v.literal("Yes")),
});

export const storedUnitValidator = v.object({
	segments: v.array(v.number()),
	route: v.union(v.literal("Unresolved"), unitRouteValidator),
	variants: v.optional(v.array(unitRouteValidator)),
	identity: v.optional(closedClassIdentityValidator),
});

export const sentenceInputValidator = v.object({
	segmentedSentenceId: v.string(),
	position: v.number(),
	paragraph: v.number(),
	/**
	 * The Detected Language, absent when undetermined. A Sentence in any but
	 * the Scroll's target language is a Plain Sentence: no Segments, no units.
	 */
	language: v.optional(detectedLanguageValidator),
	/** The Sentence's normalized text; its Segments concatenate to it. */
	stitchedText: v.string(),
	segments: v.array(storedSegmentInputValidator),
	/**
	 * Every ResolvableText Segment belongs to exactly one unit, unless the
	 * Sentence's segmentation failed, when there are none.
	 */
	units: v.array(storedUnitValidator),
	segmentationFailed: v.optional(v.literal(true)),
});

export const knowledgeStatusValidator = v.union(
	v.literal("Partial"),
	v.literal("Full"),
);

export const knowledgeGenerationAttemptStateValidator = v.union(
	v.literal("Waiting"),
	v.literal("Scheduled"),
	v.literal("Running"),
	v.literal("Failed"),
	v.literal("Committed"),
	v.literal("LostRace"),
);

export const explanationLanguageValidator = v.union(
	v.literal("en"),
	v.literal("ru"),
);

export const knowledgeSettingsValidator = v.object({
	transcription: v.boolean(),
	definition: v.boolean(),
	translations: v.object({ en: v.boolean(), ru: v.boolean() }),
	/** Open relation map so per-language RelationSpec extensions need no schema migration (#1395). */
	semanticRelations: v.record(v.string(), v.boolean()),
	/** Preferred language for Authored Guides, Usage Tips, and on-demand explanations (ADR 0058). */
	explanationLanguage: v.optional(explanationLanguageValidator),
});

export const readingBlockKindValidator = literalUnion(
	READING_BLOCK_KIND_VALUES,
);

export const readingBlockRouteValidator = v.object({
	targetLanguage: supportedTargetLanguageValidator,
	family: v.string(),
	kind: v.string(),
});

export const readingBlockLayoutValidator = v.object({
	order: v.array(readingBlockKindValidator),
	hidden: v.array(readingBlockKindValidator),
});

export const catalogMissStageValidator = v.string();
export const catalogMissValidator = v.object({
	decision: v.literal("CatalogMiss"),
	stage: catalogMissStageValidator,
	route: v.string(),
	message: v.string(),
});

export const resolutionSessionGuardValidator = v.object({
	requestId: v.string(),
	runToken: v.string(),
	segmentId: v.id("segments"),
});

export const readingDecisionValidator = v.union(
	v.literal("Reuse"),
	v.literal("New"),
);

export const knowledgeProductionEvidenceValidator = v.object({
	request: v.any(),
	failures: v.array(
		v.object({
			aspect: v.string(),
			leaf: v.optional(v.string()),
			candidate: v.optional(v.string()),
			code: v.string(),
			message: v.string(),
		}),
	),
	operationTraces: v.array(v.string()),
});

const VISITOR_ERROR_CODES = [
	"Conflict",
	"InvalidInput",
	"NotConfigured",
	"RateLimited",
	"Unauthenticated",
] as const;

type VisitorErrorCodeValue = (typeof VISITOR_ERROR_CODES)[number];

/**
 * The data of a condition the Visitor can act on: retry after a conflict, fix
 * the input, configure the deployment, or wait out a rate limit. Anything else
 * is a bug and throws a plain Error, which the client reports generically.
 */
export type VisitorErrorData = {
	readonly code: VisitorErrorCodeValue;
	readonly message: string;
};

export function visitorError(
	code: VisitorErrorData["code"],
	message: string,
): ConvexError<VisitorErrorData> {
	return new ConvexError({ code, message });
}
