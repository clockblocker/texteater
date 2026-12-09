import { v } from "convex/values";
import {
	directSemanticRelationValues,
	translationLanguageValues,
} from "dumrel";
import {
	articleEvidenceValidator,
	attestationMemberValidator,
	familyValidator,
	grundformValidator,
	languageValidator,
	lemmaValueValidator,
	literalUnion,
	orthographyValidator,
	readingDecisionValidator,
	readingValueValidator,
	realizationCoverageValidator,
	segmentInputValidator,
	supportedTargetLanguageValidator,
	surfaceSpellingValidator,
} from "./coreValidators";

export {
	articleEvidenceValidator,
	attestationMemberValidator,
	catalogMissStageValidator,
	catalogMissValidator,
	codexPlacementValidator,
	definitionTextStateValidator,
	detectedLanguageValidator,
	familyValidator,
	fusionValidator,
	grundformValidator,
	kindValidator,
	knowledgeGenerationAttemptStateValidator,
	knowledgeProductionEvidenceValidator,
	knowledgeSettingsValidator,
	knowledgeStatusValidator,
	languageValidator,
	lemmaValueValidator,
	literalUnion,
	orthographyValidator,
	readingBlockKindValidator,
	readingBlockLayoutValidator,
	readingBlockRouteValidator,
	readingDecisionValidator,
	readingValueValidator,
	realizationCoverageValidator,
	resolutionSessionGuardValidator,
	type StoredSurfaceSpelling,
	type StructuralShadowAspect,
	scrollOriginValidator,
	segmentInputValidator,
	segmentKindValidator,
	segmentResolutionStateValidator,
	sentenceInputValidator,
	storedSegmentInputValidator,
	storedSegmentValidator,
	storedUnitValidator,
	structuralShadowAspectValidator,
	supportedTargetLanguageValidator,
	surfaceSpellingValidator,
	VISITOR_ERROR_CODES,
	type VisitorErrorCodeValue,
	type VisitorErrorData,
	visitorError,
} from "./coreValidators";

/** Dumrel stores the direct relations and projects each inverse. */
const semanticRelationValues = [
	...directSemanticRelationValues,
	"hyponym",
	"meronym",
	"exonym",
] as const;

export const translationLanguageValidator = literalUnion(
	translationLanguageValues,
);

const surfaceValueValidator = v.object({
	unitKind: v.literal("Surface"),
	language: languageValidator,
	normalizedSurface: v.string(),
	spelling: surfaceSpellingValidator,

	surfaceFeatures: v.any(),
	inflectionalFeatures: v.optional(v.any()),
	lemma: lemmaValueValidator,
});

const attestationValueValidator = v.object({
	articleEvidence: v.optional(v.union(v.null(), articleEvidenceValidator)),
	expletiveEvidence: v.optional(v.any()),
	valencyEvidence: v.optional(v.any()),
	unitKind: v.literal("Attestation"),
	members: v.array(attestationMemberValidator),
	realizationCoverage: realizationCoverageValidator,
	surface: surfaceValueValidator,
});

export const semanticRelationValidator = literalUnion(semanticRelationValues);
export const directSemanticRelationValidator = literalUnion(
	directSemanticRelationValues,
);

export const relationPublicationFingerprintsValidator = v.object({
	prompt: v.string(),
	schema: v.string(),
	evaluator: v.string(),
	model: v.string(),
	policy: v.string(),
});

export const relationTargetShadowValidator = v.object({
	language: supportedTargetLanguageValidator,
	canonicalForm: v.string(),
	family: familyValidator,
	kind: v.string(),
});

export const relationProposalOutcomeValidator = v.union(
	v.literal("PendingShadow"),
	v.literal("DirectMatch"),
	v.literal("PublicationFailed"),
);

export const relationReviewStatusValidator = v.union(
	v.literal("NotSampled"),
	v.literal("Pending"),
	v.literal("Accepted"),
	v.literal("Rejected"),
);

export const relationPublicationRunValidator = v.object({
	runNumber: v.number(),
	requestedKinds: v.array(directSemanticRelationValidator),
	artifactPath: v.union(v.string(), v.null()),
	fingerprints: relationPublicationFingerprintsValidator,
	proposals: v.array(
		v.object({
			relation: directSemanticRelationValidator,
			targetShadow: relationTargetShadowValidator,
		}),
	),
});

export const occurrenceAttestationInputValidator = v.object({
	memberSegmentIndices: v.array(v.number()),
	attestation: attestationValueValidator,
	surfaceKey: v.string(),
	lemmaKey: v.string(),
});

export const resolutionGrammarProjectionValidator = v.object({
	grundform: grundformValidator,
	members: v.array(attestationMemberValidator),
	/** Members realizing a valency marker, such as a governed preposition. */
	valencyMembers: v.array(v.number()),
	realizationCoverage: realizationCoverageValidator,
	normalizedSurface: v.string(),
	spelling: surfaceSpellingValidator,

	canonicalForm: v.string(),
	family: v.string(),
	kind: v.string(),
	/** Lets the resolving Reading Note take its headword tone before commit. */
	coreFeatures: v.any(),
});

/**
 * What jev judged of a running click before its headword is written
 * (#1329), as far as the resolving Card reads it, until Grammar replaces it.
 */
export const resolutionJudgedProjectionValidator = v.object({
	/** For the Reading's tags; without a gender Luna's article may still change. */
	coreFeatures: v.any(),
	/** Each member's orthography, for whether the Attestation says something. */
	members: v.array(
		v.object({
			orthography: orthographyValidator,
		}),
	),
});

export const resolutionReadingProjectionValidator = v.object({
	/** A Foreign Reading has none (ADR 0045). */
	emojiDescription: v.optional(v.string()),
	canonicalForm: v.string(),
	family: v.string(),
	kind: v.string(),
});

// The persistence envelope is intentionally structural. Domain validation happens
// before this internal plan reaches storage; the transaction enforces DB invariants.
export const dumdictPlannedChangeValidator = v.union(
	v.object({
		type: v.literal("createLemma"),
		record: v.any(),
		preconditions: v.array(v.any()),
	}),
	v.object({
		type: v.literal("createReading"),
		entry: v.any(),
		preconditions: v.array(v.any()),
	}),
	v.object({
		type: v.literal("patchReading"),
		reading: v.any(),
		ops: v.array(v.any()),
		preconditions: v.array(v.any()),
	}),
	v.object({
		type: v.literal("createOwnedSurface"),
		entry: v.any(),
		preconditions: v.array(v.any()),
	}),
	v.object({
		type: v.literal("createPendingSemanticRelation"),
		record: v.any(),
		preconditions: v.array(v.any()),
	}),
	v.object({
		type: v.literal("deletePendingSemanticRelation"),
		record: v.any(),
		preconditions: v.array(v.any()),
	}),
);

const encounterValidator = v.object({
	sentence: v.object({
		id: v.string(),
		language: supportedTargetLanguageValidator,
		segments: v.array(segmentInputValidator),
	}),
	target: v.object({
		family: v.string(),
		kind: v.string(),
		memberSegmentIndices: v.array(v.number()),
	}),
});
export const resolvedGrammaticalValidator = v.object({
	decision: v.literal("Resolved"),
	language: supportedTargetLanguageValidator,
	encounter: encounterValidator,
	attestation: attestationValueValidator,
});

/** Storage compatibility only; incoming proposals use the strict current contract. */
export const storedGrammaticalCheckpointValidator =
	resolvedGrammaticalValidator.extend({
		attestation: attestationValueValidator.extend({
			surface: surfaceValueValidator.extend({
				articleReference: v.optional(v.any()),
			}),
		}),
	});

export const readingCheckpointValidator = v.object({
	resolution: v.object({
		decision: readingDecisionValidator,
		/** A Foreign Reading has none (ADR 0045). */
		emojiDescription: v.optional(v.string()),
		/** For a New: the stored Emoji Descriptions its judge saw (ADR 0031). */
		candidates: v.optional(v.array(v.string())),
	}),
	reading: readingValueValidator,
});

export const reusableAttestationValidator = v.object({
	attestationId: v.id("attestations"),
	grammatical: resolvedGrammaticalValidator,
	reading: readingValueValidator,
});

export const unresolvedClickCommitValidator = v.object({
	status: v.literal("Unresolved"),
	encounterId: v.id("visitorEncounters"),
	deduplicated: v.boolean(),
});

export const reusedResolvedClickCommitValidator = v.object({
	status: v.literal("Reused"),
	encounterId: v.id("visitorEncounters"),
	readingId: v.id("readings"),
	attestationId: v.id("attestations"),
	deduplicated: v.boolean(),
});

export const dictionaryPlanValidator = v.object({
	changes: v.array(dumdictPlannedChangeValidator),
});

const committedOccurrenceValidator = v.object({
	status: v.union(v.literal("Committed"), v.literal("Reused")),
	encounterId: v.id("visitorEncounters"),
	readingId: v.id("readings"),
	attestationId: v.id("attestations"),
	deduplicated: v.boolean(),
	occurrence: reusableAttestationValidator,
});

const lateResolvedClickCommitValidator =
	reusedResolvedClickCommitValidator.extend({
		occurrence: reusableAttestationValidator,
	});

export const unresolvedClickPersistenceResultValidator = v.union(
	unresolvedClickCommitValidator,
	lateResolvedClickCommitValidator,
);

const membershipConflictValidator = v.object({
	status: v.literal("MembershipConflict"),
	code: v.literal("partialOverlap"),
	message: v.string(),
	conflictingAttestationIds: v.array(v.id("attestations")),
});

const dictionaryConflictValidator = v.object({
	status: v.literal("DictionaryConflict"),
	code: v.literal("semanticPreconditionFailed"),
	message: v.string(),
});

/**
 * A New refused because the Lemma gained a Reading its judge never saw;
 * nothing was written, and the click judges again over `candidates`, the
 * Lemma's stored Emoji Descriptions now (ADR 0031).
 */
const staleReadingValidator = v.object({
	status: v.literal("StaleReading"),
	candidates: v.array(v.string()),
});

const resolvedClickConflictValidator = v.union(
	membershipConflictValidator,
	dictionaryConflictValidator,
	staleReadingValidator,
);

export const resolvedClickCommitValidator = v.union(
	committedOccurrenceValidator,
	resolvedClickConflictValidator,
);
