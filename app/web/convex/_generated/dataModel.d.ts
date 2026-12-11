/* eslint-disable */
/**
 * Generated data model types.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type {
  DocumentByName,
  TableNamesInDataModel,
  SystemTableNames,
  AnyDataModel,
} from "convex/server";
import type { GenericId } from "convex/values";

/**
 * A type describing your Convex data model.
 *
 * This type includes information about what tables you have, the type of
 * documents stored in those tables, and the indexes defined on them.
 *
 * This type is used to parameterize methods like `queryGeneric` and
 * `mutationGeneric` to make them type-safe.
 */

export type DataModel = {
  accumulatedKnowledge: {
    document: {
      checkedRelationKinds?: Array<
        | "synonym"
        | "nearSynonym"
        | "antonym"
        | "nearAntonym"
        | "converse"
        | "causativeOf"
        | "passiveOf"
        | "hypernym"
        | "holonym"
        | "endonym"
      >;
      coveredTranslationLanguages?: Array<"en" | "ru">;
      knowledge: any;
      ownerReadingKey: string;
      pendingOccurrenceValency?: boolean;
      sourceLemmaKey?: string;
      status: "Partial" | "Full";
      updatedAt: number;
      _id: Id<"accumulatedKnowledge">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "checkedRelationKinds"
      | "coveredTranslationLanguages"
      | "knowledge"
      | "ownerReadingKey"
      | "pendingOccurrenceValency"
      | "sourceLemmaKey"
      | "status"
      | "updatedAt";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_owner_reading_key: ["ownerReadingKey", "_creationTime"];
      by_source_lemma_key: ["sourceLemmaKey", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  attestations: {
    document: {
      articleEvidence?:
        | null
        | { kind: "Owned"; member: number }
        | {
            article:
              | {
                  attested: string;
                  orthography: "Standard" | "Typo" | "Shorthand";
                }
              | {
                  attested: string;
                  component: number;
                  fusion: {
                    components: Array<{ span: string; surface: string }>;
                    spelling: string;
                  };
                  orthography: "Fused";
                };
            kind: "Shared";
          }
        | {
            component: number;
            fusion: {
              components: Array<{ span: string; surface: string }>;
              spelling: string;
            };
            kind: "Hidden";
          };
      auxiliaryEvidence?: Array<{
        canonicalForm: string;
        emojiDescription: string;
      }>;
      expletiveEvidence?: any;
      readingId: Id<"readings">;
      realizationCoverage: "Full" | "Partial";
      realizedValencyPattern?: any;
      surfaceId: Id<"surfaces">;
      valencyEvidence?: any;
      _id: Id<"attestations">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "articleEvidence"
      | "articleEvidence.article"
      | "articleEvidence.article.attested"
      | "articleEvidence.article.component"
      | "articleEvidence.article.fusion"
      | "articleEvidence.article.fusion.components"
      | "articleEvidence.article.fusion.spelling"
      | "articleEvidence.article.orthography"
      | "articleEvidence.component"
      | "articleEvidence.fusion"
      | "articleEvidence.fusion.components"
      | "articleEvidence.fusion.spelling"
      | "articleEvidence.kind"
      | "articleEvidence.member"
      | "auxiliaryEvidence"
      | "expletiveEvidence"
      | "readingId"
      | "realizationCoverage"
      | "realizedValencyPattern"
      | "surfaceId"
      | "valencyEvidence";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_reading_id: ["readingId", "_creationTime"];
      by_surface_id: ["surfaceId", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  authoredCatalogAlternatives: {
    document: {
      alternatives: Array<{
        canonicalForm: string;
        feature: "case" | "person" | "number" | "gender";
        readingJson: string;
        readingKey: string;
      }>;
      language: string;
      lemmaKey: string;
      _id: Id<"authoredCatalogAlternatives">;
      _creationTime: number;
    };
    fieldPaths:
      "_creationTime" | "_id" | "alternatives" | "language" | "lemmaKey";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_lemma_key: ["lemmaKey", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  authoredCatalogComponents: {
    document: {
      componentKey: string;
      language: string;
      readingJson: string;
      surfaceJson: string;
      _id: Id<"authoredCatalogComponents">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "componentKey"
      | "language"
      | "readingJson"
      | "surfaceJson";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_component_key: ["componentKey", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  authoredCatalogFusions: {
    document: {
      components: Array<string>;
      form: string;
      language: string;
      oneLiner: string;
      _id: Id<"authoredCatalogFusions">;
      _creationTime: number;
    };
    fieldPaths:
      "_creationTime" | "_id" | "components" | "form" | "language" | "oneLiner";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_language_form: ["language", "form", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  authoredCatalogGuideMorphemeBands: {
    document: {
      bandId: string;
      canonicalForm: string;
      catalogTier: "core" | "compound";
      certainty: "always" | "usually" | "split" | "inherits" | "conditional";
      conditionEn?: string;
      conditionRu?: string;
      filterPos?: string;
      filterSeparability?: "separable" | "inseparable";
      glossEn: string;
      glossRu: string;
      guideId: string;
      kind: string;
      labelEn?: string;
      labelRu?: string;
      language: string;
      morphemeKey: string;
      order: number;
      senseIndex: number;
      slotVisibility: "skeleton" | "earned";
      _id: Id<"authoredCatalogGuideMorphemeBands">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "bandId"
      | "canonicalForm"
      | "catalogTier"
      | "certainty"
      | "conditionEn"
      | "conditionRu"
      | "filterPos"
      | "filterSeparability"
      | "glossEn"
      | "glossRu"
      | "guideId"
      | "kind"
      | "labelEn"
      | "labelRu"
      | "language"
      | "morphemeKey"
      | "order"
      | "senseIndex"
      | "slotVisibility";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_guide_and_band: ["guideId", "bandId", "_creationTime"];
      by_guide_id: ["guideId", "_creationTime"];
      by_morpheme_key: ["morphemeKey", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  authoredCatalogGuides: {
    document: {
      guideId: string;
      guideJson: string;
      language: string;
      level?: string;
      scope: string;
      _id: Id<"authoredCatalogGuides">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "guideId"
      | "guideJson"
      | "language"
      | "level"
      | "scope";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_guide_id: ["guideId", "_creationTime"];
      by_language: ["language", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  authoredCatalogGuideTriggers: {
    document: {
      guideId: string;
      language: string;
      noteScopes: Array<"Reading" | "Surface" | "Attestation" | "Lemma">;
      priority?: number;
      surfaceOnFront?: boolean;
      triggerKey: string;
      whereJson?: string;
      _id: Id<"authoredCatalogGuideTriggers">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "guideId"
      | "language"
      | "noteScopes"
      | "priority"
      | "surfaceOnFront"
      | "triggerKey"
      | "whereJson";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_guide_id: ["guideId", "_creationTime"];
      by_trigger_key: ["triggerKey", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  authoredCatalogMeta: {
    document: {
      closedRoutes: Array<string>;
      contentHash: string;
      key: "catalog";
      syncedAt: number;
      _id: Id<"authoredCatalogMeta">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "closedRoutes"
      | "contentHash"
      | "key"
      | "syncedAt";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_key: ["key", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  authoredCatalogMorphemes: {
    document: {
      allomorphs?: Array<string>;
      canonicalForm: string;
      catalogTier?: "core" | "compound";
      coreFunctionEn: string;
      coreFunctionRu: string;
      entryJson?: string;
      examples: Array<string>;
      glossEn: string;
      glossRu: string;
      kind: string;
      language: string;
      morphemeKey: string;
      seeGuideId?: string;
      separability?: string;
      showFormations?: boolean;
      _id: Id<"authoredCatalogMorphemes">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "allomorphs"
      | "canonicalForm"
      | "catalogTier"
      | "coreFunctionEn"
      | "coreFunctionRu"
      | "entryJson"
      | "examples"
      | "glossEn"
      | "glossRu"
      | "kind"
      | "language"
      | "morphemeKey"
      | "seeGuideId"
      | "separability"
      | "showFormations";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_language: ["language", "_creationTime"];
      by_language_and_form: ["language", "canonicalForm", "_creationTime"];
      by_language_kind_form: [
        "language",
        "kind",
        "canonicalForm",
        "_creationTime",
      ];
      by_morpheme_key: ["morphemeKey", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  authoredCatalogReadings: {
    document: {
      functionalFacetsJson?: string;
      isArticle: boolean;
      knowledgeJson: string;
      language: string;
      lemmaJson: string;
      lemmaKey: string;
      readingJson: string;
      readingKey: string;
      seeGuideId?: string;
      shadowDescriptorKey?: string;
      usageTipJson?: string;
      _id: Id<"authoredCatalogReadings">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "functionalFacetsJson"
      | "isArticle"
      | "knowledgeJson"
      | "language"
      | "lemmaJson"
      | "lemmaKey"
      | "readingJson"
      | "readingKey"
      | "seeGuideId"
      | "shadowDescriptorKey"
      | "usageTipJson";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_language: ["language", "_creationTime"];
      by_reading_key: ["readingKey", "_creationTime"];
      by_shadow_descriptor: ["shadowDescriptorKey", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  authoredCatalogShorthands: {
    document: {
      expansions: Array<string>;
      form: string;
      kind: "Clitic" | "Abbreviation";
      language: string;
      normalizedForm: string;
      _id: Id<"authoredCatalogShorthands">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "expansions"
      | "form"
      | "kind"
      | "language"
      | "normalizedForm";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_language_form: ["language", "normalizedForm", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  breakdownTexts: {
    document: {
      constituentsKey: string;
      ownerReadingKey: string;
      pendingConstituentsKey?: string;
      scrollId: Id<"scrolls">;
      sentenceId: Id<"sentences">;
      syncRunNumber?: number;
      syncStartedAt?: number;
      updatedAt: number;
      _id: Id<"breakdownTexts">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "constituentsKey"
      | "ownerReadingKey"
      | "pendingConstituentsKey"
      | "scrollId"
      | "sentenceId"
      | "syncRunNumber"
      | "syncStartedAt"
      | "updatedAt";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_owner_reading_key: ["ownerReadingKey", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  catalogGrowthSignals: {
    document: {
      catalogMissJson: string;
      firstSeenAt: number;
      lastRequestId: string;
      lastSeenAt: number;
      occurrences: number;
      route: string;
      signalKey: string;
      stage: string;
      _id: Id<"catalogGrowthSignals">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "catalogMissJson"
      | "firstSeenAt"
      | "lastRequestId"
      | "lastSeenAt"
      | "occurrences"
      | "route"
      | "signalKey"
      | "stage";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_signal_key: ["signalKey", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  conceptAnnotations: {
    document: {
      guideId: string;
      text: string;
      updatedAt: number;
      visitorId: string;
      _id: Id<"conceptAnnotations">;
      _creationTime: number;
    };
    fieldPaths:
      "_creationTime" | "_id" | "guideId" | "text" | "updatedAt" | "visitorId";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_visitor_id: ["visitorId", "_creationTime"];
      by_visitor_id_and_guide_id: ["visitorId", "guideId", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  contrastExplanations: {
    document: {
      cacheKey: string;
      createdAt: number;
      explanationLanguage: "en" | "ru";
      knowledgeFingerprint: string;
      language: string;
      readingKeys: Array<string>;
      resultJson: string;
      updatedAt: number;
      _id: Id<"contrastExplanations">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "cacheKey"
      | "createdAt"
      | "explanationLanguage"
      | "knowledgeFingerprint"
      | "language"
      | "readingKeys"
      | "resultJson"
      | "updatedAt";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_cache_key: ["cacheKey", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  definitionTexts: {
    document: {
      definition?: string;
      failureMessage?: string;
      interruptedRuns?: number;
      materializedDefinition?: string;
      ownerReadingKey: string;
      runNumber?: number;
      scrollId?: Id<"scrolls">;
      sentenceId?: Id<"sentences">;
      state: "Scheduled" | "Running" | "Ready" | "Failed";
      updatedAt: number;
      _id: Id<"definitionTexts">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "definition"
      | "failureMessage"
      | "interruptedRuns"
      | "materializedDefinition"
      | "ownerReadingKey"
      | "runNumber"
      | "scrollId"
      | "sentenceId"
      | "state"
      | "updatedAt";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_owner_reading_key: ["ownerReadingKey", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  dictionaryLemmas: {
    document: {
      lemmaId: Id<"lemmas">;
      _id: Id<"dictionaryLemmas">;
      _creationTime: number;
    };
    fieldPaths: "_creationTime" | "_id" | "lemmaId";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_lemma_id: ["lemmaId", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  explanationDemandSignals: {
    document: {
      canonicalForm?: string;
      createdAt: number;
      explanationLanguage: "en" | "ru";
      hitGuideId?: string;
      language: string;
      routeKey?: string;
      surfacePattern: string;
      _id: Id<"explanationDemandSignals">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "canonicalForm"
      | "createdAt"
      | "explanationLanguage"
      | "hitGuideId"
      | "language"
      | "routeKey"
      | "surfacePattern";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_language_and_created_at: ["language", "createdAt", "_creationTime"];
      by_language_and_surface_pattern: [
        "language",
        "surfacePattern",
        "_creationTime",
      ];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  folios: {
    document: {
      end: number;
      run?: number;
      scrollId: Id<"scrolls">;
      start: number;
      state?: "Processing" | "Processed" | "Failed";
      updatedAt?: number;
      _id: Id<"folios">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "end"
      | "run"
      | "scrollId"
      | "start"
      | "state"
      | "updatedAt";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_scroll_id_and_start: ["scrollId", "start", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  generatedRelationProposals: {
    document: {
      attemptKey: string;
      contextAttestationId?: Id<"attestations">;
      createdAt: number;
      fingerprints: {
        evaluator: string;
        model: string;
        policy: string;
        prompt: string;
        schema: string;
      };
      outcome: "PendingShadow" | "DirectMatch" | "PublicationFailed";
      proposalKey: string;
      relation:
        | "synonym"
        | "nearSynonym"
        | "antonym"
        | "nearAntonym"
        | "converse"
        | "causativeOf"
        | "passiveOf"
        | "hypernym"
        | "holonym"
        | "endonym";
      reviewNote?: string;
      reviewStatus: "NotSampled" | "Pending" | "Accepted" | "Rejected";
      reviewedAt?: number;
      reviewedBy?: string;
      runNumber: number;
      sourceReadingId: Id<"readings">;
      sourceReadingKey: string;
      targetShadow: {
        canonicalForm: string;
        family: "Lexeme" | "Locution" | "Saying" | "Foreign" | "Morpheme";
        kind: string;
        language: "de" | "nl";
      };
      updatedAt: number;
      verdictArtifactPath: string;
      _id: Id<"generatedRelationProposals">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "attemptKey"
      | "contextAttestationId"
      | "createdAt"
      | "fingerprints"
      | "fingerprints.evaluator"
      | "fingerprints.model"
      | "fingerprints.policy"
      | "fingerprints.prompt"
      | "fingerprints.schema"
      | "outcome"
      | "proposalKey"
      | "relation"
      | "reviewedAt"
      | "reviewedBy"
      | "reviewNote"
      | "reviewStatus"
      | "runNumber"
      | "sourceReadingId"
      | "sourceReadingKey"
      | "targetShadow"
      | "targetShadow.canonicalForm"
      | "targetShadow.family"
      | "targetShadow.kind"
      | "targetShadow.language"
      | "updatedAt"
      | "verdictArtifactPath";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_attempt_key_and_run_number: [
        "attemptKey",
        "runNumber",
        "_creationTime",
      ];
      by_proposal_key: ["proposalKey", "_creationTime"];
      by_review_status_and_updated_at: [
        "reviewStatus",
        "updatedAt",
        "_creationTime",
      ];
      by_source_reading_id: ["sourceReadingId", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  generatedRelationRuns: {
    document: {
      attemptKey: string;
      contextAttestationId?: Id<"attestations">;
      createdAt: number;
      directMatches: number;
      fingerprints: {
        evaluator: string;
        model: string;
        policy: string;
        prompt: string;
        schema: string;
      };
      generatedTargets: number;
      nulls: number;
      pendingShadows: number;
      publicationFailures: number;
      rejectedOutputs: number;
      relation:
        | "synonym"
        | "nearSynonym"
        | "antonym"
        | "nearAntonym"
        | "converse"
        | "causativeOf"
        | "passiveOf"
        | "hypernym"
        | "holonym"
        | "endonym";
      runKey: string;
      runNumber: number;
      sourceReadingId: Id<"readings">;
      sourceReadingKey: string;
      updatedAt: number;
      verdictArtifactPath: string | null;
      _id: Id<"generatedRelationRuns">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "attemptKey"
      | "contextAttestationId"
      | "createdAt"
      | "directMatches"
      | "fingerprints"
      | "fingerprints.evaluator"
      | "fingerprints.model"
      | "fingerprints.policy"
      | "fingerprints.prompt"
      | "fingerprints.schema"
      | "generatedTargets"
      | "nulls"
      | "pendingShadows"
      | "publicationFailures"
      | "rejectedOutputs"
      | "relation"
      | "runKey"
      | "runNumber"
      | "sourceReadingId"
      | "sourceReadingKey"
      | "updatedAt"
      | "verdictArtifactPath";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_relation_and_created_at: ["relation", "createdAt", "_creationTime"];
      by_run_key: ["runKey", "_creationTime"];
      by_source_reading_id: ["sourceReadingId", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  governmentEdges: {
    document: {
      clauseForm?: string;
      facetKey: string;
      facetKind:
        "PrepositionCase" | "Preposition" | "Case" | "Reflexive" | "Clause";
      governedCase?: string;
      label: string;
      language: string;
      ownerCanonicalForm: string;
      ownerKind: string;
      ownerLemmaKey: string;
      ownerReadingKey: string;
      patternCount: number;
      prepositionForm?: string;
      _id: Id<"governmentEdges">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "clauseForm"
      | "facetKey"
      | "facetKind"
      | "governedCase"
      | "label"
      | "language"
      | "ownerCanonicalForm"
      | "ownerKind"
      | "ownerLemmaKey"
      | "ownerReadingKey"
      | "patternCount"
      | "prepositionForm";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_language: ["language", "_creationTime"];
      by_language_and_facet_key: ["language", "facetKey", "_creationTime"];
      by_owner_lemma_key: ["ownerLemmaKey", "_creationTime"];
      by_owner_reading_key: ["ownerReadingKey", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  inspectionClicks: {
    document: {
      definitionTextState?: string;
      finishedAt?: number;
      knowledgeState?: string;
      requestId: string;
      resolutionState?: string;
      selectedSegment: string;
      selectionKind:
        | "Available"
        | "Resolving"
        | "Analysis"
        | "PronounExplanation"
        | "FolioProcessing"
        | "SelectionTranslation"
        | "SelectionContext";
      sentence: string;
      sentenceId?: Id<"sentences">;
      startedAt: number;
      visitorId: string;
      _id: Id<"inspectionClicks">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "definitionTextState"
      | "finishedAt"
      | "knowledgeState"
      | "requestId"
      | "resolutionState"
      | "selectedSegment"
      | "selectionKind"
      | "sentence"
      | "sentenceId"
      | "startedAt"
      | "visitorId";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_request_id: ["requestId", "_creationTime"];
      by_visitor_id_and_started_at: ["visitorId", "startedAt", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  inspectionPayloads: {
    document: {
      part: number;
      stepId: Id<"inspectionSteps">;
      text: string;
      _id: Id<"inspectionPayloads">;
      _creationTime: number;
    };
    fieldPaths: "_creationTime" | "_id" | "part" | "stepId" | "text";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_step_id_and_part: ["stepId", "part", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  inspectionSteps: {
    document: {
      durationMs: number;
      id: string;
      kind: "Code" | "LLM" | "TypeSafe";
      name: string;
      owner: string;
      parentId?: string;
      requestId: string;
      startedAt: number;
      status: "Success" | "Partial" | "Failure" | "Interrupted";
      timing?: "Unmeasured";
      _id: Id<"inspectionSteps">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "durationMs"
      | "id"
      | "kind"
      | "name"
      | "owner"
      | "parentId"
      | "requestId"
      | "startedAt"
      | "status"
      | "timing";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_request_id_and_id: ["requestId", "id", "_creationTime"];
      by_request_id_and_started_at: ["requestId", "startedAt", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  intakeRuns: {
    document: {
      createdAt: number;
      durationMs: number;
      failureTag?: string;
      jev: {
        calls: number;
        failed: number;
        inputTokens: number;
        maxDurationMs: number;
        outputTokens: number;
        totalDurationMs: number;
      };
      outcome: "Accepted" | "Failed";
      runId: string;
      scrollId?: Id<"scrolls">;
      sentenceCount: number;
      sentences: Array<{
        segmentation: "Segmented" | "Failed" | "NotStarted" | "Plain";
      }>;
      submissionKey: string;
      _id: Id<"intakeRuns">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "createdAt"
      | "durationMs"
      | "failureTag"
      | "jev"
      | "jev.calls"
      | "jev.failed"
      | "jev.inputTokens"
      | "jev.maxDurationMs"
      | "jev.outputTokens"
      | "jev.totalDurationMs"
      | "outcome"
      | "runId"
      | "scrollId"
      | "sentenceCount"
      | "sentences"
      | "submissionKey";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_run_id: ["runId", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  knowledgeChanges: {
    document: {
      change: any;
      createdAt: number;
      knowledgeChangeKey: string;
      ownerReadingKey: string;
      _id: Id<"knowledgeChanges">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "change"
      | "createdAt"
      | "knowledgeChangeKey"
      | "ownerReadingKey";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_knowledge_change_key: ["knowledgeChangeKey", "_creationTime"];
      by_owner_reading_key: ["ownerReadingKey", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  knowledgeGenerationAttempts: {
    document: {
      attemptKey: string;
      attestationId?: Id<"attestations">;
      contextHint?: string;
      createdAt: number;
      failureCode?: string;
      failureMessage?: string;
      ownerReadingKey: string;
      publicationSequence?: number;
      readingId: Id<"readings">;
      runNumber?: number;
      state:
        | "Waiting"
        | "Scheduled"
        | "Running"
        | "Failed"
        | "Committed"
        | "LostRace";
      translationLanguages?: Array<"en" | "ru">;
      updatedAt: number;
      visitorId: string;
      _id: Id<"knowledgeGenerationAttempts">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "attemptKey"
      | "attestationId"
      | "contextHint"
      | "createdAt"
      | "failureCode"
      | "failureMessage"
      | "ownerReadingKey"
      | "publicationSequence"
      | "readingId"
      | "runNumber"
      | "state"
      | "translationLanguages"
      | "updatedAt"
      | "visitorId";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_attempt_key: ["attemptKey", "_creationTime"];
      by_owner_reading_key_and_state_and_updated_at: [
        "ownerReadingKey",
        "state",
        "updatedAt",
        "_creationTime",
      ];
      by_owner_reading_key_and_updated_at: [
        "ownerReadingKey",
        "updatedAt",
        "_creationTime",
      ];
      by_visitor_id: ["visitorId", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  knowledgeProductionRuns: {
    document: {
      attemptKey: string;
      createdAt: number;
      evidence: {
        failures: Array<{
          aspect: string;
          candidate?: string;
          code: string;
          leaf?: string;
          message: string;
        }>;
        operationTraces: Array<string>;
        request: any;
      };
      outcome: "Success" | "Partial" | "Failure" | "Interrupted";
      runNumber: number;
      _id: Id<"knowledgeProductionRuns">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "attemptKey"
      | "createdAt"
      | "evidence"
      | "evidence.failures"
      | "evidence.operationTraces"
      | "evidence.request"
      | "outcome"
      | "runNumber";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_attempt_key_and_run: ["attemptKey", "runNumber", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  knowledgeSettings: {
    document: {
      settings: {
        definition: boolean;
        explanationLanguage?: "en" | "ru";
        semanticRelations: Record<string, boolean>;
        transcription: boolean;
        translations: { en: boolean; ru: boolean };
      };
      updatedAt: number;
      visitorId: string;
      _id: Id<"knowledgeSettings">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "settings"
      | "settings.definition"
      | "settings.explanationLanguage"
      | "settings.semanticRelations"
      | `settings.semanticRelations.${string}`
      | "settings.transcription"
      | "settings.translations"
      | "settings.translations.en"
      | "settings.translations.ru"
      | "updatedAt"
      | "visitorId";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_visitor_id: ["visitorId", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  lemmas: {
    document: {
      canonicalForm: string;
      coreFeatures: any;
      family: "Lexeme" | "Locution" | "Saying" | "Foreign" | "Morpheme";
      foldedCanonicalForm: string;
      kind:
        | "ADJ"
        | "ADP"
        | "ADV"
        | "AUX"
        | "CCONJ"
        | "DET"
        | "INTJ"
        | "NOUN"
        | "NUM"
        | "PART"
        | "PRON"
        | "PROPN"
        | "PUNCT"
        | "SCONJ"
        | "SYM"
        | "VERB"
        | "Circumfix"
        | "Duplifix"
        | "Infix"
        | "Interfix"
        | "Prefix"
        | "Root"
        | "Suffix"
        | "Suffixoid"
        | "Transfix"
        | "Ending"
        | "Saying"
        | "Foreign";
      language: "de" | "en" | "he" | "nl";
      lemmaKey: string;
      syncretic?: Array<string>;
      syncretized?: Array<{
        canonicalForm: string;
        coreFeatures: Record<
          string,
          null | string | Array<string> | { mixed: Array<string> }
        >;
        family: string;
        kind: string;
        language: "de" | "en" | "he" | "nl";
        unitKind: "Lemma";
      }>;
      _id: Id<"lemmas">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "canonicalForm"
      | "coreFeatures"
      | "family"
      | "foldedCanonicalForm"
      | "kind"
      | "language"
      | "lemmaKey"
      | "syncretic"
      | "syncretized";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_lemma_key: ["lemmaKey", "_creationTime"];
      by_shadow_descriptor: [
        "language",
        "foldedCanonicalForm",
        "family",
        "kind",
        "_creationTime",
      ];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  lunaAheadAnswers: {
    document: {
      batchId: Id<"lunaAheadBatches">;
      body: string;
      openAIBatchId?: string;
      requestKey: string;
      _id: Id<"lunaAheadAnswers">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "batchId"
      | "body"
      | "openAIBatchId"
      | "requestKey";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_request_key: ["requestKey", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  lunaAheadBatches: {
    document: {
      answerCount?: number;
      failedCount?: number;
      failure?: string;
      folioId?: Id<"folios">;
      openAIBatchId?: string;
      polls: number;
      requestCount: number;
      scrollId: Id<"scrolls">;
      settledAt?: number;
      stageCounts: Record<string, number>;
      state: "Submitted" | "Completed" | "Failed" | "Expired" | "Cancelled";
      submittedAt: number;
      tokens?: { cachedInput: number; input: number; output: number };
      unitCount: number;
      _id: Id<"lunaAheadBatches">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "answerCount"
      | "failedCount"
      | "failure"
      | "folioId"
      | "openAIBatchId"
      | "polls"
      | "requestCount"
      | "scrollId"
      | "settledAt"
      | "stageCounts"
      | `stageCounts.${string}`
      | "state"
      | "submittedAt"
      | "tokens"
      | "tokens.cachedInput"
      | "tokens.input"
      | "tokens.output"
      | "unitCount";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  ownedSurfaces: {
    document: {
      record: any;
      surfaceId: Id<"surfaces">;
      _id: Id<"ownedSurfaces">;
      _creationTime: number;
    };
    fieldPaths: "_creationTime" | "_id" | "record" | "surfaceId";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_surface_id: ["surfaceId", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  pendingSemanticRelations: {
    document: {
      locatorKey: string;
      record: any;
      shadowId: Id<"shadows">;
      sourceReadingKey: string;
      targetFoldedCanonicalForm: string;
      _id: Id<"pendingSemanticRelations">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "locatorKey"
      | "record"
      | "shadowId"
      | "sourceReadingKey"
      | "targetFoldedCanonicalForm";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_locator_key: ["locatorKey", "_creationTime"];
      by_shadow_id: ["shadowId", "_creationTime"];
      by_source_reading_key: ["sourceReadingKey", "_creationTime"];
      by_target_folded_canonical_form: [
        "targetFoldedCanonicalForm",
        "_creationTime",
      ];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  personalAnnotations: {
    document: {
      readingId: Id<"readings">;
      text: string;
      updatedAt: number;
      visitorId: string;
      _id: Id<"personalAnnotations">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "readingId"
      | "text"
      | "updatedAt"
      | "visitorId";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_reading_id: ["readingId", "_creationTime"];
      by_visitor_id_and_reading_id: ["visitorId", "readingId", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  pronounExplanations: {
    document: {
      pronoun: Array<number>;
      pronounKey: string;
      scrollId: Id<"scrolls">;
      sentenceId: Id<"sentences">;
      state:
        | { kind: "Pending"; run: number; startedAt: number }
        | {
            antecedents: Array<{
              segments: Array<number>;
              sentenceId: Id<"sentences">;
            }>;
            kind: "Resolved";
          }
        | { kind: "Failed"; message: string; run: number };
      _id: Id<"pronounExplanations">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "pronoun"
      | "pronounKey"
      | "scrollId"
      | "sentenceId"
      | "state"
      | "state.antecedents"
      | "state.kind"
      | "state.message"
      | "state.run"
      | "state.startedAt";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_scroll_id: ["scrollId", "_creationTime"];
      by_sentence_id_and_pronoun_key: [
        "sentenceId",
        "pronounKey",
        "_creationTime",
      ];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  readingEntries: {
    document: {
      readingId: Id<"readings">;
      record: any;
      _id: Id<"readingEntries">;
      _creationTime: number;
    };
    fieldPaths: "_creationTime" | "_id" | "readingId" | "record";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_reading_id: ["readingId", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  readingFamilyKindLayouts: {
    document: {
      family: string;
      hidden: Array<
        | "Translations"
        | "Definition"
        | "Breakdown"
        | "Guide"
        | "Relations"
        | "Valency"
        | "PersonalAnnotation"
      >;
      kind: string;
      order: Array<
        | "Translations"
        | "Definition"
        | "Breakdown"
        | "Guide"
        | "Relations"
        | "Valency"
        | "PersonalAnnotation"
      >;
      targetLanguage: "de" | "nl";
      updatedAt: number;
      visitorId: string;
      _id: Id<"readingFamilyKindLayouts">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "family"
      | "hidden"
      | "kind"
      | "order"
      | "targetLanguage"
      | "updatedAt"
      | "visitorId";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_visitor_id_and_target_language_and_family_and_kind: [
        "visitorId",
        "targetLanguage",
        "family",
        "kind",
        "_creationTime",
      ];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  readingLanguageLayouts: {
    document: {
      hidden: Array<
        | "Translations"
        | "Definition"
        | "Breakdown"
        | "Guide"
        | "Relations"
        | "Valency"
        | "PersonalAnnotation"
      >;
      order: Array<
        | "Translations"
        | "Definition"
        | "Breakdown"
        | "Guide"
        | "Relations"
        | "Valency"
        | "PersonalAnnotation"
      >;
      targetLanguage: "de" | "nl";
      updatedAt: number;
      visitorId: string;
      _id: Id<"readingLanguageLayouts">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "hidden"
      | "order"
      | "targetLanguage"
      | "updatedAt"
      | "visitorId";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_visitor_id_and_target_language: [
        "visitorId",
        "targetLanguage",
        "_creationTime",
      ];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  readings: {
    document: {
      emojiDescription?: string;
      lemmaId: Id<"lemmas">;
      readingKey: string;
      _id: Id<"readings">;
      _creationTime: number;
    };
    fieldPaths:
      "_creationTime" | "_id" | "emojiDescription" | "lemmaId" | "readingKey";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_lemma_id: ["lemmaId", "_creationTime"];
      by_reading_key: ["readingKey", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  relationPublicationControls: {
    document: {
      key: "global";
      reason: string;
      rollbackStopped: boolean;
      updatedAt: number;
      _id: Id<"relationPublicationControls">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "key"
      | "reason"
      | "rollbackStopped"
      | "updatedAt";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_key: ["key", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  resolutionRuns: {
    document: {
      diagnosticId?: string;
      errorFingerprint?: string;
      errorName?: string;
      expiresAt: number;
      failure?: {
        attempts: number;
        category:
          | "Network"
          | "RateLimited"
          | "ProviderUnavailable"
          | "RequestRejected"
          | "InvalidOutput"
          | "Refusal"
          | "BudgetExhausted";
        providerCode?: string;
        providerRequestId?: string;
        retryAfterMs?: number;
        retryable: boolean;
        status?: number;
      };
      failureCode?:
        | "Network"
        | "RateLimited"
        | "ProviderUnavailable"
        | "RequestRejected"
        | "InvalidOutput"
        | "Refusal"
        | "BudgetExhausted"
        | "CatalogMiss"
        | "DictionaryConflict"
        | "MembershipConflict"
        | "Internal";
      finishedAt?: number;
      generationEvents?: Array<
        | {
            kind: "TraceRecorded";
            phase: "Route" | "Grammar" | "Reading" | "Commit";
            requestId: string;
            runToken: string;
            traceJson: string;
          }
        | {
            attempt: number;
            kind: "AttemptStarted";
            model: string;
            phase: "Route" | "Grammar" | "Reading" | "Commit";
            requestId: string;
            runToken: string;
          }
        | {
            failure: {
              attempts: number;
              category:
                | "Network"
                | "RateLimited"
                | "ProviderUnavailable"
                | "RequestRejected"
                | "InvalidOutput"
                | "Refusal"
                | "BudgetExhausted";
              providerCode?: string;
              providerRequestId?: string;
              retryAfterMs?: number;
              retryable: boolean;
              status?: number;
            };
            kind: "AttemptFailed";
            phase: "Route" | "Grammar" | "Reading" | "Commit";
            requestId: string;
            runToken: string;
          }
        | {
            attempt: number;
            delayMs: number;
            kind: "RetryScheduled";
            phase: "Route" | "Grammar" | "Reading" | "Commit";
            requestId: string;
            runToken: string;
          }
        | {
            attempt: number;
            kind: "Succeeded";
            latencyMs: number;
            phase: "Route" | "Grammar" | "Reading" | "Commit";
            providerRequestId?: string;
            requestId: string;
            runToken: string;
          }
      >;
      phase: "Route" | "Grammar" | "Reading" | "Commit";
      requestId: string;
      runNumber: number;
      runToken: string;
      startedAt: number;
      state: "Running" | "Failed" | "Succeeded";
      _id: Id<"resolutionRuns">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "diagnosticId"
      | "errorFingerprint"
      | "errorName"
      | "expiresAt"
      | "failure"
      | "failure.attempts"
      | "failure.category"
      | "failure.providerCode"
      | "failure.providerRequestId"
      | "failure.retryable"
      | "failure.retryAfterMs"
      | "failure.status"
      | "failureCode"
      | "finishedAt"
      | "generationEvents"
      | "phase"
      | "requestId"
      | "runNumber"
      | "runToken"
      | "startedAt"
      | "state";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_expires_at: ["expiresAt", "_creationTime"];
      by_request_id_and_run_token: ["requestId", "runToken", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  resolutionSessions: {
    document: {
      attestationId?: Id<"attestations">;
      createdAt: number;
      diagnosticId?: string;
      failureCode?:
        | "Network"
        | "RateLimited"
        | "ProviderUnavailable"
        | "RequestRejected"
        | "InvalidOutput"
        | "Refusal"
        | "BudgetExhausted"
        | "CatalogMiss"
        | "DictionaryConflict"
        | "MembershipConflict"
        | "Internal";
      failureMessage?: string;
      grammar?: {
        canonicalForm: string;
        coreFeatures: Record<
          string,
          null | string | Array<string> | { mixed: Array<string> }
        >;
        family: string;
        grundform: boolean | null;
        kind: string;
        members: Array<
          | { attested: string; orthography: "Standard" | "Typo" | "Shorthand" }
          | {
              attested: string;
              component: number;
              fusion: {
                components: Array<{ span: string; surface: string }>;
                spelling: string;
              };
              orthography: "Fused";
            }
        >;
        normalizedSurface: string;
        realizationCoverage: "Full" | "Partial";
        spelling:
          | { kind: "Canonical" }
          | {
              kind: "Variant";
              variantTags: Array<
                "Licensed" | "Historical" | "Regional" | "Expressive"
              >;
            };
        valencyMembers: Array<number>;
      };
      grammaticalCheckpoint?: {
        attestation: {
          articleEvidence?:
            | null
            | { kind: "Owned"; member: number }
            | {
                article:
                  | {
                      attested: string;
                      orthography: "Standard" | "Typo" | "Shorthand";
                    }
                  | {
                      attested: string;
                      component: number;
                      fusion: {
                        components: Array<{ span: string; surface: string }>;
                        spelling: string;
                      };
                      orthography: "Fused";
                    };
                kind: "Shared";
              }
            | {
                component: number;
                fusion: {
                  components: Array<{ span: string; surface: string }>;
                  spelling: string;
                };
                kind: "Hidden";
              };
          auxiliaryEvidence?: Array<{
            canonicalForm: string;
            emojiDescription: string;
          }>;
          expletiveEvidence?: any;
          members: Array<
            | {
                attested: string;
                orthography: "Standard" | "Typo" | "Shorthand";
              }
            | {
                attested: string;
                component: number;
                fusion: {
                  components: Array<{ span: string; surface: string }>;
                  spelling: string;
                };
                orthography: "Fused";
              }
          >;
          realizationCoverage: "Full" | "Partial";
          surface: {
            articleReference?: any;
            inflectionalFeatures?: null | Record<
              string,
              null | string | Array<string> | { mixed: Array<string> }
            >;
            language: "de" | "en" | "he" | "nl";
            lemma: {
              canonicalForm: string;
              coreFeatures: Record<
                string,
                null | string | Array<string> | { mixed: Array<string> }
              >;
              family: string;
              kind: string;
              language: "de" | "en" | "he" | "nl";
              syncretic?: Array<string>;
              syncretized?: Array<{
                canonicalForm: string;
                coreFeatures: Record<
                  string,
                  null | string | Array<string> | { mixed: Array<string> }
                >;
                family: string;
                kind: string;
                language: "de" | "en" | "he" | "nl";
                unitKind: "Lemma";
              }>;
              unitKind: "Lemma";
            };
            normalizedSurface: string;
            spelling:
              | { kind: "Canonical" }
              | {
                  kind: "Variant";
                  variantTags: Array<
                    "Licensed" | "Historical" | "Regional" | "Expressive"
                  >;
                };
            surfaceFeatures: null | Record<
              string,
              null | string | Array<string> | { mixed: Array<string> }
            >;
            syncretic?: Array<string>;
            syncretized?: Array<{
              inflectionalFeatures?: null | Record<
                string,
                null | string | Array<string> | { mixed: Array<string> }
              >;
              language: "de" | "en" | "he" | "nl";
              lemma: {
                canonicalForm: string;
                coreFeatures: Record<
                  string,
                  null | string | Array<string> | { mixed: Array<string> }
                >;
                family: string;
                kind: string;
                language: "de" | "en" | "he" | "nl";
                syncretic?: Array<string>;
                syncretized?: Array<{
                  canonicalForm: string;
                  coreFeatures: Record<
                    string,
                    null | string | Array<string> | { mixed: Array<string> }
                  >;
                  family: string;
                  kind: string;
                  language: "de" | "en" | "he" | "nl";
                  unitKind: "Lemma";
                }>;
                unitKind: "Lemma";
              };
              normalizedSurface: string;
              spelling:
                | { kind: "Canonical" }
                | {
                    kind: "Variant";
                    variantTags: Array<
                      "Licensed" | "Historical" | "Regional" | "Expressive"
                    >;
                  };
              surfaceFeatures: null | Record<
                string,
                null | string | Array<string> | { mixed: Array<string> }
              >;
              unitKind: "Surface";
            }>;
            unitKind: "Surface";
          };
          unitKind: "Attestation";
          valencyEvidence?: any;
        };
        decision: "Resolved";
        encounter: {
          sentence: {
            id: string;
            language: "de" | "nl";
            segments: Array<{
              kind:
                "ResolvableText" | "OpaqueText" | "Whitespace" | "Punctuation";
              text: string;
            }>;
          };
          target: {
            family: string;
            kind: string;
            memberSegmentIndices: Array<number>;
          };
        };
        language: "de" | "nl";
      };
      judged?: {
        coreFeatures: Record<
          string,
          null | string | Array<string> | { mixed: Array<string> }
        >;
        members: Array<{
          orthography: "Standard" | "Typo" | "Fused" | "Shorthand";
        }>;
      };
      lifecycle:
        | {
            activity: "Scheduled" | "Running";
            progress:
              | "Starting"
              | "RouteAvailable"
              | "GrammarAvailable"
              | "ReadingAvailable"
              | "Committing";
            state: "Active";
          }
        | { outcome: "Complete"; progress: "Committing"; state: "Terminal" }
        | {
            outcome: "Unresolved";
            progress:
              | "Starting"
              | "RouteAvailable"
              | "GrammarAvailable"
              | "ReadingAvailable"
              | "Committing";
            state: "Terminal";
          }
        | {
            outcome: "PermanentFailure";
            progress:
              | "Starting"
              | "RouteAvailable"
              | "GrammarAvailable"
              | "ReadingAvailable"
              | "Committing";
            state: "Terminal";
          };
      reading?: {
        canonicalForm: string;
        emojiDescription?: string;
        family: string;
        kind: string;
      };
      readingCheckpoint?: {
        reading: {
          emojiDescription?: string;
          lemma: {
            canonicalForm: string;
            coreFeatures: Record<
              string,
              null | string | Array<string> | { mixed: Array<string> }
            >;
            family: string;
            kind: string;
            language: "de" | "en" | "he" | "nl";
            syncretic?: Array<string>;
            syncretized?: Array<{
              canonicalForm: string;
              coreFeatures: Record<
                string,
                null | string | Array<string> | { mixed: Array<string> }
              >;
              family: string;
              kind: string;
              language: "de" | "en" | "he" | "nl";
              unitKind: "Lemma";
            }>;
            unitKind: "Lemma";
          };
          unitKind: "Reading";
        };
        resolution: {
          candidates?: Array<string>;
          decision: "Reuse" | "New";
          emojiDescription?: string;
        };
      };
      readingId?: Id<"readings">;
      requestId: string;
      retryDeadlineAt?: number;
      runNumber?: number;
      runToken: string;
      segmentId: Id<"segments">;
      sentenceId: Id<"sentences">;
      updatedAt: number;
      visitorId: string;
      _id: Id<"resolutionSessions">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "attestationId"
      | "createdAt"
      | "diagnosticId"
      | "failureCode"
      | "failureMessage"
      | "grammar"
      | "grammar.canonicalForm"
      | "grammar.coreFeatures"
      | `grammar.coreFeatures.${string}`
      | "grammar.family"
      | "grammar.grundform"
      | "grammar.kind"
      | "grammar.members"
      | "grammar.normalizedSurface"
      | "grammar.realizationCoverage"
      | "grammar.spelling"
      | "grammar.spelling.kind"
      | "grammar.spelling.variantTags"
      | "grammar.valencyMembers"
      | "grammaticalCheckpoint"
      | "grammaticalCheckpoint.attestation"
      | "grammaticalCheckpoint.attestation.articleEvidence"
      | "grammaticalCheckpoint.attestation.articleEvidence.article"
      | "grammaticalCheckpoint.attestation.articleEvidence.article.attested"
      | "grammaticalCheckpoint.attestation.articleEvidence.article.component"
      | "grammaticalCheckpoint.attestation.articleEvidence.article.fusion"
      | "grammaticalCheckpoint.attestation.articleEvidence.article.fusion.components"
      | "grammaticalCheckpoint.attestation.articleEvidence.article.fusion.spelling"
      | "grammaticalCheckpoint.attestation.articleEvidence.article.orthography"
      | "grammaticalCheckpoint.attestation.articleEvidence.component"
      | "grammaticalCheckpoint.attestation.articleEvidence.fusion"
      | "grammaticalCheckpoint.attestation.articleEvidence.fusion.components"
      | "grammaticalCheckpoint.attestation.articleEvidence.fusion.spelling"
      | "grammaticalCheckpoint.attestation.articleEvidence.kind"
      | "grammaticalCheckpoint.attestation.articleEvidence.member"
      | "grammaticalCheckpoint.attestation.auxiliaryEvidence"
      | "grammaticalCheckpoint.attestation.expletiveEvidence"
      | "grammaticalCheckpoint.attestation.members"
      | "grammaticalCheckpoint.attestation.realizationCoverage"
      | "grammaticalCheckpoint.attestation.surface"
      | "grammaticalCheckpoint.attestation.surface.articleReference"
      | "grammaticalCheckpoint.attestation.surface.inflectionalFeatures"
      | `grammaticalCheckpoint.attestation.surface.inflectionalFeatures.${string}`
      | "grammaticalCheckpoint.attestation.surface.language"
      | "grammaticalCheckpoint.attestation.surface.lemma"
      | "grammaticalCheckpoint.attestation.surface.lemma.canonicalForm"
      | "grammaticalCheckpoint.attestation.surface.lemma.coreFeatures"
      | `grammaticalCheckpoint.attestation.surface.lemma.coreFeatures.${string}`
      | "grammaticalCheckpoint.attestation.surface.lemma.family"
      | "grammaticalCheckpoint.attestation.surface.lemma.kind"
      | "grammaticalCheckpoint.attestation.surface.lemma.language"
      | "grammaticalCheckpoint.attestation.surface.lemma.syncretic"
      | "grammaticalCheckpoint.attestation.surface.lemma.syncretized"
      | "grammaticalCheckpoint.attestation.surface.lemma.unitKind"
      | "grammaticalCheckpoint.attestation.surface.normalizedSurface"
      | "grammaticalCheckpoint.attestation.surface.spelling"
      | "grammaticalCheckpoint.attestation.surface.spelling.kind"
      | "grammaticalCheckpoint.attestation.surface.spelling.variantTags"
      | "grammaticalCheckpoint.attestation.surface.surfaceFeatures"
      | `grammaticalCheckpoint.attestation.surface.surfaceFeatures.${string}`
      | "grammaticalCheckpoint.attestation.surface.syncretic"
      | "grammaticalCheckpoint.attestation.surface.syncretized"
      | "grammaticalCheckpoint.attestation.surface.unitKind"
      | "grammaticalCheckpoint.attestation.unitKind"
      | "grammaticalCheckpoint.attestation.valencyEvidence"
      | "grammaticalCheckpoint.decision"
      | "grammaticalCheckpoint.encounter"
      | "grammaticalCheckpoint.encounter.sentence"
      | "grammaticalCheckpoint.encounter.sentence.id"
      | "grammaticalCheckpoint.encounter.sentence.language"
      | "grammaticalCheckpoint.encounter.sentence.segments"
      | "grammaticalCheckpoint.encounter.target"
      | "grammaticalCheckpoint.encounter.target.family"
      | "grammaticalCheckpoint.encounter.target.kind"
      | "grammaticalCheckpoint.encounter.target.memberSegmentIndices"
      | "grammaticalCheckpoint.language"
      | "judged"
      | "judged.coreFeatures"
      | `judged.coreFeatures.${string}`
      | "judged.members"
      | "lifecycle"
      | "lifecycle.activity"
      | "lifecycle.outcome"
      | "lifecycle.progress"
      | "lifecycle.state"
      | "reading"
      | "reading.canonicalForm"
      | "reading.emojiDescription"
      | "reading.family"
      | "reading.kind"
      | "readingCheckpoint"
      | "readingCheckpoint.reading"
      | "readingCheckpoint.reading.emojiDescription"
      | "readingCheckpoint.reading.lemma"
      | "readingCheckpoint.reading.lemma.canonicalForm"
      | "readingCheckpoint.reading.lemma.coreFeatures"
      | `readingCheckpoint.reading.lemma.coreFeatures.${string}`
      | "readingCheckpoint.reading.lemma.family"
      | "readingCheckpoint.reading.lemma.kind"
      | "readingCheckpoint.reading.lemma.language"
      | "readingCheckpoint.reading.lemma.syncretic"
      | "readingCheckpoint.reading.lemma.syncretized"
      | "readingCheckpoint.reading.lemma.unitKind"
      | "readingCheckpoint.reading.unitKind"
      | "readingCheckpoint.resolution"
      | "readingCheckpoint.resolution.candidates"
      | "readingCheckpoint.resolution.decision"
      | "readingCheckpoint.resolution.emojiDescription"
      | "readingId"
      | "requestId"
      | "retryDeadlineAt"
      | "runNumber"
      | "runToken"
      | "segmentId"
      | "sentenceId"
      | "updatedAt"
      | "visitorId";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_lifecycle_state_and_updated_at: [
        "lifecycle.state",
        "updatedAt",
        "_creationTime",
      ];
      by_request_id: ["requestId", "_creationTime"];
      by_sentence_id: ["sentenceId", "_creationTime"];
      by_visitor_id_and_segment_id: ["visitorId", "segmentId", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  scrollPayloads: {
    document: {
      extractedText: any;
      scrollId: Id<"scrolls">;
      _id: Id<"scrollPayloads">;
      _creationTime: number;
    };
    fieldPaths: "_creationTime" | "_id" | "extractedText" | "scrollId";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_scroll_id: ["scrollId", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  scrollProgress: {
    document: {
      position: number;
      scrollId: Id<"scrolls">;
      status: "InProgress" | "Done";
      visitorId: string;
      _id: Id<"scrollProgress">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "position"
      | "scrollId"
      | "status"
      | "visitorId";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_visitor_id_and_scroll_id: ["visitorId", "scrollId", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  scrolls: {
    document: {
      extractedText?: any;
      language?: "de" | "en" | "he" | "nl";
      link?: { originalId: Id<"_storage">; url: string };
      media?: {
        captionTrack?: string;
        channelTitle?: string;
        durationMs?: number;
        kind: "youtube";
        partEndMs?: number;
        partStartMs?: number;
        videoId: string;
      };
      origin?:
        | { kind: "Definition"; readingKey: string }
        | { kind: "Breakdown"; readingKey: string };
      owner?: string;
      placement?: { order: number; sectionId: Id<"sections"> };
      sceneBreaks?: Array<number>;
      sourceText: string;
      submissionKey: string;
      title?: string;
      _id: Id<"scrolls">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "extractedText"
      | "language"
      | "link"
      | "link.originalId"
      | "link.url"
      | "media"
      | "media.captionTrack"
      | "media.channelTitle"
      | "media.durationMs"
      | "media.kind"
      | "media.partEndMs"
      | "media.partStartMs"
      | "media.videoId"
      | "origin"
      | "origin.kind"
      | "origin.readingKey"
      | "owner"
      | "placement"
      | "placement.order"
      | "placement.sectionId"
      | "sceneBreaks"
      | "sourceText"
      | "submissionKey"
      | "title";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_origin_kind_and_placement_and_owner: [
        "origin.kind",
        "placement.sectionId",
        "owner",
        "_creationTime",
      ];
      by_placement: ["placement.sectionId", "placement.order", "_creationTime"];
      by_submission_key: ["submissionKey", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  sectionProgress: {
    document: {
      doneScrolls: number;
      lastScrollId: Id<"scrolls">;
      sectionId: Id<"sections">;
      visitorId: string;
      _id: Id<"sectionProgress">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "doneScrolls"
      | "lastScrollId"
      | "sectionId"
      | "visitorId";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_visitor_id_and_section_id: ["visitorId", "sectionId", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  sections: {
    document: {
      language?: "de" | "en" | "he" | "nl";
      media?: {
        captionTrack?: string;
        channelTitle?: string;
        durationMs?: number;
        kind: "youtube";
        videoId: string;
      };
      originalId?: Id<"_storage">;
      owner?: string;
      placement?: { order: number; sectionId: Id<"sections"> };
      scrollCount: number;
      submissionKey?: string;
      title: string;
      _id: Id<"sections">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "language"
      | "media"
      | "media.captionTrack"
      | "media.channelTitle"
      | "media.durationMs"
      | "media.kind"
      | "media.videoId"
      | "originalId"
      | "owner"
      | "placement"
      | "placement.order"
      | "placement.sectionId"
      | "scrollCount"
      | "submissionKey"
      | "title";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_placement: ["placement.sectionId", "placement.order", "_creationTime"];
      by_placement_and_owner: ["placement.sectionId", "owner", "_creationTime"];
      by_submission_key: ["submissionKey", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  segments: {
    document: {
      attestationMembership?: {
        attestationId: Id<"attestations">;
        component?: number;
        fusion?: {
          components: Array<{ span: string; surface: string }>;
          spelling: string;
        };
        orthography: "Standard" | "Typo" | "Fused" | "Shorthand";
      };
      fusionGroup?: number;
      index: number;
      kind: "ResolvableText" | "OpaqueText" | "Whitespace" | "Punctuation";
      resolutionState?:
        | { activeSessionCount: number; kind: "Active" }
        | { kind: "Unresolved" }
        | { kind: "PermanentFailure" };
      sentenceId: Id<"sentences">;
      surface?: string;
      text: string;
      _id: Id<"segments">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "attestationMembership"
      | "attestationMembership.attestationId"
      | "attestationMembership.component"
      | "attestationMembership.fusion"
      | "attestationMembership.fusion.components"
      | "attestationMembership.fusion.spelling"
      | "attestationMembership.orthography"
      | "fusionGroup"
      | "index"
      | "kind"
      | "resolutionState"
      | "resolutionState.activeSessionCount"
      | "resolutionState.kind"
      | "sentenceId"
      | "surface"
      | "text";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_attestation_id: [
        "attestationMembership.attestationId",
        "_creationTime",
      ];
      by_sentence_id_and_index: ["sentenceId", "index", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  semanticRelationEdges: {
    document: {
      relation:
        | "synonym"
        | "nearSynonym"
        | "antonym"
        | "nearAntonym"
        | "converse"
        | "causativeOf"
        | "passiveOf"
        | "hypernym"
        | "holonym"
        | "endonym";
      sourceReadingId: Id<"readings">;
      targetKind?: "lemma" | "reading";
      targetLemmaId?: Id<"lemmas">;
      targetReadingId?: Id<"readings">;
      _id: Id<"semanticRelationEdges">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "relation"
      | "sourceReadingId"
      | "targetKind"
      | "targetLemmaId"
      | "targetReadingId";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_source_reading_id_and_relation: [
        "sourceReadingId",
        "relation",
        "_creationTime",
      ];
      by_target_lemma_id: ["targetLemmaId", "_creationTime"];
      by_target_reading_id: ["targetReadingId", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  sentences: {
    document: {
      heading?: string;
      language?: "de" | "en" | "he" | "nl" | "other";
      paragraph: number;
      position: number;
      scrollId: Id<"scrolls">;
      segmentationFailed?: true;
      segmentedSentenceId: string;
      stitchedText: string;
      timeSpan?: { endMs: number; startMs: number };
      units?: Array<{
        identity?: {
          canonicalForm: string;
          kind: "DET" | "PRON";
          poss?: "Yes";
          pronType: string | null;
        };
        route:
          | "Unresolved"
          | {
              family: "Lexeme";
              kind:
                | "ADJ"
                | "ADP"
                | "ADV"
                | "AUX"
                | "CCONJ"
                | "DET"
                | "INTJ"
                | "NOUN"
                | "NUM"
                | "PART"
                | "PRON"
                | "PROPN"
                | "PUNCT"
                | "SCONJ"
                | "SYM"
                | "VERB";
              language: "de";
            }
          | {
              family: "Locution";
              kind:
                | "ADJ"
                | "ADP"
                | "ADV"
                | "CCONJ"
                | "DET"
                | "INTJ"
                | "NOUN"
                | "NUM"
                | "PRON"
                | "SCONJ"
                | "VERB";
              language: "de";
            }
          | { family: "Saying"; kind: "Saying"; language: "de" }
          | { family: "Foreign"; kind: "Foreign"; language: "de" }
          | {
              family: "Lexeme";
              kind:
                | "ADJ"
                | "ADP"
                | "ADV"
                | "AUX"
                | "CCONJ"
                | "DET"
                | "INTJ"
                | "NOUN"
                | "NUM"
                | "PART"
                | "PRON"
                | "PROPN"
                | "PUNCT"
                | "SCONJ"
                | "SYM"
                | "VERB";
              language: "nl";
            }
          | {
              family: "Locution";
              kind:
                | "ADJ"
                | "ADP"
                | "ADV"
                | "CCONJ"
                | "DET"
                | "INTJ"
                | "NOUN"
                | "NUM"
                | "PRON"
                | "SCONJ"
                | "VERB";
              language: "nl";
            }
          | { family: "Saying"; kind: "Saying"; language: "nl" }
          | { family: "Foreign"; kind: "Foreign"; language: "nl" };
        segments: Array<number>;
        variants?: Array<
          | {
              family: "Lexeme";
              kind:
                | "ADJ"
                | "ADP"
                | "ADV"
                | "AUX"
                | "CCONJ"
                | "DET"
                | "INTJ"
                | "NOUN"
                | "NUM"
                | "PART"
                | "PRON"
                | "PROPN"
                | "PUNCT"
                | "SCONJ"
                | "SYM"
                | "VERB";
              language: "de";
            }
          | {
              family: "Locution";
              kind:
                | "ADJ"
                | "ADP"
                | "ADV"
                | "CCONJ"
                | "DET"
                | "INTJ"
                | "NOUN"
                | "NUM"
                | "PRON"
                | "SCONJ"
                | "VERB";
              language: "de";
            }
          | { family: "Saying"; kind: "Saying"; language: "de" }
          | { family: "Foreign"; kind: "Foreign"; language: "de" }
          | {
              family: "Lexeme";
              kind:
                | "ADJ"
                | "ADP"
                | "ADV"
                | "AUX"
                | "CCONJ"
                | "DET"
                | "INTJ"
                | "NOUN"
                | "NUM"
                | "PART"
                | "PRON"
                | "PROPN"
                | "PUNCT"
                | "SCONJ"
                | "SYM"
                | "VERB";
              language: "nl";
            }
          | {
              family: "Locution";
              kind:
                | "ADJ"
                | "ADP"
                | "ADV"
                | "CCONJ"
                | "DET"
                | "INTJ"
                | "NOUN"
                | "NUM"
                | "PRON"
                | "SCONJ"
                | "VERB";
              language: "nl";
            }
          | { family: "Saying"; kind: "Saying"; language: "nl" }
          | { family: "Foreign"; kind: "Foreign"; language: "nl" }
        >;
      }>;
      _id: Id<"sentences">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "heading"
      | "language"
      | "paragraph"
      | "position"
      | "scrollId"
      | "segmentationFailed"
      | "segmentedSentenceId"
      | "stitchedText"
      | "timeSpan"
      | "timeSpan.endMs"
      | "timeSpan.startMs"
      | "units";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_scroll_id_and_position: ["scrollId", "position", "_creationTime"];
      by_segmented_sentence_id: ["segmentedSentenceId", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  shadows: {
    document: {
      canonicalForm: string;
      family: "Lexeme" | "Locution" | "Saying" | "Foreign" | "Morpheme";
      kind:
        | "ADJ"
        | "ADP"
        | "ADV"
        | "AUX"
        | "CCONJ"
        | "DET"
        | "INTJ"
        | "NOUN"
        | "NUM"
        | "PART"
        | "PRON"
        | "PROPN"
        | "PUNCT"
        | "SCONJ"
        | "SYM"
        | "VERB"
        | "Circumfix"
        | "Duplifix"
        | "Infix"
        | "Interfix"
        | "Prefix"
        | "Root"
        | "Suffix"
        | "Suffixoid"
        | "Transfix"
        | "Ending"
        | "Saying"
        | "Foreign";
      language: "de" | "en" | "he" | "nl";
      shadowKey: string;
      _id: Id<"shadows">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "canonicalForm"
      | "family"
      | "kind"
      | "language"
      | "shadowKey";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_shadow_key: ["shadowKey", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  structuralShadowReferences: {
    document: {
      aspect: "breakdown" | "source";
      autoBound?: boolean;
      locatorKey: string;
      ownerReadingKey: string;
      path: string;
      shadowId: Id<"shadows">;
      _id: Id<"structuralShadowReferences">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "aspect"
      | "autoBound"
      | "locatorKey"
      | "ownerReadingKey"
      | "path"
      | "shadowId";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_owner_reading_key: ["ownerReadingKey", "_creationTime"];
      by_shadow_id: ["shadowId", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  surfaces: {
    document: {
      inflectionalFeatures?: any;
      language: "de" | "en" | "he" | "nl";
      lemmaId: Id<"lemmas">;
      normalizedSurface: string;
      spelling:
        | { kind: "Canonical" }
        | {
            kind: "Variant";
            variantTags: Array<
              "Licensed" | "Historical" | "Regional" | "Expressive"
            >;
          };
      surfaceFeatures: any;
      surfaceKey: string;
      syncretic?: Array<string>;
      syncretized?: Array<{
        inflectionalFeatures?: null | Record<
          string,
          null | string | Array<string> | { mixed: Array<string> }
        >;
        language: "de" | "en" | "he" | "nl";
        lemma: {
          canonicalForm: string;
          coreFeatures: Record<
            string,
            null | string | Array<string> | { mixed: Array<string> }
          >;
          family: string;
          kind: string;
          language: "de" | "en" | "he" | "nl";
          syncretic?: Array<string>;
          syncretized?: Array<{
            canonicalForm: string;
            coreFeatures: Record<
              string,
              null | string | Array<string> | { mixed: Array<string> }
            >;
            family: string;
            kind: string;
            language: "de" | "en" | "he" | "nl";
            unitKind: "Lemma";
          }>;
          unitKind: "Lemma";
        };
        normalizedSurface: string;
        spelling:
          | { kind: "Canonical" }
          | {
              kind: "Variant";
              variantTags: Array<
                "Licensed" | "Historical" | "Regional" | "Expressive"
              >;
            };
        surfaceFeatures: null | Record<
          string,
          null | string | Array<string> | { mixed: Array<string> }
        >;
        unitKind: "Surface";
      }>;
      _id: Id<"surfaces">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "inflectionalFeatures"
      | "language"
      | "lemmaId"
      | "normalizedSurface"
      | "spelling"
      | "spelling.kind"
      | "spelling.variantTags"
      | "surfaceFeatures"
      | "surfaceKey"
      | "syncretic"
      | "syncretized";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_language_and_normalized_surface: [
        "language",
        "normalizedSurface",
        "_creationTime",
      ];
      by_lemma_id: ["lemmaId", "_creationTime"];
      by_surface_key: ["surfaceKey", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  ttsAudio: {
    document: {
      cacheKey: string;
      createdAt: number;
      language: "de" | "en" | "he" | "nl";
      mimeType: string;
      model: string;
      scope: "citation" | "sentence";
      spokenText: string;
      storageId: Id<"_storage">;
      voice: string;
      _id: Id<"ttsAudio">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "cacheKey"
      | "createdAt"
      | "language"
      | "mimeType"
      | "model"
      | "scope"
      | "spokenText"
      | "storageId"
      | "voice";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_cache_key: ["cacheKey", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  users: {
    document: {
      createdAt: number;
      email?: string;
      image?: string;
      name?: string;
      tokenIdentifier: string;
      updatedAt: number;
      _id: Id<"users">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "createdAt"
      | "email"
      | "image"
      | "name"
      | "tokenIdentifier"
      | "updatedAt";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_email: ["email", "_creationTime"];
      by_token_identifier: ["tokenIdentifier", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  visitorEncounterFacets: {
    document: {
      attestationId: Id<"attestations">;
      encounterId: Id<"visitorEncounters">;
      encounteredAt: number;
      facetKey: string;
      language: string;
      readingId: Id<"readings">;
      readingKey: string;
      salient: boolean;
      scrollId: Id<"scrolls">;
      sentenceId: Id<"sentences">;
      surfaceId: Id<"surfaces">;
      visitorId: string;
      _id: Id<"visitorEncounterFacets">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "attestationId"
      | "encounteredAt"
      | "encounterId"
      | "facetKey"
      | "language"
      | "readingId"
      | "readingKey"
      | "salient"
      | "scrollId"
      | "sentenceId"
      | "surfaceId"
      | "visitorId";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_encounter_id: ["encounterId", "_creationTime"];
      by_scroll_id: ["scrollId", "_creationTime"];
      by_visitor_id: ["visitorId", "_creationTime"];
      by_visitor_lang_facet_salient_time: [
        "visitorId",
        "language",
        "facetKey",
        "salient",
        "encounteredAt",
        "_creationTime",
      ];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  visitorEncounters: {
    document: {
      attestationId?: Id<"attestations">;
      encounteredAt: number;
      readingId?: Id<"readings">;
      requestId: string;
      scrollId: Id<"scrolls">;
      segmentId: Id<"segments">;
      sentenceId: Id<"sentences">;
      surfaceId?: Id<"surfaces">;
      visitorId: string;
      _id: Id<"visitorEncounters">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "attestationId"
      | "encounteredAt"
      | "readingId"
      | "requestId"
      | "scrollId"
      | "segmentId"
      | "sentenceId"
      | "surfaceId"
      | "visitorId";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_reading_id: ["readingId", "_creationTime"];
      by_request_id: ["requestId", "_creationTime"];
      by_segment_id_and_attestation_id: [
        "segmentId",
        "attestationId",
        "_creationTime",
      ];
      by_visitor_id_and_attestation_id: [
        "visitorId",
        "attestationId",
        "_creationTime",
      ];
      by_visitor_id_and_reading_id: ["visitorId", "readingId", "_creationTime"];
      by_visitor_id_and_sentence_id_and_segment_id: [
        "visitorId",
        "sentenceId",
        "segmentId",
        "_creationTime",
      ];
      by_visitor_id_and_surface_id: ["visitorId", "surfaceId", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  visitorGuideStates: {
    document: {
      dismissedAt?: number;
      firstSeenAt: number;
      guideId: string;
      lastSeenAt: number;
      lastSeenScrollId?: Id<"scrolls">;
      seenCount: number;
      status: "Seen" | "Dismissed" | "Reopened";
      visitorId: string;
      _id: Id<"visitorGuideStates">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "dismissedAt"
      | "firstSeenAt"
      | "guideId"
      | "lastSeenAt"
      | "lastSeenScrollId"
      | "seenCount"
      | "status"
      | "visitorId";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_visitor_id: ["visitorId", "_creationTime"];
      by_visitor_id_and_guide_id: ["visitorId", "guideId", "_creationTime"];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  visitorMorphemeFormations: {
    document: {
      canonicalForm: string;
      emojiDescription: string;
      encounterCount: number;
      gender?: string;
      glossEn?: string;
      glossRu?: string;
      hasSepPrefix?: boolean;
      isOutermost: boolean;
      language: string;
      lastEncounteredAt: number;
      lemmaId: Id<"lemmas">;
      lemmaKind: string;
      morphemeKey: string;
      readingId: Id<"readings">;
      readingKey: string;
      stratum?: string;
      visitorId: string;
      _id: Id<"visitorMorphemeFormations">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "canonicalForm"
      | "emojiDescription"
      | "encounterCount"
      | "gender"
      | "glossEn"
      | "glossRu"
      | "hasSepPrefix"
      | "isOutermost"
      | "language"
      | "lastEncounteredAt"
      | "lemmaId"
      | "lemmaKind"
      | "morphemeKey"
      | "readingId"
      | "readingKey"
      | "stratum"
      | "visitorId";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_reading_id: ["readingId", "_creationTime"];
      by_visitor_id: ["visitorId", "_creationTime"];
      by_visitor_morpheme_time: [
        "visitorId",
        "morphemeKey",
        "lastEncounteredAt",
        "_creationTime",
      ];
      by_visitor_reading: ["visitorId", "readingId", "_creationTime"];
      by_visitor_reading_morpheme: [
        "visitorId",
        "readingId",
        "morphemeKey",
        "_creationTime",
      ];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
  visitorSentenceStyles: {
    document: {
      scrollId: Id<"scrolls">;
      sentenceId: Id<"sentences">;
      spans: Array<{ end: number; start: number; style: "bold" | "italic" }>;
      updatedAt: number;
      visitorId: string;
      _id: Id<"visitorSentenceStyles">;
      _creationTime: number;
    };
    fieldPaths:
      | "_creationTime"
      | "_id"
      | "scrollId"
      | "sentenceId"
      | "spans"
      | "updatedAt"
      | "visitorId";
    indexes: {
      by_id: ["_id"];
      by_creation_time: ["_creationTime"];
      by_visitor_id_and_scroll_id: ["visitorId", "scrollId", "_creationTime"];
      by_visitor_id_and_sentence_id: [
        "visitorId",
        "sentenceId",
        "_creationTime",
      ];
    };
    searchIndexes: {};
    vectorIndexes: {};
  };
};

/**
 * The names of all of your Convex tables.
 */
export type TableNames = TableNamesInDataModel<DataModel>;

/**
 * The type of a document stored in Convex.
 *
 * @typeParam TableName - A string literal type of the table name (like "users").
 */
export type Doc<TableName extends TableNames> = DocumentByName<
  DataModel,
  TableName
>;

/**
 * An identifier for a document in Convex.
 *
 * Convex documents are uniquely identified by their `Id`, which is accessible
 * on the `_id` field. To learn more, see [Document IDs](https://docs.convex.dev/using/document-ids).
 *
 * Documents can be loaded using `db.get(tableName, id)` in query and mutation functions.
 *
 * IDs are just strings at runtime, but this type can be used to distinguish them from other
 * strings when type checking.
 *
 * @typeParam TableName - A string literal type of the table name (like "users").
 */
export type Id<TableName extends TableNames | SystemTableNames> =
  GenericId<TableName>;
