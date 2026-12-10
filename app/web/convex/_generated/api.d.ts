/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as analysisStripping from "../analysisStripping.js";
import type * as auth from "../auth.js";
import type * as authoredCatalogMutations from "../authoredCatalogMutations.js";
import type * as authoredCatalogSync from "../authoredCatalogSync.js";
import type * as backfillLenses from "../backfillLenses.js";
import type * as backfillTranslations from "../backfillTranslations.js";
import type * as breakdownTextActions from "../breakdownTextActions.js";
import type * as breakdownTexts from "../breakdownTexts.js";
import type * as catalogGrowthSignals from "../catalogGrowthSignals.js";
import type * as clippedHtmlIntake from "../clippedHtmlIntake.js";
import type * as conceptAnnotations from "../conceptAnnotations.js";
import type * as contrastExplanationActions from "../contrastExplanationActions.js";
import type * as contrastExplanations from "../contrastExplanations.js";
import type * as crons from "../crons.js";
import type * as dataReset from "../dataReset.js";
import type * as definitionTextActions from "../definitionTextActions.js";
import type * as definitionTexts from "../definitionTexts.js";
import type * as deploymentFlags from "../deploymentFlags.js";
import type * as dumdictStorage_authoredKnowledge from "../dumdictStorage/authoredKnowledge.js";
import type * as dumdictStorage_contextRequest from "../dumdictStorage/contextRequest.js";
import type * as dumdictStorage_dictionaryPlan from "../dumdictStorage/dictionaryPlan.js";
import type * as dumdictStorage_preflight from "../dumdictStorage/preflight.js";
import type * as dumdictStorage_queries from "../dumdictStorage/queries.js";
import type * as dumdictStorage_relationEdges from "../dumdictStorage/relationEdges.js";
import type * as dumdictStorage_storage from "../dumdictStorage/storage.js";
import type * as dumdictStorage_transaction from "../dumdictStorage/transaction.js";
import type * as encounterFacets from "../encounterFacets.js";
import type * as folioProcessing from "../folioProcessing.js";
import type * as folios from "../folios.js";
import type * as guides from "../guides.js";
import type * as http from "../http.js";
import type * as intakeRuns from "../intakeRuns.js";
import type * as knowledgeGeneration from "../knowledgeGeneration.js";
import type * as knowledgeGenerationActions from "../knowledgeGenerationActions.js";
import type * as knowledgeSettings from "../knowledgeSettings.js";
import type * as lenses from "../lenses.js";
import type * as library from "../library.js";
import type * as libraryFixtures from "../libraryFixtures.js";
import type * as lunaAheadBatchActions from "../lunaAheadBatchActions.js";
import type * as lunaAheadBatches from "../lunaAheadBatches.js";
import type * as model_actor from "../model/actor.js";
import type * as model_authoredCatalog from "../model/authoredCatalog.js";
import type * as model_breakdownParts from "../model/breakdownParts.js";
import type * as model_breakdownTexts from "../model/breakdownTexts.js";
import type * as model_clickOrchestrator from "../model/clickOrchestrator.js";
import type * as model_codex from "../model/codex.js";
import type * as model_convexEffect from "../model/convexEffect.js";
import type * as model_coreValidators from "../model/coreValidators.js";
import type * as model_definitionTexts from "../model/definitionTexts.js";
import type * as model_deploymentDumgen from "../model/deploymentDumgen.js";
import type * as model_dumdictPendingIndexes from "../model/dumdictPendingIndexes.js";
import type * as model_dumdictTransaction from "../model/dumdictTransaction.js";
import type * as model_encounterFacets from "../model/encounterFacets.js";
import type * as model_folios from "../model/folios.js";
import type * as model_generatedKnowledgeContainment from "../model/generatedKnowledgeContainment.js";
import type * as model_governmentEdges from "../model/governmentEdges.js";
import type * as model_grammarCheckpoint from "../model/grammarCheckpoint.js";
import type * as model_hiddenTexts from "../model/hiddenTexts.js";
import type * as model_inspection from "../model/inspection.js";
import type * as model_inspectionAction from "../model/inspectionAction.js";
import type * as model_intakeRuns from "../model/intakeRuns.js";
import type * as model_knowledgeAccumulation from "../model/knowledgeAccumulation.js";
import type * as model_knowledgeAccumulationAction from "../model/knowledgeAccumulationAction.js";
import type * as model_knowledgeAttempts from "../model/knowledgeAttempts.js";
import type * as model_knowledgeCoverage from "../model/knowledgeCoverage.js";
import type * as model_knowledgeProductionRuns from "../model/knowledgeProductionRuns.js";
import type * as model_knowledgeScheduling from "../model/knowledgeScheduling.js";
import type * as model_lemmaRoutes from "../model/lemmaRoutes.js";
import type * as model_libraryProjection from "../model/libraryProjection.js";
import type * as model_occurrenceAttestations from "../model/occurrenceAttestations.js";
import type * as model_occurrenceCommit from "../model/occurrenceCommit.js";
import type * as model_ownedRowCleanup from "../model/ownedRowCleanup.js";
import type * as model_pendingLinks from "../model/pendingLinks.js";
import type * as model_presentedDumling from "../model/presentedDumling.js";
import type * as model_readingKnowledge from "../model/readingKnowledge.js";
import type * as model_relationPublicationChunks from "../model/relationPublicationChunks.js";
import type * as model_resolutionLifecycleValidators from "../model/resolutionLifecycleValidators.js";
import type * as model_resolutionLookup from "../model/resolutionLookup.js";
import type * as model_resolutionRunRecords from "../model/resolutionRunRecords.js";
import type * as model_resolutionSegmentState from "../model/resolutionSegmentState.js";
import type * as model_resolutionSessionEndings from "../model/resolutionSessionEndings.js";
import type * as model_resolutionSessionLifecycle from "../model/resolutionSessionLifecycle.js";
import type * as model_resolutionSessionRow from "../model/resolutionSessionRow.js";
import type * as model_resolutionSessions from "../model/resolutionSessions.js";
import type * as model_resolvedClickCommit from "../model/resolvedClickCommit.js";
import type * as model_resolvedClickDictionary from "../model/resolvedClickDictionary.js";
import type * as model_scrollAnalysis from "../model/scrollAnalysis.js";
import type * as model_scrollAnalysisStripping from "../model/scrollAnalysisStripping.js";
import type * as model_selectionTranslationDecorations from "../model/selectionTranslationDecorations.js";
import type * as model_sentenceStripping from "../model/sentenceStripping.js";
import type * as model_shadows from "../model/shadows.js";
import type * as model_sourceDirection from "../model/sourceDirection.js";
import type * as model_storedSegments from "../model/storedSegments.js";
import type * as model_tables_authoredCatalog from "../model/tables/authoredCatalog.js";
import type * as model_tables_dictionary from "../model/tables/dictionary.js";
import type * as model_tables_explanations from "../model/tables/explanations.js";
import type * as model_tables_inspection from "../model/tables/inspection.js";
import type * as model_tables_knowledge from "../model/tables/knowledge.js";
import type * as model_tables_lunaAheadBatches from "../model/tables/lunaAheadBatches.js";
import type * as model_tables_relationPublication from "../model/tables/relationPublication.js";
import type * as model_tables_resolution from "../model/tables/resolution.js";
import type * as model_tables_scrolls from "../model/tables/scrolls.js";
import type * as model_tables_tts from "../model/tables/tts.js";
import type * as model_tables_users from "../model/tables/users.js";
import type * as model_tables_visitors from "../model/tables/visitors.js";
import type * as model_translationAccumulation from "../model/translationAccumulation.js";
import type * as model_valencyAccumulation from "../model/valencyAccumulation.js";
import type * as model_validators from "../model/validators.js";
import type * as model_visitorEncounters from "../model/visitorEncounters.js";
import type * as modules_lenses_comparativeAndHubLens from "../modules/lenses/comparativeAndHubLens.js";
import type * as modules_lenses_contrastHelpers from "../modules/lenses/contrastHelpers.js";
import type * as modules_lenses_facetedLens from "../modules/lenses/facetedLens.js";
import type * as modules_lenses_matrixLens from "../modules/lenses/matrixLens.js";
import type * as modules_lenses_types from "../modules/lenses/types.js";
import type * as modules_notes_breakdown from "../modules/notes/breakdown.js";
import type * as modules_notes_conceptChips from "../modules/notes/conceptChips.js";
import type * as modules_notes_featurePresentation from "../modules/notes/featurePresentation.js";
import type * as modules_notes_guideEncounters from "../modules/notes/guideEncounters.js";
import type * as modules_notes_guideProjection from "../modules/notes/guideProjection.js";
import type * as modules_notes_guideValidators from "../modules/notes/guideValidators.js";
import type * as modules_notes_knowledgeGloss from "../modules/notes/knowledgeGloss.js";
import type * as modules_notes_noteHelpers from "../modules/notes/noteHelpers.js";
import type * as modules_notes_pendingRelations from "../modules/notes/pendingRelations.js";
import type * as modules_notes_projections from "../modules/notes/projections.js";
import type * as modules_notes_readingExpletive from "../modules/notes/readingExpletive.js";
import type * as modules_notes_readingFrame from "../modules/notes/readingFrame.js";
import type * as modules_notes_readingKnowledgeValidator from "../modules/notes/readingKnowledgeValidator.js";
import type * as modules_notes_readingNote from "../modules/notes/readingNote.js";
import type * as modules_notes_readingNoteGuides from "../modules/notes/readingNoteGuides.js";
import type * as modules_notes_readingReflexive from "../modules/notes/readingReflexive.js";
import type * as modules_notes_readingSourceContexts from "../modules/notes/readingSourceContexts.js";
import type * as modules_notes_relationEnrichment from "../modules/notes/relationEnrichment.js";
import type * as modules_notes_relationNeighborhood from "../modules/notes/relationNeighborhood.js";
import type * as modules_notes_relations from "../modules/notes/relations.js";
import type * as modules_notes_resolutionNote from "../modules/notes/resolutionNote.js";
import type * as modules_notes_routeNoteGuides from "../modules/notes/routeNoteGuides.js";
import type * as modules_notes_routeNoteLemma from "../modules/notes/routeNoteLemma.js";
import type * as modules_notes_routeNotes from "../modules/notes/routeNotes.js";
import type * as modules_notes_selectionGuideMatch from "../modules/notes/selectionGuideMatch.js";
import type * as modules_notes_shadowNote from "../modules/notes/shadowNote.js";
import type * as modules_notes_sourceContext from "../modules/notes/sourceContext.js";
import type * as modules_notes_unitReadingFamilies from "../modules/notes/unitReadingFamilies.js";
import type * as modules_scroll_resegmentation from "../modules/scroll/resegmentation.js";
import type * as modules_scroll_sentenceView from "../modules/scroll/sentenceView.js";
import type * as modules_scroll_submission from "../modules/scroll/submission.js";
import type * as orchestration from "../orchestration.js";
import type * as persistence from "../persistence.js";
import type * as personalAnnotations from "../personalAnnotations.js";
import type * as pronounExplanationActions from "../pronounExplanationActions.js";
import type * as pronounExplanations from "../pronounExplanations.js";
import type * as rateLimits from "../rateLimits.js";
import type * as readingBlockLayouts from "../readingBlockLayouts.js";
import type * as readingNotes from "../readingNotes.js";
import type * as relationPublication from "../relationPublication.js";
import type * as resolutionContext from "../resolutionContext.js";
import type * as resolutionInspection from "../resolutionInspection.js";
import type * as resolutionSessions from "../resolutionSessions.js";
import type * as reviewedNavigation from "../reviewedNavigation.js";
import type * as routeNotes from "../routeNotes.js";
import type * as scrollViews from "../scrollViews.js";
import type * as selectionTranslation from "../selectionTranslation.js";
import type * as selectionTranslationActions from "../selectionTranslationActions.js";
import type * as sentenceStyles from "../sentenceStyles.js";
import type * as shadowNotes from "../shadowNotes.js";
import type * as shadowPromotion from "../shadowPromotion.js";
import type * as shadowPromotionActions from "../shadowPromotionActions.js";
import type * as shadowResolution from "../shadowResolution.js";
import type * as starterShelf from "../starterShelf.js";
import type * as starterShelfData from "../starterShelfData.js";
import type * as textFileIntake from "../textFileIntake.js";
import type * as textFiles from "../textFiles.js";
import type * as translationAccumulation from "../translationAccumulation.js";
import type * as translationAccumulationActions from "../translationAccumulationActions.js";
import type * as tts from "../tts.js";
import type * as ttsActions from "../ttsActions.js";
import type * as usageExplanationActions from "../usageExplanationActions.js";
import type * as users from "../users.js";
import type * as valencyAccumulation from "../valencyAccumulation.js";
import type * as valencyAccumulationActions from "../valencyAccumulationActions.js";
import type * as visitorEncounters from "../visitorEncounters.js";
import type * as youtubeIntake from "../youtubeIntake.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  analysisStripping: typeof analysisStripping;
  auth: typeof auth;
  authoredCatalogMutations: typeof authoredCatalogMutations;
  authoredCatalogSync: typeof authoredCatalogSync;
  backfillLenses: typeof backfillLenses;
  backfillTranslations: typeof backfillTranslations;
  breakdownTextActions: typeof breakdownTextActions;
  breakdownTexts: typeof breakdownTexts;
  catalogGrowthSignals: typeof catalogGrowthSignals;
  clippedHtmlIntake: typeof clippedHtmlIntake;
  conceptAnnotations: typeof conceptAnnotations;
  contrastExplanationActions: typeof contrastExplanationActions;
  contrastExplanations: typeof contrastExplanations;
  crons: typeof crons;
  dataReset: typeof dataReset;
  definitionTextActions: typeof definitionTextActions;
  definitionTexts: typeof definitionTexts;
  deploymentFlags: typeof deploymentFlags;
  "dumdictStorage/authoredKnowledge": typeof dumdictStorage_authoredKnowledge;
  "dumdictStorage/contextRequest": typeof dumdictStorage_contextRequest;
  "dumdictStorage/dictionaryPlan": typeof dumdictStorage_dictionaryPlan;
  "dumdictStorage/preflight": typeof dumdictStorage_preflight;
  "dumdictStorage/queries": typeof dumdictStorage_queries;
  "dumdictStorage/relationEdges": typeof dumdictStorage_relationEdges;
  "dumdictStorage/storage": typeof dumdictStorage_storage;
  "dumdictStorage/transaction": typeof dumdictStorage_transaction;
  encounterFacets: typeof encounterFacets;
  folioProcessing: typeof folioProcessing;
  folios: typeof folios;
  guides: typeof guides;
  http: typeof http;
  intakeRuns: typeof intakeRuns;
  knowledgeGeneration: typeof knowledgeGeneration;
  knowledgeGenerationActions: typeof knowledgeGenerationActions;
  knowledgeSettings: typeof knowledgeSettings;
  lenses: typeof lenses;
  library: typeof library;
  libraryFixtures: typeof libraryFixtures;
  lunaAheadBatchActions: typeof lunaAheadBatchActions;
  lunaAheadBatches: typeof lunaAheadBatches;
  "model/actor": typeof model_actor;
  "model/authoredCatalog": typeof model_authoredCatalog;
  "model/breakdownParts": typeof model_breakdownParts;
  "model/breakdownTexts": typeof model_breakdownTexts;
  "model/clickOrchestrator": typeof model_clickOrchestrator;
  "model/codex": typeof model_codex;
  "model/convexEffect": typeof model_convexEffect;
  "model/coreValidators": typeof model_coreValidators;
  "model/definitionTexts": typeof model_definitionTexts;
  "model/deploymentDumgen": typeof model_deploymentDumgen;
  "model/dumdictPendingIndexes": typeof model_dumdictPendingIndexes;
  "model/dumdictTransaction": typeof model_dumdictTransaction;
  "model/encounterFacets": typeof model_encounterFacets;
  "model/folios": typeof model_folios;
  "model/generatedKnowledgeContainment": typeof model_generatedKnowledgeContainment;
  "model/governmentEdges": typeof model_governmentEdges;
  "model/grammarCheckpoint": typeof model_grammarCheckpoint;
  "model/hiddenTexts": typeof model_hiddenTexts;
  "model/inspection": typeof model_inspection;
  "model/inspectionAction": typeof model_inspectionAction;
  "model/intakeRuns": typeof model_intakeRuns;
  "model/knowledgeAccumulation": typeof model_knowledgeAccumulation;
  "model/knowledgeAccumulationAction": typeof model_knowledgeAccumulationAction;
  "model/knowledgeAttempts": typeof model_knowledgeAttempts;
  "model/knowledgeCoverage": typeof model_knowledgeCoverage;
  "model/knowledgeProductionRuns": typeof model_knowledgeProductionRuns;
  "model/knowledgeScheduling": typeof model_knowledgeScheduling;
  "model/lemmaRoutes": typeof model_lemmaRoutes;
  "model/libraryProjection": typeof model_libraryProjection;
  "model/occurrenceAttestations": typeof model_occurrenceAttestations;
  "model/occurrenceCommit": typeof model_occurrenceCommit;
  "model/ownedRowCleanup": typeof model_ownedRowCleanup;
  "model/pendingLinks": typeof model_pendingLinks;
  "model/presentedDumling": typeof model_presentedDumling;
  "model/readingKnowledge": typeof model_readingKnowledge;
  "model/relationPublicationChunks": typeof model_relationPublicationChunks;
  "model/resolutionLifecycleValidators": typeof model_resolutionLifecycleValidators;
  "model/resolutionLookup": typeof model_resolutionLookup;
  "model/resolutionRunRecords": typeof model_resolutionRunRecords;
  "model/resolutionSegmentState": typeof model_resolutionSegmentState;
  "model/resolutionSessionEndings": typeof model_resolutionSessionEndings;
  "model/resolutionSessionLifecycle": typeof model_resolutionSessionLifecycle;
  "model/resolutionSessionRow": typeof model_resolutionSessionRow;
  "model/resolutionSessions": typeof model_resolutionSessions;
  "model/resolvedClickCommit": typeof model_resolvedClickCommit;
  "model/resolvedClickDictionary": typeof model_resolvedClickDictionary;
  "model/scrollAnalysis": typeof model_scrollAnalysis;
  "model/scrollAnalysisStripping": typeof model_scrollAnalysisStripping;
  "model/selectionTranslationDecorations": typeof model_selectionTranslationDecorations;
  "model/sentenceStripping": typeof model_sentenceStripping;
  "model/shadows": typeof model_shadows;
  "model/sourceDirection": typeof model_sourceDirection;
  "model/storedSegments": typeof model_storedSegments;
  "model/tables/authoredCatalog": typeof model_tables_authoredCatalog;
  "model/tables/dictionary": typeof model_tables_dictionary;
  "model/tables/explanations": typeof model_tables_explanations;
  "model/tables/inspection": typeof model_tables_inspection;
  "model/tables/knowledge": typeof model_tables_knowledge;
  "model/tables/lunaAheadBatches": typeof model_tables_lunaAheadBatches;
  "model/tables/relationPublication": typeof model_tables_relationPublication;
  "model/tables/resolution": typeof model_tables_resolution;
  "model/tables/scrolls": typeof model_tables_scrolls;
  "model/tables/tts": typeof model_tables_tts;
  "model/tables/users": typeof model_tables_users;
  "model/tables/visitors": typeof model_tables_visitors;
  "model/translationAccumulation": typeof model_translationAccumulation;
  "model/valencyAccumulation": typeof model_valencyAccumulation;
  "model/validators": typeof model_validators;
  "model/visitorEncounters": typeof model_visitorEncounters;
  "modules/lenses/comparativeAndHubLens": typeof modules_lenses_comparativeAndHubLens;
  "modules/lenses/contrastHelpers": typeof modules_lenses_contrastHelpers;
  "modules/lenses/facetedLens": typeof modules_lenses_facetedLens;
  "modules/lenses/matrixLens": typeof modules_lenses_matrixLens;
  "modules/lenses/types": typeof modules_lenses_types;
  "modules/notes/breakdown": typeof modules_notes_breakdown;
  "modules/notes/conceptChips": typeof modules_notes_conceptChips;
  "modules/notes/featurePresentation": typeof modules_notes_featurePresentation;
  "modules/notes/guideEncounters": typeof modules_notes_guideEncounters;
  "modules/notes/guideProjection": typeof modules_notes_guideProjection;
  "modules/notes/guideValidators": typeof modules_notes_guideValidators;
  "modules/notes/knowledgeGloss": typeof modules_notes_knowledgeGloss;
  "modules/notes/noteHelpers": typeof modules_notes_noteHelpers;
  "modules/notes/pendingRelations": typeof modules_notes_pendingRelations;
  "modules/notes/projections": typeof modules_notes_projections;
  "modules/notes/readingExpletive": typeof modules_notes_readingExpletive;
  "modules/notes/readingFrame": typeof modules_notes_readingFrame;
  "modules/notes/readingKnowledgeValidator": typeof modules_notes_readingKnowledgeValidator;
  "modules/notes/readingNote": typeof modules_notes_readingNote;
  "modules/notes/readingNoteGuides": typeof modules_notes_readingNoteGuides;
  "modules/notes/readingReflexive": typeof modules_notes_readingReflexive;
  "modules/notes/readingSourceContexts": typeof modules_notes_readingSourceContexts;
  "modules/notes/relationEnrichment": typeof modules_notes_relationEnrichment;
  "modules/notes/relationNeighborhood": typeof modules_notes_relationNeighborhood;
  "modules/notes/relations": typeof modules_notes_relations;
  "modules/notes/resolutionNote": typeof modules_notes_resolutionNote;
  "modules/notes/routeNoteGuides": typeof modules_notes_routeNoteGuides;
  "modules/notes/routeNoteLemma": typeof modules_notes_routeNoteLemma;
  "modules/notes/routeNotes": typeof modules_notes_routeNotes;
  "modules/notes/selectionGuideMatch": typeof modules_notes_selectionGuideMatch;
  "modules/notes/shadowNote": typeof modules_notes_shadowNote;
  "modules/notes/sourceContext": typeof modules_notes_sourceContext;
  "modules/notes/unitReadingFamilies": typeof modules_notes_unitReadingFamilies;
  "modules/scroll/resegmentation": typeof modules_scroll_resegmentation;
  "modules/scroll/sentenceView": typeof modules_scroll_sentenceView;
  "modules/scroll/submission": typeof modules_scroll_submission;
  orchestration: typeof orchestration;
  persistence: typeof persistence;
  personalAnnotations: typeof personalAnnotations;
  pronounExplanationActions: typeof pronounExplanationActions;
  pronounExplanations: typeof pronounExplanations;
  rateLimits: typeof rateLimits;
  readingBlockLayouts: typeof readingBlockLayouts;
  readingNotes: typeof readingNotes;
  relationPublication: typeof relationPublication;
  resolutionContext: typeof resolutionContext;
  resolutionInspection: typeof resolutionInspection;
  resolutionSessions: typeof resolutionSessions;
  reviewedNavigation: typeof reviewedNavigation;
  routeNotes: typeof routeNotes;
  scrollViews: typeof scrollViews;
  selectionTranslation: typeof selectionTranslation;
  selectionTranslationActions: typeof selectionTranslationActions;
  sentenceStyles: typeof sentenceStyles;
  shadowNotes: typeof shadowNotes;
  shadowPromotion: typeof shadowPromotion;
  shadowPromotionActions: typeof shadowPromotionActions;
  shadowResolution: typeof shadowResolution;
  starterShelf: typeof starterShelf;
  starterShelfData: typeof starterShelfData;
  textFileIntake: typeof textFileIntake;
  textFiles: typeof textFiles;
  translationAccumulation: typeof translationAccumulation;
  translationAccumulationActions: typeof translationAccumulationActions;
  tts: typeof tts;
  ttsActions: typeof ttsActions;
  usageExplanationActions: typeof usageExplanationActions;
  users: typeof users;
  valencyAccumulation: typeof valencyAccumulation;
  valencyAccumulationActions: typeof valencyAccumulationActions;
  visitorEncounters: typeof visitorEncounters;
  youtubeIntake: typeof youtubeIntake;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  betterAuth: import("@convex-dev/better-auth/_generated/component.js").ComponentApi<"betterAuth">;
  rateLimiter: import("@convex-dev/rate-limiter/_generated/component.js").ComponentApi<"rateLimiter">;
};
