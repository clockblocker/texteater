/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type { FunctionReference } from "convex/server";
import type { GenericId as Id } from "convex/values";

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: {
  clippedHtmlIntake: {
    submitClippedHtml: FunctionReference<
      "action",
      "public",
      {
        html: string;
        inspectionVisitorId?: string;
        language?: "de" | "en" | "he" | "nl";
        title?: string;
        url: string;
        visitorId?: string;
      },
      | { scrollId: Id<"scrolls">; status: "Accepted"; title: string }
      | { message: string; status: "Rejected" }
    >;
  };
  conceptAnnotations: {
    update: FunctionReference<
      "mutation",
      "public",
      { guideId: string; text: string; visitorId?: string },
      string
    >;
  };
  contrastExplanationActions: {
    explainContrast: FunctionReference<
      "action",
      "public",
      { readingIds: Array<Id<"readings">>; visitorId?: string },
      | {
          guideId: string;
          guideOneLiner?: string;
          guideTitle?: string;
          kind: "LinkedGuide";
          readings: Array<{
            canonicalForm: string;
            emojiDescription?: string;
            gender?: string;
            gloss?: string;
            kind: string;
            pragmatics: {
              attitude?:
                "Pejorative" | "Jocular" | "Euphemistic" | "Affectionate";
              register?:
                | "Vulgar"
                | "Slang"
                | "Colloquial"
                | "Neutral"
                | "Formal"
                | "Literary"
                | "Archaic";
              variety?: Array<
                | "DE"
                | "AT"
                | "CH"
                | "NL"
                | "BE"
                | "US"
                | "GB"
                | "AU"
                | "MSA"
                | "Classical"
                | "EGY"
                | "LEV"
                | "GLF"
                | "MAG"
                | "Yleiskieli"
                | "Puhekieli"
                | "StadinSlangi"
                | "Tokyo"
                | "Kansai"
              >;
            };
            readingId: Id<"readings">;
            valencySummary?: Array<string>;
          }>;
        }
      | {
          cached: boolean;
          explanationLanguage: "en" | "ru";
          headline: string;
          items: Array<{
            canonicalForm: string;
            coreDistinction: string;
            emojiDescription?: string;
            gender?: string;
            gloss?: string;
            kind: string;
            pragmatics: {
              attitude?:
                "Pejorative" | "Jocular" | "Euphemistic" | "Affectionate";
              register?:
                | "Vulgar"
                | "Slang"
                | "Colloquial"
                | "Neutral"
                | "Formal"
                | "Literary"
                | "Archaic";
              variety?: Array<
                | "DE"
                | "AT"
                | "CH"
                | "NL"
                | "BE"
                | "US"
                | "GB"
                | "AU"
                | "MSA"
                | "Classical"
                | "EGY"
                | "LEV"
                | "GLF"
                | "MAG"
                | "Yleiskieli"
                | "Puhekieli"
                | "StadinSlangi"
                | "Tokyo"
                | "Kansai"
              >;
            };
            readingId: Id<"readings">;
            registerNote?: string;
            valencyNote?: string;
            visitorQuotes: Array<{
              scrollId: Id<"scrolls">;
              sentenceText: string;
              target: {
                focusAttestationId?: Id<"attestations">;
                kind: "Scroll";
                scrollId: Id<"scrolls">;
                title?: string;
              };
              title?: string;
            }>;
          }>;
          kind: "Contrasted";
          language: string;
          minimalPairs: Array<{
            canonicalForm?: string;
            highlight?: string;
            readingId?: Id<"readings">;
            sentence: string;
            translation: string;
          }>;
          summary: string;
          valencyComparison?: string;
        }
      | {
          explanationLanguage: "en" | "ru";
          kind: "Uncached";
          language: string;
          readings: Array<{
            canonicalForm: string;
            emojiDescription?: string;
            gender?: string;
            gloss?: string;
            kind: string;
            pragmatics: {
              attitude?:
                "Pejorative" | "Jocular" | "Euphemistic" | "Affectionate";
              register?:
                | "Vulgar"
                | "Slang"
                | "Colloquial"
                | "Neutral"
                | "Formal"
                | "Literary"
                | "Archaic";
              variety?: Array<
                | "DE"
                | "AT"
                | "CH"
                | "NL"
                | "BE"
                | "US"
                | "GB"
                | "AU"
                | "MSA"
                | "Classical"
                | "EGY"
                | "LEV"
                | "GLF"
                | "MAG"
                | "Yleiskieli"
                | "Puhekieli"
                | "StadinSlangi"
                | "Tokyo"
                | "Kansai"
              >;
            };
            readingId: Id<"readings">;
            valencySummary?: Array<string>;
          }>;
        }
      | { kind: "Invalid"; message: string }
    >;
  };
  contrastExplanations: {
    getCachedContrast: FunctionReference<
      "query",
      "public",
      { readingIds: Array<Id<"readings">>; visitorId?: string },
      | {
          guideId: string;
          guideOneLiner?: string;
          guideTitle?: string;
          kind: "LinkedGuide";
          readings: Array<{
            canonicalForm: string;
            emojiDescription?: string;
            gender?: string;
            gloss?: string;
            kind: string;
            pragmatics: {
              attitude?:
                "Pejorative" | "Jocular" | "Euphemistic" | "Affectionate";
              register?:
                | "Vulgar"
                | "Slang"
                | "Colloquial"
                | "Neutral"
                | "Formal"
                | "Literary"
                | "Archaic";
              variety?: Array<
                | "DE"
                | "AT"
                | "CH"
                | "NL"
                | "BE"
                | "US"
                | "GB"
                | "AU"
                | "MSA"
                | "Classical"
                | "EGY"
                | "LEV"
                | "GLF"
                | "MAG"
                | "Yleiskieli"
                | "Puhekieli"
                | "StadinSlangi"
                | "Tokyo"
                | "Kansai"
              >;
            };
            readingId: Id<"readings">;
            valencySummary?: Array<string>;
          }>;
        }
      | {
          cached: boolean;
          explanationLanguage: "en" | "ru";
          headline: string;
          items: Array<{
            canonicalForm: string;
            coreDistinction: string;
            emojiDescription?: string;
            gender?: string;
            gloss?: string;
            kind: string;
            pragmatics: {
              attitude?:
                "Pejorative" | "Jocular" | "Euphemistic" | "Affectionate";
              register?:
                | "Vulgar"
                | "Slang"
                | "Colloquial"
                | "Neutral"
                | "Formal"
                | "Literary"
                | "Archaic";
              variety?: Array<
                | "DE"
                | "AT"
                | "CH"
                | "NL"
                | "BE"
                | "US"
                | "GB"
                | "AU"
                | "MSA"
                | "Classical"
                | "EGY"
                | "LEV"
                | "GLF"
                | "MAG"
                | "Yleiskieli"
                | "Puhekieli"
                | "StadinSlangi"
                | "Tokyo"
                | "Kansai"
              >;
            };
            readingId: Id<"readings">;
            registerNote?: string;
            valencyNote?: string;
            visitorQuotes: Array<{
              scrollId: Id<"scrolls">;
              sentenceText: string;
              target: {
                focusAttestationId?: Id<"attestations">;
                kind: "Scroll";
                scrollId: Id<"scrolls">;
                title?: string;
              };
              title?: string;
            }>;
          }>;
          kind: "Contrasted";
          language: string;
          minimalPairs: Array<{
            canonicalForm?: string;
            highlight?: string;
            readingId?: Id<"readings">;
            sentence: string;
            translation: string;
          }>;
          summary: string;
          valencyComparison?: string;
        }
      | {
          explanationLanguage: "en" | "ru";
          kind: "Uncached";
          language: string;
          readings: Array<{
            canonicalForm: string;
            emojiDescription?: string;
            gender?: string;
            gloss?: string;
            kind: string;
            pragmatics: {
              attitude?:
                "Pejorative" | "Jocular" | "Euphemistic" | "Affectionate";
              register?:
                | "Vulgar"
                | "Slang"
                | "Colloquial"
                | "Neutral"
                | "Formal"
                | "Literary"
                | "Archaic";
              variety?: Array<
                | "DE"
                | "AT"
                | "CH"
                | "NL"
                | "BE"
                | "US"
                | "GB"
                | "AU"
                | "MSA"
                | "Classical"
                | "EGY"
                | "LEV"
                | "GLF"
                | "MAG"
                | "Yleiskieli"
                | "Puhekieli"
                | "StadinSlangi"
                | "Tokyo"
                | "Kansai"
              >;
            };
            readingId: Id<"readings">;
            valencySummary?: Array<string>;
          }>;
        }
      | { kind: "Invalid"; message: string }
    >;
  };
  dataReset: {
    clearSharedData: FunctionReference<
      "action",
      "public",
      {},
      { deleted: number }
    >;
    clearVisitorData: FunctionReference<
      "action",
      "public",
      { visitorId?: string },
      { deleted: number }
    >;
    stripAnalyses: FunctionReference<
      "action",
      "public",
      {},
      {
        deletedLemmas: number;
        deletedReadings: number;
        removed: number;
        removedInspectionRecords: number;
        strippedScrolls: number;
      }
    >;
  };
  deploymentFlags: {
    get: FunctionReference<
      "query",
      "public",
      {},
      { admin: boolean; authRequired: boolean; inspection: boolean }
    >;
  };
  folios: {
    request: FunctionReference<
      "mutation",
      "public",
      {
        folioId: string;
        inspect?: boolean;
        requestId?: string;
        visitorId?: string;
      },
      null
    >;
  };
  guides: {
    dismiss: FunctionReference<
      "mutation",
      "public",
      { guideId: string; visitorId?: string },
      null
    >;
    forSentenceSegment: FunctionReference<
      "query",
      "public",
      { segmentIndex: number; sentenceId: string; visitorId?: string },
      null | { guideId: string }
    >;
    get: FunctionReference<
      "query",
      "public",
      { facetFilter?: string; guideId: string; visitorId?: string },
      null | {
        beats: Array<{ body: string; heading: string }>;
        breadcrumb: Array<{
          guideId: string;
          nativeTerm?: string;
          title: string;
        }>;
        children: Array<{
          encounterCount: number;
          encounterFacet?: string;
          guideId: string;
          isSecondary: boolean;
          level?: string;
          nativeTerm?: string;
          oneLiner: string;
          shortCode?: string;
          title: string;
        }>;
        encounters: Array<{
          attestationId: Id<"attestations">;
          facetKey: string;
          memberSegmentIndices: Array<number>;
          memberTexts: Array<string>;
          origin:
            | { kind: "Scroll" }
            | {
                canonicalForm: string;
                emojiDescription: string;
                kind: "Definition";
                readingId: Id<"readings">;
                reflexive: null | {
                  governedCase: null | "Acc" | "Dat";
                  preposition: null | string;
                  status: "Required" | "Optional";
                };
              }
            | {
                canonicalForm: string;
                emojiDescription: string;
                kind: "Breakdown";
                readingId: Id<"readings">;
                reflexive: null | {
                  governedCase: null | "Acc" | "Dat";
                  preposition: null | string;
                  status: "Required" | "Optional";
                };
              };
          salient: boolean;
          scrollId: Id<"scrolls">;
          segments: Array<{
            fusionGroup?: number;
            gender?: "Fem" | "Masc" | "Neut" | "Com";
            kind:
              "ResolvableText" | "OpaqueText" | "Whitespace" | "Punctuation";
            text: string;
          }>;
          sentenceId?: Id<"sentences">;
          sentencePosition: number;
          sentenceSnippet: string;
          target:
            | {
                focusAttestationId: Id<"attestations">;
                kind: "Scroll";
                scrollId: Id<"scrolls">;
                title: string;
              }
            | { kind: "Reading"; readingId: Id<"readings"> };
        }>;
        examples: Array<{
          contrast?: {
            gloss: string;
            literal?: string;
            plainTarget?: string;
            tokens: Array<{
              morphHint?:
                | { kind: "root"; pattern?: string; root: string }
                | { expr: string; kind: "decomp" };
              pitch?: string;
              role?:
                | "trigger"
                | "effect"
                | "contrast"
                | "masculine"
                | "feminine"
                | "neuter"
                | "common";
              segments?: Array<{
                reading?: string;
                readingMark?: {
                  end: number;
                  role:
                    | "trigger"
                    | "effect"
                    | "contrast"
                    | "masculine"
                    | "feminine"
                    | "neuter"
                    | "common";
                  start: number;
                };
                role?:
                  | "trigger"
                  | "effect"
                  | "contrast"
                  | "masculine"
                  | "feminine"
                  | "neuter"
                  | "common";
                text: string;
              }>;
              text: string;
            }>;
            translit?: string;
            ungrammatical?: true;
            variety?: string;
          };
          gloss: string;
          literal?: string;
          plainTarget?: string;
          tokens: Array<{
            morphHint?:
              | { kind: "root"; pattern?: string; root: string }
              | { expr: string; kind: "decomp" };
            pitch?: string;
            role?:
              | "trigger"
              | "effect"
              | "contrast"
              | "masculine"
              | "feminine"
              | "neuter"
              | "common";
            segments?: Array<{
              reading?: string;
              readingMark?: {
                end: number;
                role:
                  | "trigger"
                  | "effect"
                  | "contrast"
                  | "masculine"
                  | "feminine"
                  | "neuter"
                  | "common";
                start: number;
              };
              role?:
                | "trigger"
                | "effect"
                | "contrast"
                | "masculine"
                | "feminine"
                | "neuter"
                | "common";
              text: string;
            }>;
            text: string;
          }>;
          translit?: string;
          ungrammatical?: true;
          variety?: string;
        }>;
        externalLinks?: Array<{
          label: string;
          language?: string;
          source: string;
          url: string;
        }>;
        guideId: string;
        hasAnchors: boolean;
        l1Contrast?: string;
        language: string;
        level?: "A1" | "A2" | "B1" | "B2" | "C1";
        locale: "en" | "ru";
        oneLiner: string;
        personalAnnotation: string;
        relatedGuides: Array<{
          guideId: string;
          level?: string;
          oneLiner: string;
          title: string;
        }>;
        scope: "LexicalUsage" | "Grammar" | "Orthography" | "Contrast";
        seenCount: number;
        siblings: Array<{
          guideId: string;
          isCurrent: boolean;
          nativeTerm?: string;
          shortCode?: string;
          title: string;
        }>;
        status: "New" | "Seen" | "Dismissed" | "Reopened";
        tables?: Array<{
          calloutChips?: Array<{
            plain?: string;
            tokens: Array<{
              morphHint?:
                | { kind: "root"; pattern?: string; root: string }
                | { expr: string; kind: "decomp" };
              pitch?: string;
              role?:
                | "trigger"
                | "effect"
                | "contrast"
                | "masculine"
                | "feminine"
                | "neuter"
                | "common";
              segments?: Array<{
                reading?: string;
                readingMark?: {
                  end: number;
                  role:
                    | "trigger"
                    | "effect"
                    | "contrast"
                    | "masculine"
                    | "feminine"
                    | "neuter"
                    | "common";
                  start: number;
                };
                role?:
                  | "trigger"
                  | "effect"
                  | "contrast"
                  | "masculine"
                  | "feminine"
                  | "neuter"
                  | "common";
                text: string;
              }>;
              text: string;
            }>;
          }>;
          caption?: string;
          collapsible?: { defaultOpen?: boolean; label: string };
          columns: Array<{
            label: string;
            shortHeader?: string;
            sublabel?: string;
            tone?:
              | "neutral"
              | "trigger"
              | "effect"
              | "contrast"
              | "masculine"
              | "feminine"
              | "neuter"
              | "common";
          }>;
          groupHeaders?: Array<{ colSpan: number; label: string }>;
          id?: string;
          rows: Array<{
            cells: Array<{
              colSpan?: number;
              emphasis?:
                | "baseline"
                | "changed"
                | "accent"
                | "note"
                | "masculine"
                | "feminine"
                | "neuter"
                | "common";
              plain?: string;
              sublabel?: string;
              target?: {
                plain?: string;
                tokens: Array<{
                  morphHint?:
                    | { kind: "root"; pattern?: string; root: string }
                    | { expr: string; kind: "decomp" };
                  pitch?: string;
                  role?:
                    | "trigger"
                    | "effect"
                    | "contrast"
                    | "masculine"
                    | "feminine"
                    | "neuter"
                    | "common";
                  segments?: Array<{
                    reading?: string;
                    readingMark?: {
                      end: number;
                      role:
                        | "trigger"
                        | "effect"
                        | "contrast"
                        | "masculine"
                        | "feminine"
                        | "neuter"
                        | "common";
                      start: number;
                    };
                    role?:
                      | "trigger"
                      | "effect"
                      | "contrast"
                      | "masculine"
                      | "feminine"
                      | "neuter"
                      | "common";
                    text: string;
                  }>;
                  text: string;
                }>;
              };
              targetGuideId?: string;
              text?: string;
              translit?: string;
              unvoweledVisibility?: "visible" | "hidden";
            }>;
            label?: string;
            rowGroup?: string;
            sublabel?: string;
            targetGuideId?: string;
            tone?:
              | "neutral"
              | "trigger"
              | "effect"
              | "contrast"
              | "masculine"
              | "feminine"
              | "neuter"
              | "common";
          }>;
          scriptMode?: "pointed-toggle" | "dual-inline";
          takeaway?: string;
        }>;
        taxonomy?: {
          nativeTerm?: string;
          nativeTermTranslit?: string;
          order: number;
          parentId?: string;
          role: "category" | "group" | "feature";
          secondaryParentIds?: Array<string>;
          shortCode?: string;
        };
        title: string;
      }
    >;
    getMorphemeAccumulator: FunctionReference<
      "query",
      "public",
      { guideId: string; visitorId?: string },
      null | {
        bands: Array<{
          bandId: string;
          exceptionCount: number;
          facetEncounterCount?: number;
          facetKey?: string;
          hiddenEarnedCount: number;
          label: string;
          metSlotCount: number;
          note?: string;
          order: number;
          shortLabel: string;
          skeletonSlotCount: number;
          slots: Array<{
            canonicalForm: string;
            certainty:
              "always" | "usually" | "split" | "inherits" | "conditional";
            condition?: string;
            exceptions: Array<{
              canonicalForm: string;
              emojiDescription: string;
              encounterCount: number;
              gender?: string;
              gloss?: string;
              lemmaKind: string;
              readingId: Id<"readings">;
              target: { kind: "Reading"; readingId: Id<"readings"> };
            }>;
            gloss: string;
            kind: string;
            met: boolean;
            morphemeKey: string;
            slotVisibility: "skeleton" | "earned";
            target: {
              canonicalForm: string;
              family: "Morpheme";
              formKind: string;
              kind: "Lens";
              language: "de" | "nl";
              lensKind: "hub";
            };
            totalWordCount: number;
            words: Array<{
              canonicalForm: string;
              emojiDescription: string;
              encounterCount: number;
              gender?: string;
              gloss?: string;
              lemmaKind: string;
              readingId: Id<"readings">;
              target: { kind: "Reading"; readingId: Id<"readings"> };
            }>;
          }>;
          source: "morpheme" | "facet";
          tone?:
            | "neutral"
            | "trigger"
            | "effect"
            | "contrast"
            | "masculine"
            | "feminine"
            | "neuter"
            | "common";
          totalWordCount: number;
          visibility: "skeleton" | "earned";
        }>;
        guideId: string;
        language: string;
        locale: "en" | "ru";
      }
    >;
    listForLanguage: FunctionReference<
      "query",
      "public",
      { language: string; visitorId?: string },
      Array<{
        encounterCount: number;
        guideId: string;
        hasAnchors: boolean;
        language: string;
        level?: string;
        locale: "en" | "ru";
        oneLiner: string;
        scope: string;
        status: "New" | "Seen" | "Dismissed" | "Reopened";
        taxonomy?: {
          nativeTerm?: string;
          nativeTermTranslit?: string;
          order: number;
          parentId?: string;
          role: "category" | "group" | "feature";
          secondaryParentIds?: Array<string>;
          shortCode?: string;
        };
        title: string;
      }>
    >;
    recordSeen: FunctionReference<
      "mutation",
      "public",
      { guideId: string; scrollId?: Id<"scrolls">; visitorId?: string },
      { seenCount: number; status: "Seen" | "Dismissed" | "Reopened" }
    >;
    reopen: FunctionReference<
      "mutation",
      "public",
      { guideId: string; visitorId?: string },
      null
    >;
  };
  knowledgeGeneration: {
    ensureForReading: FunctionReference<
      "mutation",
      "public",
      {
        attestationId?: Id<"attestations">;
        readingId: Id<"readings">;
        visitorId?: string;
      },
      boolean
    >;
  };
  knowledgeSettings: {
    get: FunctionReference<
      "query",
      "public",
      { visitorId?: string },
      {
        definition: boolean;
        explanationLanguage?: "en" | "ru";
        semanticRelations: Record<string, boolean>;
        transcription: boolean;
        translations: { en: boolean; ru: boolean };
      }
    >;
    update: FunctionReference<
      "mutation",
      "public",
      {
        settings: {
          definition: boolean;
          explanationLanguage?: "en" | "ru";
          semanticRelations: Record<string, boolean>;
          transcription: boolean;
          translations: { en: boolean; ru: boolean };
        };
        visitorId?: string;
      },
      {
        definition: boolean;
        explanationLanguage?: "en" | "ru";
        semanticRelations: Record<string, boolean>;
        transcription: boolean;
        translations: { en: boolean; ru: boolean };
      }
    >;
  };
  lenses: {
    getComparativeLens: FunctionReference<
      "query",
      "public",
      {
        axis: "causativeOf" | "converse" | "antonym";
        language: string;
        showUnmetGaps?: boolean;
        visitorId?: string;
      },
      {
        axis: "causativeOf" | "converse" | "antonym";
        encounteredCount: number;
        leftHeader: string;
        pairs: Array<{
          bothEncountered: boolean;
          left: {
            canonicalForm: string;
            emojiDescription?: string;
            encounterCount: number;
            gender?: string;
            gloss?: string;
            isEncountered: boolean;
            kind: string;
            lemmaId?: Id<"lemmas">;
            pragmatics: {
              attitude?:
                "Pejorative" | "Jocular" | "Euphemistic" | "Affectionate";
              register?:
                | "Vulgar"
                | "Slang"
                | "Colloquial"
                | "Neutral"
                | "Formal"
                | "Literary"
                | "Archaic";
              variety?: Array<
                | "DE"
                | "AT"
                | "CH"
                | "NL"
                | "BE"
                | "US"
                | "GB"
                | "AU"
                | "MSA"
                | "Classical"
                | "EGY"
                | "LEV"
                | "GLF"
                | "MAG"
                | "Yleiskieli"
                | "Puhekieli"
                | "StadinSlangi"
                | "Tokyo"
                | "Kansai"
              >;
            };
            readingId?: Id<"readings">;
            readingKey?: string;
            valencySummary?: Array<string>;
          };
          pairKey: string;
          right: {
            canonicalForm: string;
            emojiDescription?: string;
            encounterCount: number;
            gender?: string;
            gloss?: string;
            isEncountered: boolean;
            kind: string;
            lemmaId?: Id<"lemmas">;
            pragmatics: {
              attitude?:
                "Pejorative" | "Jocular" | "Euphemistic" | "Affectionate";
              register?:
                | "Vulgar"
                | "Slang"
                | "Colloquial"
                | "Neutral"
                | "Formal"
                | "Literary"
                | "Archaic";
              variety?: Array<
                | "DE"
                | "AT"
                | "CH"
                | "NL"
                | "BE"
                | "US"
                | "GB"
                | "AU"
                | "MSA"
                | "Classical"
                | "EGY"
                | "LEV"
                | "GLF"
                | "MAG"
                | "Yleiskieli"
                | "Puhekieli"
                | "StadinSlangi"
                | "Tokyo"
                | "Kansai"
              >;
            };
            readingId?: Id<"readings">;
            readingKey?: string;
            valencySummary?: Array<string>;
          };
        }>;
        rightHeader: string;
        subtitle: string;
        title: string;
        totalCount: number;
      }
    >;
    getFacetedLens: FunctionReference<
      "query",
      "public",
      {
        facetKey?: string;
        language: string;
        lensId:
          | "konnektoren"
          | "modalpartikeln"
          | "adpositions"
          | "wh-adverbs"
          | "government";
        showUnmetGaps?: boolean;
        visitorId?: string;
      },
      {
        columns: Array<{ key: string; label: string; values: Array<string> }>;
        encounteredCount: number;
        explanationLanguage: "en" | "ru";
        facetKey?: string;
        lensId:
          | "konnektoren"
          | "modalpartikeln"
          | "adpositions"
          | "wh-adverbs"
          | "government";
        rows: Array<{
          canonicalForm: string;
          displayForm: string;
          emojiDescription?: string;
          encounterCount: number;
          facets: Record<string, Array<string>>;
          gloss?: string;
          isAuthored: boolean;
          isEncountered: boolean;
          kind: string;
          pragmatics: {
            attitude?:
              "Pejorative" | "Jocular" | "Euphemistic" | "Affectionate";
            register?:
              | "Vulgar"
              | "Slang"
              | "Colloquial"
              | "Neutral"
              | "Formal"
              | "Literary"
              | "Archaic";
            variety?: Array<
              | "DE"
              | "AT"
              | "CH"
              | "NL"
              | "BE"
              | "US"
              | "GB"
              | "AU"
              | "MSA"
              | "Classical"
              | "EGY"
              | "LEV"
              | "GLF"
              | "MAG"
              | "Yleiskieli"
              | "Puhekieli"
              | "StadinSlangi"
              | "Tokyo"
              | "Kansai"
            >;
          };
          readingId?: Id<"readings">;
          readingKey?: string;
          rowKey: string;
          seeGuideId?: string;
          usageTip?: string;
          valencySummary?: Array<string>;
        }>;
        subtitle: string;
        title: string;
        totalCount: number;
      }
    >;
    getHubSpokeLens: FunctionReference<
      "query",
      "public",
      {
        canonicalForm: string;
        family?: string;
        kind?: string;
        language: string;
        shadowId?: Id<"shadows">;
        visitorId?: string;
      },
      {
        asHeadCount: number;
        asModifierCount: number;
        canonicalForm: string;
        defaultHeadedness?: "rightmost" | "leftmost" | "none";
        encounteredCount: number;
        explanationLanguage: "en" | "ru";
        family: string;
        formations: Array<{
          formations: Array<{
            canonicalForm: string;
            emojiDescription: string;
            encounterCount?: number;
            gender?: string;
            gloss?: string;
            headRole?: "head" | "modifier" | null;
            hopDepth?: number;
            kind: string;
            readingId: Id<"readings">;
            reflexive: null | {
              governedCase: null | "Acc" | "Dat";
              preposition: null | string;
              status: "Required" | "Optional";
            };
            separabilityGroup?: "separable" | "inseparable";
            target: { kind: "Reading"; readingId: Id<"readings"> };
            viaCanonicalForm?: string;
          }>;
          group:
            "Prefixed" | "Compounds" | "Derivations" | "Sourced" | "Phrases";
        }>;
        kind: string;
        language: string;
        morphemeHeader?: {
          allomorphs?: Array<string>;
          coreFunction: string;
          examples: Array<string>;
          formalCues?: Array<{
            bandId: string;
            bandLabel: string;
            certainty:
              "always" | "usually" | "split" | "inherits" | "conditional";
            condition?: string;
            guideId: string;
            guideTitle: string;
            label: string;
            target: {
              bandId: string;
              guideId: string;
              kind: "Guide";
              title: string;
            };
            tone?:
              | "neutral"
              | "trigger"
              | "effect"
              | "contrast"
              | "masculine"
              | "feminine"
              | "neuter"
              | "common";
          }>;
          gloss: string;
          parts?: Array<{
            canonicalForm: string;
            gloss?: string;
            kind: string;
            target: {
              canonicalForm: string;
              family: "Morpheme";
              formKind: string;
              kind: "Lens";
              language: "de" | "nl";
              lensKind: "hub";
            };
          }>;
          seeGuideId?: string;
          seeGuideTitle?: string;
          senses?: Array<{
            coreFunction: string;
            derivedGender?: string;
            derivedPos?: string;
            examples: Array<string>;
            formalCues?: Array<{
              bandId: string;
              bandLabel: string;
              certainty:
                "always" | "usually" | "split" | "inherits" | "conditional";
              condition?: string;
              guideId: string;
              guideTitle: string;
              label: string;
              target: {
                bandId: string;
                guideId: string;
                kind: "Guide";
                title: string;
              };
              tone?:
                | "neutral"
                | "trigger"
                | "effect"
                | "contrast"
                | "masculine"
                | "feminine"
                | "neuter"
                | "common";
            }>;
            gloss: string;
            label?: string;
            readingHint?: string;
          }>;
          separability?: string;
          showFormations?: boolean;
        };
        rootHeader?: {
          baseLexemes: Array<{
            canonicalForm: string;
            emojiDescription: string;
            encounterCount?: number;
            gender?: string;
            gloss?: string;
            kind: string;
            readingId: Id<"readings">;
            target: { kind: "Reading"; readingId: Id<"readings"> };
          }>;
          rootFamilyModel: string;
          rootShadowId?: Id<"shadows">;
          storedLemmaId?: Id<"lemmas">;
          storedReadings: Array<{
            definition?: string;
            emojiDescription: string;
            gloss?: string;
            readingId: Id<"readings">;
          }>;
          truncatedAtDepth?: number;
        };
        totalCount: number;
      }
    >;
    getMatrixLens: FunctionReference<
      "query",
      "public",
      {
        language: string;
        lensId: "pronominaladverbien" | "de-posture-motion";
        showUnmetGaps?: boolean;
        visitorId?: string;
      },
      {
        columnHeaders: Array<{ key: string; label: string; sublabel?: string }>;
        encounteredCount: number;
        explanationLanguage: "en" | "ru";
        lensId: "pronominaladverbien" | "de-posture-motion";
        rows: Array<{
          cells: Array<{
            chips: Array<{
              canonicalForm: string;
              chipKey: string;
              displayForm: string;
              emojiDescription?: string;
              encounterCount: number;
              gloss?: string;
              isAuthored: boolean;
              isEncountered: boolean;
              lemmaId?: Id<"lemmas">;
              pragmatics: {
                attitude?:
                  "Pejorative" | "Jocular" | "Euphemistic" | "Affectionate";
                register?:
                  | "Vulgar"
                  | "Slang"
                  | "Colloquial"
                  | "Neutral"
                  | "Formal"
                  | "Literary"
                  | "Archaic";
                variety?: Array<
                  | "DE"
                  | "AT"
                  | "CH"
                  | "NL"
                  | "BE"
                  | "US"
                  | "GB"
                  | "AU"
                  | "MSA"
                  | "Classical"
                  | "EGY"
                  | "LEV"
                  | "GLF"
                  | "MAG"
                  | "Yleiskieli"
                  | "Puhekieli"
                  | "StadinSlangi"
                  | "Tokyo"
                  | "Kansai"
                >;
              };
              readingId?: Id<"readings">;
              readingKey?: string;
              senseCount: number;
              separability?: "Sep" | "Insep";
            }>;
            columnKey: string;
          }>;
          label: string;
          rowKey: string;
          sublabel?: string;
        }>;
        subtitle: string;
        title: string;
        totalCount: number;
      }
    >;
    listLenses: FunctionReference<
      "query",
      "public",
      { language: string; visitorId?: string },
      {
        closedClass: Array<{
          badge?: string;
          encounteredCount: number;
          id: string;
          lensKind: "matrix" | "faceted" | "comparative" | "hubSpoke";
          param?: string;
          subtitle: string;
          title: string;
          totalCount: number;
        }>;
        comparativeAxes: Array<{
          badge?: string;
          encounteredCount: number;
          id: string;
          lensKind: "matrix" | "faceted" | "comparative" | "hubSpoke";
          param?: string;
          subtitle: string;
          title: string;
          totalCount: number;
        }>;
        explanationLanguage: "en" | "ru";
        governmentFacets: Array<{
          facetKey: string;
          facetKind: string;
          label: string;
          readingCount: number;
          sampleForms: Array<string>;
        }>;
        language: string;
        morphemeHubs: Array<{
          canonicalForm: string;
          examples: Array<string>;
          gloss: string;
          kind: string;
          morphemeKey: string;
          separability?: string;
        }>;
        openMatrices: Array<{
          badge?: string;
          encounteredCount: number;
          id: string;
          lensKind: "matrix" | "faceted" | "comparative" | "hubSpoke";
          param?: string;
          subtitle: string;
          title: string;
          totalCount: number;
        }>;
      }
    >;
    materializeAuthoredLensReading: FunctionReference<
      "mutation",
      "public",
      { readingKey: string; visitorId?: string },
      null | Id<"readings">
    >;
  };
  library: {
    codex: FunctionReference<
      "query",
      "public",
      { sectionId: string; visitorId?: string },
      null | {
        doneScrolls: number;
        entries: Array<
          | {
              channelTitle?: string;
              doneScrolls?: number;
              durationMs?: number;
              fixture?: true;
              kind: "Section";
              language?: "de" | "en" | "he" | "nl";
              mediaKind?: "youtube";
              scrollCount?: number;
              sectionId: Id<"sections">;
              shelf?: true;
              status: "NotStarted" | "InProgress" | "Done";
              title: string;
              videoId?: string;
            }
          | {
              channelTitle?: string;
              createdAt: number;
              durationMs?: number;
              excerpt?: string;
              fixture?: true;
              kind: "Scroll";
              language: "de" | "en" | "he" | "nl";
              mediaKind?: "youtube";
              preview: string;
              scrollId: Id<"scrolls">;
              shelf?: true;
              sourceHost?: string;
              status: "NotStarted" | "InProgress" | "Done";
              timeRange?: { endMs: number; startMs: number };
              title: string;
              videoId?: string;
            }
        >;
        firstScroll: null | {
          scrollId: Id<"scrolls">;
          sections: Array<{ sectionId: Id<"sections">; title: string }>;
          title: string;
        };
        language?: "de" | "en" | "he" | "nl";
        lastRead: null | {
          scrollId: Id<"scrolls">;
          sections: Array<{ sectionId: Id<"sections">; title: string }>;
          title: string;
        };
        media?: {
          captionTrack?: string;
          channelTitle?: string;
          durationMs?: number;
          kind: "youtube";
          videoId: string;
        };
        scrollCount: number;
        sectionId: Id<"sections">;
        status: "NotStarted" | "InProgress" | "Done";
        title: string;
      }
    >;
    list: FunctionReference<
      "query",
      "public",
      { visitorId?: string },
      Array<
        | {
            channelTitle?: string;
            doneScrolls?: number;
            durationMs?: number;
            fixture?: true;
            kind: "Section";
            language?: "de" | "en" | "he" | "nl";
            mediaKind?: "youtube";
            scrollCount?: number;
            sectionId: Id<"sections">;
            shelf?: true;
            status: "NotStarted" | "InProgress" | "Done";
            title: string;
            videoId?: string;
          }
        | {
            channelTitle?: string;
            createdAt: number;
            durationMs?: number;
            excerpt?: string;
            fixture?: true;
            kind: "Scroll";
            language: "de" | "en" | "he" | "nl";
            mediaKind?: "youtube";
            preview: string;
            scrollId: Id<"scrolls">;
            shelf?: true;
            sourceHost?: string;
            status: "NotStarted" | "InProgress" | "Done";
            timeRange?: { endMs: number; startMs: number };
            title: string;
            videoId?: string;
          }
      >
    >;
    next: FunctionReference<
      "query",
      "public",
      { scrollId: string; visitorId?: string },
      null | {
        scrollId: Id<"scrolls">;
        sections: Array<{ sectionId: Id<"sections">; title: string }>;
        title: string;
      }
    >;
    open: FunctionReference<
      "mutation",
      "public",
      { scrollId: string; visitorId?: string },
      null
    >;
    progress: FunctionReference<
      "query",
      "public",
      { scrollId: string; visitorId?: string },
      { position: number; status: "NotStarted" | "InProgress" | "Done" }
    >;
    savePosition: FunctionReference<
      "mutation",
      "public",
      { position: number; scrollId: string; visitorId?: string },
      null
    >;
    setDone: FunctionReference<
      "mutation",
      "public",
      { done: boolean; scrollId: string; visitorId?: string },
      null
    >;
    title: FunctionReference<
      "query",
      "public",
      { id: string; kind: "Section" | "Scroll"; visitorId?: string },
      null | string
    >;
  };
  orchestration: {
    submitLink: FunctionReference<
      "action",
      "public",
      {
        inspectionVisitorId?: string;
        language?: "de" | "en" | "he" | "nl";
        link: string;
        visitorId?: string;
      },
      | { scrollId: Id<"scrolls">; status: "Accepted"; title: string }
      | { message: string; status: "Rejected" }
    >;
    submitText: FunctionReference<
      "action",
      "public",
      {
        inspectionVisitorId?: string;
        language?: "de" | "en" | "he" | "nl";
        sourceText: string;
        submissionKey: string;
        visitorId?: string;
      },
      | { scrollId: Id<"scrolls">; status: "Accepted" }
      | { message: string; status: "Rejected" }
    >;
  };
  personalAnnotations: {
    update: FunctionReference<
      "mutation",
      "public",
      { readingId: Id<"readings">; text: string; visitorId?: string },
      string
    >;
  };
  pronounExplanations: {
    forScroll: FunctionReference<
      "query",
      "public",
      { scrollId: string; visitorId?: string },
      Array<{
        antecedents: Array<{
          segments: Array<number>;
          sentenceId: Id<"sentences">;
        }>;
        pronoun: Array<number>;
        sentenceId: Id<"sentences">;
        state: "Pending" | "Resolved" | "Failed";
      }>
    >;
    request: FunctionReference<
      "mutation",
      "public",
      {
        inspect?: boolean;
        pronoun: Array<number>;
        requestId?: string;
        sentenceId: string;
        visitorId?: string;
      },
      { kind: "Asked" } | { kind: "Rejected"; message: string }
    >;
  };
  readingBlockLayouts: {
    getFamilyKind: FunctionReference<
      "query",
      "public",
      {
        route: { family: string; kind: string; targetLanguage: "de" | "nl" };
        visitorId?: string;
      },
      {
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
      }
    >;
    getLanguage: FunctionReference<
      "query",
      "public",
      { targetLanguage: "de" | "nl"; visitorId?: string },
      {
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
      }
    >;
    setFamilyKindBlockOrder: FunctionReference<
      "mutation",
      "public",
      {
        order: Array<
          | "Translations"
          | "Definition"
          | "Breakdown"
          | "Guide"
          | "Relations"
          | "Valency"
          | "PersonalAnnotation"
        >;
        route: { family: string; kind: string; targetLanguage: "de" | "nl" };
        visitorId?: string;
      },
      {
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
      }
    >;
    setFamilyKindBlockVisibility: FunctionReference<
      "mutation",
      "public",
      {
        blockKind:
          | "Translations"
          | "Definition"
          | "Breakdown"
          | "Guide"
          | "Relations"
          | "Valency"
          | "PersonalAnnotation";
        route: { family: string; kind: string; targetLanguage: "de" | "nl" };
        visible: boolean;
        visitorId?: string;
      },
      {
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
      }
    >;
    setLanguageBlockOrder: FunctionReference<
      "mutation",
      "public",
      {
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
        visitorId?: string;
      },
      {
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
      }
    >;
    setLanguageBlockVisibility: FunctionReference<
      "mutation",
      "public",
      {
        blockKind:
          | "Translations"
          | "Definition"
          | "Breakdown"
          | "Guide"
          | "Relations"
          | "Valency"
          | "PersonalAnnotation";
        targetLanguage: "de" | "nl";
        visible: boolean;
        visitorId?: string;
      },
      {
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
      }
    >;
  };
  readingNotes: {
    get: FunctionReference<
      "query",
      "public",
      {
        activeAttestationId?: Id<"attestations">;
        activeSurfaceId?: Id<"surfaces">;
        readingId: string;
        visitorId?: string;
      },
      null | {
        breakdown?: {
          constituents?: Array<{
            letters: string;
            parts?: Array<{
              candidateCount?: number;
              canonicalForm: string;
              emojiDescription?: string;
              family: string;
              gender?: string;
              gloss?: string;
              isEncountered?: boolean;
              kind: string;
              link:
                | null
                | {
                    kind: "Reading";
                    lemmaId: Id<"lemmas">;
                    readingId: Id<"readings">;
                  }
                | { kind: "Lemma"; lemmaId: Id<"lemmas"> }
                | { kind: "Shadow"; shadowId: Id<"shadows"> }
                | {
                    canonicalForm: string;
                    family: string;
                    formKind: string;
                    kind: "Lens";
                    language: "de" | "nl";
                    lensKind: "hub";
                    shadowId?: Id<"shadows">;
                  };
              morphemeMeta?: {
                derivedGender?: string;
                derivedPos?: string;
                hasStoredRootExplanation?: boolean;
                seeGuideId?: string;
                separability?: string;
                showFormations?: boolean;
              };
              state: "Resolved" | "Authored" | "Unmet" | "Ambiguous";
            }>;
            target?: {
              candidateCount?: number;
              canonicalForm: string;
              emojiDescription?: string;
              family: string;
              gender?: string;
              gloss?: string;
              isEncountered?: boolean;
              kind: string;
              link:
                | null
                | {
                    kind: "Reading";
                    lemmaId: Id<"lemmas">;
                    readingId: Id<"readings">;
                  }
                | { kind: "Lemma"; lemmaId: Id<"lemmas"> }
                | { kind: "Shadow"; shadowId: Id<"shadows"> }
                | {
                    canonicalForm: string;
                    family: string;
                    formKind: string;
                    kind: "Lens";
                    language: "de" | "nl";
                    lensKind: "hub";
                    shadowId?: Id<"shadows">;
                  };
              morphemeMeta?: {
                derivedGender?: string;
                derivedPos?: string;
                hasStoredRootExplanation?: boolean;
                seeGuideId?: string;
                separability?: string;
                showFormations?: boolean;
              };
              state: "Resolved" | "Authored" | "Unmet" | "Ambiguous";
            };
          }>;
          morphemes?: Array<{
            kind: string;
            letters: string;
            parts?: Array<{
              candidateCount?: number;
              canonicalForm: string;
              emojiDescription?: string;
              family: string;
              gender?: string;
              gloss?: string;
              isEncountered?: boolean;
              kind: string;
              link:
                | null
                | {
                    kind: "Reading";
                    lemmaId: Id<"lemmas">;
                    readingId: Id<"readings">;
                  }
                | { kind: "Lemma"; lemmaId: Id<"lemmas"> }
                | { kind: "Shadow"; shadowId: Id<"shadows"> }
                | {
                    canonicalForm: string;
                    family: string;
                    formKind: string;
                    kind: "Lens";
                    language: "de" | "nl";
                    lensKind: "hub";
                    shadowId?: Id<"shadows">;
                  };
              morphemeMeta?: {
                derivedGender?: string;
                derivedPos?: string;
                hasStoredRootExplanation?: boolean;
                seeGuideId?: string;
                separability?: string;
                showFormations?: boolean;
              };
              state: "Resolved" | "Authored" | "Unmet" | "Ambiguous";
            }>;
            target: null | {
              candidateCount?: number;
              canonicalForm: string;
              emojiDescription?: string;
              family: string;
              gender?: string;
              gloss?: string;
              isEncountered?: boolean;
              kind: string;
              link:
                | null
                | {
                    kind: "Reading";
                    lemmaId: Id<"lemmas">;
                    readingId: Id<"readings">;
                  }
                | { kind: "Lemma"; lemmaId: Id<"lemmas"> }
                | { kind: "Shadow"; shadowId: Id<"shadows"> }
                | {
                    canonicalForm: string;
                    family: string;
                    formKind: string;
                    kind: "Lens";
                    language: "de" | "nl";
                    lensKind: "hub";
                    shadowId?: Id<"shadows">;
                  };
              morphemeMeta?: {
                derivedGender?: string;
                derivedPos?: string;
                hasStoredRootExplanation?: boolean;
                seeGuideId?: string;
                separability?: string;
                showFormations?: boolean;
              };
              state: "Resolved" | "Authored" | "Unmet" | "Ambiguous";
            };
          }>;
        };
        breakdownText?: {
          heading?: string;
          language?: "de" | "en" | "he" | "nl" | "other";
          paragraph: number;
          plain?: true;
          position: number;
          segmentationFailed?: true;
          segments: Array<{
            attestationId?: Id<"attestations">;
            encountered: boolean;
            familiar?: true;
            fusionGroup?: number;
            gender?: "Fem" | "Masc" | "Neut" | "Com";
            index: number;
            kind:
              "ResolvableText" | "OpaqueText" | "Whitespace" | "Punctuation";
            resolutionState?: "Active" | "Unresolved" | "PermanentFailure";
            surface?: string;
            text: string;
            unit?: {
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
            };
          }>;
          sentenceId: Id<"sentences">;
          stitchedText: string;
          timeSpan?: { endMs: number; startMs: number };
        };
        concepts?: Array<{
          guideId: string;
          nativeTerm?: string;
          reason: string;
          shortLabel: string;
          title: string;
        }>;
        definitionText:
          | { state: "Absent" }
          | { state: "Pending" }
          | { state: "Plain" }
          | { failureMessage?: string; state: "Failed" }
          | {
              sentence: {
                heading?: string;
                language?: "de" | "en" | "he" | "nl" | "other";
                paragraph: number;
                plain?: true;
                position: number;
                segmentationFailed?: true;
                segments: Array<{
                  attestationId?: Id<"attestations">;
                  encountered: boolean;
                  familiar?: true;
                  fusionGroup?: number;
                  gender?: "Fem" | "Masc" | "Neut" | "Com";
                  index: number;
                  kind:
                    | "ResolvableText"
                    | "OpaqueText"
                    | "Whitespace"
                    | "Punctuation";
                  resolutionState?:
                    "Active" | "Unresolved" | "PermanentFailure";
                  surface?: string;
                  text: string;
                  unit?: {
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
                  };
                }>;
                sentenceId: Id<"sentences">;
                stitchedText: string;
                timeSpan?: { endMs: number; startMs: number };
              };
              state: "Ready";
            };
        encounterSummary?: {
          capped: boolean;
          count: number;
          scrollCount: number;
        };
        explanationLanguage?: "en" | "ru";
        expletive?: null | { pronoun: string; status: "Required" | "Optional" };
        formations?: Array<{
          formations: Array<{
            canonicalForm: string;
            emojiDescription: string;
            encounterCount?: number;
            gender?: string;
            gloss?: string;
            headRole?: "head" | "modifier" | null;
            hopDepth?: number;
            kind: string;
            readingId: Id<"readings">;
            reflexive: null | {
              governedCase: null | "Acc" | "Dat";
              preposition: null | string;
              status: "Required" | "Optional";
            };
            separabilityGroup?: "separable" | "inseparable";
            target: { kind: "Reading"; readingId: Id<"readings"> };
            viaCanonicalForm?: string;
          }>;
          group:
            "Prefixed" | "Compounds" | "Derivations" | "Sourced" | "Phrases";
        }>;
        grammaticalAlternatives: Array<{
          canonicalForm: string;
          feature: "case" | "person" | "number" | "gender";
          readingKey: string;
        }>;
        guides?: Array<{
          guideId: string;
          language: string;
          level: "A1" | "A2" | "B1" | "B2" | "C1";
          locale: "en" | "ru";
          oneLiner: string;
          scope: "LexicalUsage" | "Grammar" | "Orthography" | "Contrast";
          status: "New" | "Seen" | "Dismissed" | "Reopened";
          surfaceOnFront: boolean;
          title: string;
        }>;
        kind: "Reading";
        knowledge: {
          attitude?: "Pejorative" | "Jocular" | "Euphemistic" | "Affectionate";
          breakdown?: {
            constituents?: Array<
              | {
                  letters: string;
                  target?:
                    | {
                        canonicalForm: string;
                        coreFeatures: Record<
                          string,
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        syncretic?: Array<string>;
                        syncretized?: Array<{
                          canonicalForm: string;
                          coreFeatures: Record<
                            string,
                            | null
                            | string
                            | Array<string>
                            | { mixed: Array<string> }
                          >;
                          family: string;
                          kind: string;
                          language: "de" | "en" | "he" | "nl";
                          unitKind: "Lemma";
                        }>;
                        unitKind: "Lemma";
                      }
                    | {
                        canonicalForm: string;
                        family: string;
                        kind: string;
                        language: string;
                      };
                }
              | {
                  letters: string;
                  parts: Array<
                    | {
                        canonicalForm: string;
                        coreFeatures: Record<
                          string,
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        syncretic?: Array<string>;
                        syncretized?: Array<{
                          canonicalForm: string;
                          coreFeatures: Record<
                            string,
                            | null
                            | string
                            | Array<string>
                            | { mixed: Array<string> }
                          >;
                          family: string;
                          kind: string;
                          language: "de" | "en" | "he" | "nl";
                          unitKind: "Lemma";
                        }>;
                        unitKind: "Lemma";
                      }
                    | {
                        canonicalForm: string;
                        family: string;
                        kind: string;
                        language: string;
                      }
                  >;
                }
            >;
            headPieceIndex?: number | null;
            morphemes?: Array<
              | {
                  letters: string;
                  target?:
                    | {
                        canonicalForm: string;
                        coreFeatures: Record<
                          string,
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        syncretic?: Array<string>;
                        syncretized?: Array<{
                          canonicalForm: string;
                          coreFeatures: Record<
                            string,
                            | null
                            | string
                            | Array<string>
                            | { mixed: Array<string> }
                          >;
                          family: string;
                          kind: string;
                          language: "de" | "en" | "he" | "nl";
                          unitKind: "Lemma";
                        }>;
                        unitKind: "Lemma";
                      }
                    | {
                        canonicalForm: string;
                        family: string;
                        kind: string;
                        language: string;
                      };
                }
              | {
                  letters: string;
                  parts: Array<
                    | {
                        canonicalForm: string;
                        coreFeatures: Record<
                          string,
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        syncretic?: Array<string>;
                        syncretized?: Array<{
                          canonicalForm: string;
                          coreFeatures: Record<
                            string,
                            | null
                            | string
                            | Array<string>
                            | { mixed: Array<string> }
                          >;
                          family: string;
                          kind: string;
                          language: "de" | "en" | "he" | "nl";
                          unitKind: "Lemma";
                        }>;
                        unitKind: "Lemma";
                      }
                    | {
                        canonicalForm: string;
                        family: string;
                        kind: string;
                        language: string;
                      }
                  >;
                }
            >;
          };
          definition?: string;
          displayForm?: string;
          formulaRole?:
            | "Greeting"
            | "Farewell"
            | "Thanks"
            | "Apology"
            | "Sympathy"
            | "Request"
            | "Acknowledgment"
            | "Refusal"
            | "Reaction"
            | "Initiation"
            | "Transition";
          keigo?: "Plain" | "Polite" | "Honorific" | "Humble" | "PoliteHumble";
          locutionType?: "Idiom" | "Collocation";
          register?:
            | "Vulgar"
            | "Slang"
            | "Colloquial"
            | "Neutral"
            | "Formal"
            | "Literary"
            | "Archaic";
          sayingType?: { attribution?: string; type: "Proverb" | "WingedWord" };
          semanticRelations?:
            | {
                activeOf?: Array<{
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
                }>;
                antonym?: Array<{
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
                }>;
                baseVerbOf?: Array<{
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
                }>;
                causativeOf?: Array<{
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
                }>;
                converse?: Array<{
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
                }>;
                endonym?: Array<{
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
                }>;
                exonym?: Array<{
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
                }>;
                holonym?: Array<{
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
                }>;
                hypernym?: Array<{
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
                }>;
                hyponym?: Array<{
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
                }>;
                meronym?: Array<{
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
                }>;
                nearAntonym?: Array<{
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
                }>;
                nearSynonym?: Array<{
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
                }>;
                passiveOf?: Array<{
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
                }>;
                synonym?: Array<{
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
                }>;
                targetKind?: "lemma";
              }
            | {
                activeOf?: Array<{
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
                }>;
                antonym?: Array<{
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
                }>;
                baseVerbOf?: Array<{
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
                }>;
                causativeOf?: Array<{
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
                }>;
                converse?: Array<{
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
                }>;
                endonym?: Array<{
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
                }>;
                exonym?: Array<{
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
                }>;
                holonym?: Array<{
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
                }>;
                hypernym?: Array<{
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
                }>;
                hyponym?: Array<{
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
                }>;
                meronym?: Array<{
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
                }>;
                nearAntonym?: Array<{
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
                }>;
                nearSynonym?: Array<{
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
                }>;
                passiveOf?: Array<{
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
                }>;
                synonym?: Array<{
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
                }>;
                targetKind: "reading";
              }
            | {
                activeOf?: Array<
                  | {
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
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        unitKind: "Lemma";
                      }>;
                      unitKind: "Lemma";
                    }
                  | {
                      emojiDescription?: string;
                      lemma: {
                        canonicalForm: string;
                        coreFeatures: Record<
                          string,
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        syncretic?: Array<string>;
                        syncretized?: Array<{
                          canonicalForm: string;
                          coreFeatures: Record<
                            string,
                            | null
                            | string
                            | Array<string>
                            | { mixed: Array<string> }
                          >;
                          family: string;
                          kind: string;
                          language: "de" | "en" | "he" | "nl";
                          unitKind: "Lemma";
                        }>;
                        unitKind: "Lemma";
                      };
                      unitKind: "Reading";
                    }
                >;
                antonym?: Array<
                  | {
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
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        unitKind: "Lemma";
                      }>;
                      unitKind: "Lemma";
                    }
                  | {
                      emojiDescription?: string;
                      lemma: {
                        canonicalForm: string;
                        coreFeatures: Record<
                          string,
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        syncretic?: Array<string>;
                        syncretized?: Array<{
                          canonicalForm: string;
                          coreFeatures: Record<
                            string,
                            | null
                            | string
                            | Array<string>
                            | { mixed: Array<string> }
                          >;
                          family: string;
                          kind: string;
                          language: "de" | "en" | "he" | "nl";
                          unitKind: "Lemma";
                        }>;
                        unitKind: "Lemma";
                      };
                      unitKind: "Reading";
                    }
                >;
                baseVerbOf?: Array<
                  | {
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
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        unitKind: "Lemma";
                      }>;
                      unitKind: "Lemma";
                    }
                  | {
                      emojiDescription?: string;
                      lemma: {
                        canonicalForm: string;
                        coreFeatures: Record<
                          string,
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        syncretic?: Array<string>;
                        syncretized?: Array<{
                          canonicalForm: string;
                          coreFeatures: Record<
                            string,
                            | null
                            | string
                            | Array<string>
                            | { mixed: Array<string> }
                          >;
                          family: string;
                          kind: string;
                          language: "de" | "en" | "he" | "nl";
                          unitKind: "Lemma";
                        }>;
                        unitKind: "Lemma";
                      };
                      unitKind: "Reading";
                    }
                >;
                causativeOf?: Array<
                  | {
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
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        unitKind: "Lemma";
                      }>;
                      unitKind: "Lemma";
                    }
                  | {
                      emojiDescription?: string;
                      lemma: {
                        canonicalForm: string;
                        coreFeatures: Record<
                          string,
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        syncretic?: Array<string>;
                        syncretized?: Array<{
                          canonicalForm: string;
                          coreFeatures: Record<
                            string,
                            | null
                            | string
                            | Array<string>
                            | { mixed: Array<string> }
                          >;
                          family: string;
                          kind: string;
                          language: "de" | "en" | "he" | "nl";
                          unitKind: "Lemma";
                        }>;
                        unitKind: "Lemma";
                      };
                      unitKind: "Reading";
                    }
                >;
                converse?: Array<
                  | {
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
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        unitKind: "Lemma";
                      }>;
                      unitKind: "Lemma";
                    }
                  | {
                      emojiDescription?: string;
                      lemma: {
                        canonicalForm: string;
                        coreFeatures: Record<
                          string,
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        syncretic?: Array<string>;
                        syncretized?: Array<{
                          canonicalForm: string;
                          coreFeatures: Record<
                            string,
                            | null
                            | string
                            | Array<string>
                            | { mixed: Array<string> }
                          >;
                          family: string;
                          kind: string;
                          language: "de" | "en" | "he" | "nl";
                          unitKind: "Lemma";
                        }>;
                        unitKind: "Lemma";
                      };
                      unitKind: "Reading";
                    }
                >;
                endonym?: Array<
                  | {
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
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        unitKind: "Lemma";
                      }>;
                      unitKind: "Lemma";
                    }
                  | {
                      emojiDescription?: string;
                      lemma: {
                        canonicalForm: string;
                        coreFeatures: Record<
                          string,
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        syncretic?: Array<string>;
                        syncretized?: Array<{
                          canonicalForm: string;
                          coreFeatures: Record<
                            string,
                            | null
                            | string
                            | Array<string>
                            | { mixed: Array<string> }
                          >;
                          family: string;
                          kind: string;
                          language: "de" | "en" | "he" | "nl";
                          unitKind: "Lemma";
                        }>;
                        unitKind: "Lemma";
                      };
                      unitKind: "Reading";
                    }
                >;
                exonym?: Array<
                  | {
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
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        unitKind: "Lemma";
                      }>;
                      unitKind: "Lemma";
                    }
                  | {
                      emojiDescription?: string;
                      lemma: {
                        canonicalForm: string;
                        coreFeatures: Record<
                          string,
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        syncretic?: Array<string>;
                        syncretized?: Array<{
                          canonicalForm: string;
                          coreFeatures: Record<
                            string,
                            | null
                            | string
                            | Array<string>
                            | { mixed: Array<string> }
                          >;
                          family: string;
                          kind: string;
                          language: "de" | "en" | "he" | "nl";
                          unitKind: "Lemma";
                        }>;
                        unitKind: "Lemma";
                      };
                      unitKind: "Reading";
                    }
                >;
                holonym?: Array<
                  | {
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
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        unitKind: "Lemma";
                      }>;
                      unitKind: "Lemma";
                    }
                  | {
                      emojiDescription?: string;
                      lemma: {
                        canonicalForm: string;
                        coreFeatures: Record<
                          string,
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        syncretic?: Array<string>;
                        syncretized?: Array<{
                          canonicalForm: string;
                          coreFeatures: Record<
                            string,
                            | null
                            | string
                            | Array<string>
                            | { mixed: Array<string> }
                          >;
                          family: string;
                          kind: string;
                          language: "de" | "en" | "he" | "nl";
                          unitKind: "Lemma";
                        }>;
                        unitKind: "Lemma";
                      };
                      unitKind: "Reading";
                    }
                >;
                hypernym?: Array<
                  | {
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
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        unitKind: "Lemma";
                      }>;
                      unitKind: "Lemma";
                    }
                  | {
                      emojiDescription?: string;
                      lemma: {
                        canonicalForm: string;
                        coreFeatures: Record<
                          string,
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        syncretic?: Array<string>;
                        syncretized?: Array<{
                          canonicalForm: string;
                          coreFeatures: Record<
                            string,
                            | null
                            | string
                            | Array<string>
                            | { mixed: Array<string> }
                          >;
                          family: string;
                          kind: string;
                          language: "de" | "en" | "he" | "nl";
                          unitKind: "Lemma";
                        }>;
                        unitKind: "Lemma";
                      };
                      unitKind: "Reading";
                    }
                >;
                hyponym?: Array<
                  | {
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
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        unitKind: "Lemma";
                      }>;
                      unitKind: "Lemma";
                    }
                  | {
                      emojiDescription?: string;
                      lemma: {
                        canonicalForm: string;
                        coreFeatures: Record<
                          string,
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        syncretic?: Array<string>;
                        syncretized?: Array<{
                          canonicalForm: string;
                          coreFeatures: Record<
                            string,
                            | null
                            | string
                            | Array<string>
                            | { mixed: Array<string> }
                          >;
                          family: string;
                          kind: string;
                          language: "de" | "en" | "he" | "nl";
                          unitKind: "Lemma";
                        }>;
                        unitKind: "Lemma";
                      };
                      unitKind: "Reading";
                    }
                >;
                meronym?: Array<
                  | {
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
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        unitKind: "Lemma";
                      }>;
                      unitKind: "Lemma";
                    }
                  | {
                      emojiDescription?: string;
                      lemma: {
                        canonicalForm: string;
                        coreFeatures: Record<
                          string,
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        syncretic?: Array<string>;
                        syncretized?: Array<{
                          canonicalForm: string;
                          coreFeatures: Record<
                            string,
                            | null
                            | string
                            | Array<string>
                            | { mixed: Array<string> }
                          >;
                          family: string;
                          kind: string;
                          language: "de" | "en" | "he" | "nl";
                          unitKind: "Lemma";
                        }>;
                        unitKind: "Lemma";
                      };
                      unitKind: "Reading";
                    }
                >;
                nearAntonym?: Array<
                  | {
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
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        unitKind: "Lemma";
                      }>;
                      unitKind: "Lemma";
                    }
                  | {
                      emojiDescription?: string;
                      lemma: {
                        canonicalForm: string;
                        coreFeatures: Record<
                          string,
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        syncretic?: Array<string>;
                        syncretized?: Array<{
                          canonicalForm: string;
                          coreFeatures: Record<
                            string,
                            | null
                            | string
                            | Array<string>
                            | { mixed: Array<string> }
                          >;
                          family: string;
                          kind: string;
                          language: "de" | "en" | "he" | "nl";
                          unitKind: "Lemma";
                        }>;
                        unitKind: "Lemma";
                      };
                      unitKind: "Reading";
                    }
                >;
                nearSynonym?: Array<
                  | {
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
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        unitKind: "Lemma";
                      }>;
                      unitKind: "Lemma";
                    }
                  | {
                      emojiDescription?: string;
                      lemma: {
                        canonicalForm: string;
                        coreFeatures: Record<
                          string,
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        syncretic?: Array<string>;
                        syncretized?: Array<{
                          canonicalForm: string;
                          coreFeatures: Record<
                            string,
                            | null
                            | string
                            | Array<string>
                            | { mixed: Array<string> }
                          >;
                          family: string;
                          kind: string;
                          language: "de" | "en" | "he" | "nl";
                          unitKind: "Lemma";
                        }>;
                        unitKind: "Lemma";
                      };
                      unitKind: "Reading";
                    }
                >;
                passiveOf?: Array<
                  | {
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
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        unitKind: "Lemma";
                      }>;
                      unitKind: "Lemma";
                    }
                  | {
                      emojiDescription?: string;
                      lemma: {
                        canonicalForm: string;
                        coreFeatures: Record<
                          string,
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        syncretic?: Array<string>;
                        syncretized?: Array<{
                          canonicalForm: string;
                          coreFeatures: Record<
                            string,
                            | null
                            | string
                            | Array<string>
                            | { mixed: Array<string> }
                          >;
                          family: string;
                          kind: string;
                          language: "de" | "en" | "he" | "nl";
                          unitKind: "Lemma";
                        }>;
                        unitKind: "Lemma";
                      };
                      unitKind: "Reading";
                    }
                >;
                synonym?: Array<
                  | {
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
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        unitKind: "Lemma";
                      }>;
                      unitKind: "Lemma";
                    }
                  | {
                      emojiDescription?: string;
                      lemma: {
                        canonicalForm: string;
                        coreFeatures: Record<
                          string,
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        syncretic?: Array<string>;
                        syncretized?: Array<{
                          canonicalForm: string;
                          coreFeatures: Record<
                            string,
                            | null
                            | string
                            | Array<string>
                            | { mixed: Array<string> }
                          >;
                          family: string;
                          kind: string;
                          language: "de" | "en" | "he" | "nl";
                          unitKind: "Lemma";
                        }>;
                        unitKind: "Lemma";
                      };
                      unitKind: "Reading";
                    }
                >;
                targetKind: "mixed";
              };
          source?: {
            meaning?: "Verbal" | "Drifted";
            target:
              | {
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
                }
              | {
                  canonicalForm: string;
                  family: string;
                  kind: string;
                  language: string;
                };
          };
          stratum?: "Wago" | "Kango" | "Gairaigo" | "Hybrid";
          transcription?: string;
          translations?: {
            en?: Array<
              Array<{ kind: "Text" | "Preposition" | "Slot"; text: string }>
            >;
            ru?: Array<
              Array<{ kind: "Text" | "Preposition" | "Slot"; text: string }>
            >;
          };
          valency?: Array<
            Array<
              | { governedCase: string; kind: "Case" }
              | {
                  governedCase?: string;
                  kind: "Preposition";
                  preposition: {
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
                }
              | { kind: "Adverbial"; standIn: string }
              | { kind: "Predicative"; marker: string }
              | {
                  form: string;
                  kind: "Clause";
                  preposition?: {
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
                }
              | {
                  governedCase?: string;
                  kind: "Reflexive";
                  preposition?: {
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
                }
              | { kind: "Subject" | "DirectObject" | "IndirectObject" }
            >
          >;
          variety?: Array<
            | "DE"
            | "AT"
            | "CH"
            | "NL"
            | "BE"
            | "US"
            | "GB"
            | "AU"
            | "MSA"
            | "Classical"
            | "EGY"
            | "LEV"
            | "GLF"
            | "MAG"
            | "Yleiskieli"
            | "Puhekieli"
            | "StadinSlangi"
            | "Tokyo"
            | "Kansai"
          >;
        };
        knowledgeState: {
          activity: "Idle" | "Loading" | "Failed";
          failureMessage?: string;
          status: "Absent" | "Partial" | "Full";
        };
        knowledgeUpdatedAt: null | number;
        pendingRelations: Array<{
          displayFormHint?: string;
          locatorKey: string;
          relation:
            | "synonym"
            | "nearSynonym"
            | "antonym"
            | "nearAntonym"
            | "converse"
            | "causativeOf"
            | "baseVerbOf"
            | "passiveOf"
            | "activeOf"
            | "hypernym"
            | "hyponym"
            | "meronym"
            | "holonym"
            | "endonym"
            | "exonym";
          senseGlossHint?: string;
          target: { kind: "Shadow"; shadowId: Id<"shadows"> };
          targetCanonicalForm: string;
          targetFamily: string;
          targetKind: string;
          tier?: "tier1" | "tier2";
        }>;
        personalAnnotation: string;
        reading: {
          emojiDescription: string;
          lemma: {
            canonicalForm: string;
            coreFeatures: Record<
              string,
              null | string | Array<string> | { mixed: Array<string> }
            >;
            family: string;
            kind: string;
            language: "de" | "en" | "he" | "nl";
            lemmaId: Id<"lemmas">;
            ownerKey: string;
            ownerKind: "Lemma";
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
          ownerKey: string;
          ownerKind: "Reading";
          readingId: Id<"readings">;
          unitKind: "Reading";
        };
        reflexiveDrillDown?: {
          canonicalForm: string;
          emojiDescription: string;
          target: { kind: "Reading"; readingId: Id<"readings"> };
        };
        relations: Array<{
          encounterCount?: number;
          isEncountered?: boolean;
          provenance: "direct" | "inferred";
          relation:
            | "synonym"
            | "nearSynonym"
            | "antonym"
            | "nearAntonym"
            | "converse"
            | "causativeOf"
            | "baseVerbOf"
            | "passiveOf"
            | "activeOf"
            | "hypernym"
            | "hyponym"
            | "meronym"
            | "holonym"
            | "endonym"
            | "exonym";
          target:
            | { kind: "Lemma"; lemmaId: Id<"lemmas"> }
            | { kind: "Reading"; readingId: Id<"readings"> };
          targetAttitude?:
            "Pejorative" | "Jocular" | "Euphemistic" | "Affectionate";
          targetCanonicalForm: string;
          targetEmojiDescription?: string;
          targetGender?: string;
          targetGloss?: string;
          targetKind?: string;
          targetReadingId?: Id<"readings">;
          targetReflexive: null | {
            governedCase: null | "Acc" | "Dat";
            preposition: null | string;
            status: "Required" | "Optional";
          };
          targetRegister?:
            | "Vulgar"
            | "Slang"
            | "Colloquial"
            | "Neutral"
            | "Formal"
            | "Literary"
            | "Archaic";
          targetVariety?: Array<
            | "DE"
            | "AT"
            | "CH"
            | "NL"
            | "BE"
            | "US"
            | "GB"
            | "AU"
            | "MSA"
            | "Classical"
            | "EGY"
            | "LEV"
            | "GLF"
            | "MAG"
            | "Yleiskieli"
            | "Puhekieli"
            | "StadinSlangi"
            | "Tokyo"
            | "Kansai"
          >;
          tier?: "tier1" | "tier2";
        }>;
        relationsTruncated: boolean;
        sourceContexts: {
          continueCursor: string;
          isDone: boolean;
          page: Array<{
            attestationId: Id<"attestations">;
            memberSegmentIndices: Array<number>;
            memberTexts: Array<string>;
            origin:
              | { kind: "Scroll" }
              | {
                  canonicalForm: string;
                  emojiDescription: string;
                  kind: "Definition";
                  readingId: Id<"readings">;
                  reflexive: null | {
                    governedCase: null | "Acc" | "Dat";
                    preposition: null | string;
                    status: "Required" | "Optional";
                  };
                }
              | {
                  canonicalForm: string;
                  emojiDescription: string;
                  kind: "Breakdown";
                  readingId: Id<"readings">;
                  reflexive: null | {
                    governedCase: null | "Acc" | "Dat";
                    preposition: null | string;
                    status: "Required" | "Optional";
                  };
                };
            realizedCase?: "Acc" | "Dat" | "Gen";
            scrollId: Id<"scrolls">;
            segments: Array<{
              fusionGroup?: number;
              gender?: "Fem" | "Masc" | "Neut" | "Com";
              kind:
                "ResolvableText" | "OpaqueText" | "Whitespace" | "Punctuation";
              text: string;
            }>;
            sentenceId?: Id<"sentences">;
            sentencePosition: number;
            sentenceSnippet: string;
            target:
              | {
                  focusAttestationId: Id<"attestations">;
                  kind: "Scroll";
                  scrollId: Id<"scrolls">;
                  title: string;
                }
              | { kind: "Reading"; readingId: Id<"readings"> };
          }>;
        };
        sourceLinks?: Array<{
          meaning?: "Verbal" | "Drifted";
          relation: "source";
          target:
            | { kind: "Lemma"; lemmaId: Id<"lemmas"> }
            | { kind: "Shadow"; shadowId: Id<"shadows"> };
          targetCanonicalForm: string;
        }>;
        structuralReferences: Array<{
          aspect: "breakdown" | "source";
          descriptor: {
            canonicalForm: string;
            family: string;
            kind: string;
            language: string;
          };
          path: string;
          target: { kind: "Shadow"; shadowId: Id<"shadows"> };
        }>;
        target: { kind: "Reading"; readingId: Id<"readings"> };
        unpromotedIncomingCount?: number;
        usageTip?: {
          locale: "en" | "ru";
          seeGuideId?: string;
          seeGuideSubtitle?: string;
          seeGuideTitle?: string;
          tip: string;
        };
      }
    >;
    sourceContexts: FunctionReference<
      "query",
      "public",
      { cursor: string; readingId: string; visitorId?: string },
      null | {
        continueCursor: string;
        isDone: boolean;
        page: Array<{
          attestationId: Id<"attestations">;
          memberSegmentIndices: Array<number>;
          memberTexts: Array<string>;
          origin:
            | { kind: "Scroll" }
            | {
                canonicalForm: string;
                emojiDescription: string;
                kind: "Definition";
                readingId: Id<"readings">;
                reflexive: null | {
                  governedCase: null | "Acc" | "Dat";
                  preposition: null | string;
                  status: "Required" | "Optional";
                };
              }
            | {
                canonicalForm: string;
                emojiDescription: string;
                kind: "Breakdown";
                readingId: Id<"readings">;
                reflexive: null | {
                  governedCase: null | "Acc" | "Dat";
                  preposition: null | string;
                  status: "Required" | "Optional";
                };
              };
          realizedCase?: "Acc" | "Dat" | "Gen";
          scrollId: Id<"scrolls">;
          segments: Array<{
            fusionGroup?: number;
            gender?: "Fem" | "Masc" | "Neut" | "Com";
            kind:
              "ResolvableText" | "OpaqueText" | "Whitespace" | "Punctuation";
            text: string;
          }>;
          sentenceId?: Id<"sentences">;
          sentencePosition: number;
          sentenceSnippet: string;
          target:
            | {
                focusAttestationId: Id<"attestations">;
                kind: "Scroll";
                scrollId: Id<"scrolls">;
                title: string;
              }
            | { kind: "Reading"; readingId: Id<"readings"> };
        }>;
      }
    >;
  };
  resolutionInspection: {
    detail: FunctionReference<
      "query",
      "public",
      { requestId: string; visitorId?: string },
      null | {
        click: {
          _creationTime: number;
          _id: Id<"inspectionClicks">;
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
        };
        definitionTextState: string | null;
        finishedAt: number | null;
        knowledgeState: string | null;
        state: string;
      }
    >;
    list: FunctionReference<
      "query",
      "public",
      {
        generatingOnly?: boolean;
        paginationOpts: {
          cursor: string | null;
          endCursor?: string | null;
          id?: number;
          maximumBytesRead?: number;
          maximumRowsRead?: number;
          numItems: number;
        };
        visitorId?: string;
      },
      {
        continueCursor: string;
        isDone: boolean;
        page: Array<{
          _creationTime: number;
          _id: Id<"inspectionClicks">;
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
        }>;
        pageStatus?: "SplitRecommended" | "SplitRequired" | null;
        splitCursor?: string | null;
      }
    >;
    payload: FunctionReference<
      "query",
      "public",
      {
        paginationOpts: {
          cursor: string | null;
          endCursor?: string | null;
          id?: number;
          maximumBytesRead?: number;
          maximumRowsRead?: number;
          numItems: number;
        };
        stepId: Id<"inspectionSteps">;
        visitorId?: string;
      },
      {
        continueCursor: string;
        isDone: boolean;
        page: Array<{
          _creationTime: number;
          _id: Id<"inspectionPayloads">;
          part: number;
          stepId: Id<"inspectionSteps">;
          text: string;
        }>;
        pageStatus?: "SplitRecommended" | "SplitRequired" | null;
        splitCursor?: string | null;
      }
    >;
    recordSelectionTiming: FunctionReference<
      "mutation",
      "public",
      {
        durationMs: number;
        requestId: string;
        startedAt: number;
        visitorId?: string;
      },
      null
    >;
    steps: FunctionReference<
      "query",
      "public",
      {
        paginationOpts: {
          cursor: string | null;
          endCursor?: string | null;
          id?: number;
          maximumBytesRead?: number;
          maximumRowsRead?: number;
          numItems: number;
        };
        requestId: string;
        visitorId?: string;
      },
      {
        continueCursor: string;
        isDone: boolean;
        page: Array<{
          _creationTime: number;
          _id: Id<"inspectionSteps">;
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
        }>;
        pageStatus?: "SplitRecommended" | "SplitRequired" | null;
        splitCursor?: string | null;
      }
    >;
  };
  resolutionSessions: {
    getResolutionNote: FunctionReference<
      "query",
      "public",
      { requestId: string },
      null | {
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
        judged?: {
          coreFeatures: Record<
            string,
            null | string | Array<string> | { mixed: Array<string> }
          >;
          members: Array<{
            orthography: "Standard" | "Typo" | "Fused" | "Shorthand";
          }>;
        };
        kind: "ResolutionNote";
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
          | {
              attestationId: Id<"attestations">;
              canonical?: {
                attestationId: Id<"attestations">;
                lemmaId: Id<"lemmas">;
                normalizedSurface: string;
                readingId: Id<"readings">;
                steps: {
                  attestation: boolean;
                  lemma: boolean;
                  surface: boolean;
                };
                surfaceId: Id<"surfaces">;
                surfaceLanguage: "de" | "nl";
              };
              outcome: "Complete";
              progress: "Committing";
              readingId: Id<"readings">;
              state: "Terminal";
            }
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
              diagnosticId: string;
              failureCode:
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
              message: string;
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
        route: {
          clickedSegmentIndex: number;
          scrollId: Id<"scrolls">;
          selectedSegment: string;
          sentenceId: Id<"sentences">;
          stitchedText: string;
        };
        source: {
          memberSegmentIndices: Array<number>;
          scrollTitle: string;
          segments: Array<{
            kind:
              "ResolvableText" | "OpaqueText" | "Whitespace" | "Punctuation";
            text: string;
          }>;
        };
        target: { kind: "Resolution"; requestId: string };
        unit?: {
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
        };
        updatedAt: number;
      }
    >;
    retryResolution: FunctionReference<
      "mutation",
      "public",
      { requestId: string; visitorId?: string },
      { retried: boolean }
    >;
    selectSegment: FunctionReference<
      "mutation",
      "public",
      {
        clickedSegmentIndex: number;
        inspect?: boolean;
        requestId: string;
        sentenceId: Id<"sentences">;
        visitorId?: string;
      },
      | {
          canonical: {
            attestationId: Id<"attestations">;
            lemmaId: Id<"lemmas">;
            normalizedSurface: string;
            readingId: Id<"readings">;
            steps: { attestation: boolean; lemma: boolean; surface: boolean };
            surfaceId: Id<"surfaces">;
            surfaceLanguage: "de" | "nl";
          };
          kind: "Available";
        }
      | {
          activity: "Scheduled" | "Running" | "Terminal";
          deduplicated: boolean;
          kind: "Resolving";
          progress:
            | "Starting"
            | "RouteAvailable"
            | "GrammarAvailable"
            | "ReadingAvailable"
            | "Committing";
          requestId: string;
          unitRoute?:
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
          unitSegments?: Array<number>;
        }
    >;
  };
  reviewedNavigation: {
    followGrammaticalAlternative: FunctionReference<
      "mutation",
      "public",
      { readingKey: string; sourceReadingId: Id<"readings"> },
      Id<"readings">
    >;
  };
  routeNotes: {
    get: FunctionReference<
      "query",
      "public",
      {
        target:
          | {
              attestationId: Id<"attestations">;
              contextCursor?: string;
              kind: "Attestation";
            }
          | {
              activeAnalysisKey?: Id<"surfaces">;
              activeReadingId?: Id<"readings">;
              contextCursor?: string;
              kind: "Surface";
              language: "de" | "nl";
              normalizedSurface: string;
            }
          | { contextCursor?: string; kind: "Lemma"; lemmaId: Id<"lemmas"> };
        visitorId?: string;
      },
      | null
      | {
          auxiliaryDrillDowns?: Array<{
            canonicalForm: string;
            emojiDescription: string;
            target: { kind: "Reading"; readingId: Id<"readings"> };
          }>;
          concepts?: Array<{
            guideId: string;
            nativeTerm?: string;
            reason: string;
            shortLabel: string;
            title: string;
          }>;
          expletiveDrillDown?: {
            canonicalForm: string;
            emojiDescription: string;
            target: { kind: "Reading"; readingId: Id<"readings"> };
          };
          guides?: Array<{
            guideId: string;
            language: string;
            level: "A1" | "A2" | "B1" | "B2" | "C1";
            locale: "en" | "ru";
            oneLiner: string;
            scope: "LexicalUsage" | "Grammar" | "Orthography" | "Contrast";
            status: "New" | "Seen" | "Dismissed" | "Reopened";
            surfaceOnFront: boolean;
            title: string;
          }>;
          kind: "Attestation";
          presented: {
            auxiliaryEvidence?: Array<{
              canonicalForm: string;
              emojiDescription: string;
            }>;
            expletiveEvidence?:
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
            fusions: Array<{
              components: Array<{ span: string; surface: string }>;
              oneLiner: null | string;
              realized: Array<number>;
              spelling: string;
            }>;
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
            shorthands?: Array<{
              expansions: Array<string>;
              form: string;
              formula: string;
              kind: "Clitic" | "Abbreviation";
            }>;
            surface: {
              grundform: boolean | null;
              inflectionalFeatures: Record<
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
                family:
                  "Lexeme" | "Locution" | "Saying" | "Foreign" | "Morpheme";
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
              surfaceFeatures: { historicalStatus: null | "Archaic" };
            };
            valencyMembers: Array<number>;
          };
          reading: {
            emojiDescription?: string;
            expletive?: null | {
              pronoun: string;
              status: "Required" | "Optional";
            };
            reflexive: null | {
              governedCase: null | "Acc" | "Dat";
              preposition: null | string;
              status: "Required" | "Optional";
            };
            target: { kind: "Reading"; readingId: Id<"readings"> };
            valency: null | Array<
              Array<
                | { governedCase: string; kind: "Case" }
                | {
                    governedCase?: string;
                    kind: "Preposition";
                    preposition: {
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
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        unitKind: "Lemma";
                      }>;
                      unitKind: "Lemma";
                    };
                  }
                | { kind: "Adverbial"; standIn: string }
                | { kind: "Predicative"; marker: string }
                | {
                    form: string;
                    kind: "Clause";
                    preposition?: {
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
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        unitKind: "Lemma";
                      }>;
                      unitKind: "Lemma";
                    };
                  }
                | {
                    governedCase?: string;
                    kind: "Reflexive";
                    preposition?: {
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
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        unitKind: "Lemma";
                      }>;
                      unitKind: "Lemma";
                    };
                  }
                | { kind: "Subject" | "DirectObject" | "IndirectObject" }
              >
            >;
          };
          source: {
            memberSegmentIndices: Array<number>;
            origin:
              | { kind: "Scroll" }
              | {
                  canonicalForm: string;
                  emojiDescription: string;
                  kind: "Definition";
                  readingId: Id<"readings">;
                  reflexive: null | {
                    governedCase: null | "Acc" | "Dat";
                    preposition: null | string;
                    status: "Required" | "Optional";
                  };
                }
              | {
                  canonicalForm: string;
                  emojiDescription: string;
                  kind: "Breakdown";
                  readingId: Id<"readings">;
                  reflexive: null | {
                    governedCase: null | "Acc" | "Dat";
                    preposition: null | string;
                    status: "Required" | "Optional";
                  };
                };
            scrollId: Id<"scrolls">;
            segments: Array<{
              fusionGroup?: number;
              gender?: "Fem" | "Masc" | "Neut" | "Com";
              kind:
                "ResolvableText" | "OpaqueText" | "Whitespace" | "Punctuation";
              text: string;
            }>;
            sentenceId?: Id<"sentences">;
            sentencePosition: number;
            sentenceSnippet: string;
            target:
              | {
                  focusAttestationId: Id<"attestations">;
                  kind: "Scroll";
                  scrollId: Id<"scrolls">;
                  title: string;
                }
              | { kind: "Reading"; readingId: Id<"readings"> };
          };
          surfaceTarget: {
            kind: "Surface";
            language: "de" | "nl";
            normalizedSurface: string;
          };
          target: { attestationId: Id<"attestations">; kind: "Attestation" };
        }
      | {
          activeReading: null | {
            emojiDescription?: string;
            lemmaId: Id<"lemmas">;
            readingId: Id<"readings">;
            reflexive: null | {
              governedCase: null | "Acc" | "Dat";
              preposition: null | string;
              status: "Required" | "Optional";
            };
            valency: null | Array<
              Array<
                | { governedCase: string; kind: "Case" }
                | {
                    governedCase?: string;
                    kind: "Preposition";
                    preposition: {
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
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        unitKind: "Lemma";
                      }>;
                      unitKind: "Lemma";
                    };
                  }
                | { kind: "Adverbial"; standIn: string }
                | { kind: "Predicative"; marker: string }
                | {
                    form: string;
                    kind: "Clause";
                    preposition?: {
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
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        unitKind: "Lemma";
                      }>;
                      unitKind: "Lemma";
                    };
                  }
                | {
                    governedCase?: string;
                    kind: "Reflexive";
                    preposition?: {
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
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
                        >;
                        family: string;
                        kind: string;
                        language: "de" | "en" | "he" | "nl";
                        unitKind: "Lemma";
                      }>;
                      unitKind: "Lemma";
                    };
                  }
                | { kind: "Subject" | "DirectObject" | "IndirectObject" }
              >
            >;
          };
          analyses: Array<{
            analysisKey: Id<"surfaces">;
            concepts?: Array<{
              guideId: string;
              nativeTerm?: string;
              reason: string;
              shortLabel: string;
              title: string;
            }>;
            lemmaId: Id<"lemmas">;
            lemmaTarget: { kind: "Lemma"; lemmaId: Id<"lemmas"> };
            presented: {
              grundform: boolean | null;
              inflectionalFeatures: Record<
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
                family:
                  "Lexeme" | "Locution" | "Saying" | "Foreign" | "Morpheme";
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
              surfaceFeatures: { historicalStatus: null | "Archaic" };
            };
            surfaceId: Id<"surfaces">;
          }>;
          anchorStrip?: {
            baseForm: string;
            currentForm: string;
            isStemChange?: boolean;
            stemDiff?: { ending: string; stem: string };
          };
          continueCursor: string;
          guides?: Array<{
            guideId: string;
            language: string;
            level: "A1" | "A2" | "B1" | "B2" | "C1";
            locale: "en" | "ru";
            oneLiner: string;
            scope: "LexicalUsage" | "Grammar" | "Orthography" | "Contrast";
            status: "New" | "Seen" | "Dismissed" | "Reopened";
            surfaceOnFront: boolean;
            title: string;
          }>;
          isDone: boolean;
          kind: "Surface";
          sourceContexts?: Array<{
            attestationId: Id<"attestations">;
            memberSegmentIndices: Array<number>;
            memberTexts: Array<string>;
            origin:
              | { kind: "Scroll" }
              | {
                  canonicalForm: string;
                  emojiDescription: string;
                  kind: "Definition";
                  readingId: Id<"readings">;
                  reflexive: null | {
                    governedCase: null | "Acc" | "Dat";
                    preposition: null | string;
                    status: "Required" | "Optional";
                  };
                }
              | {
                  canonicalForm: string;
                  emojiDescription: string;
                  kind: "Breakdown";
                  readingId: Id<"readings">;
                  reflexive: null | {
                    governedCase: null | "Acc" | "Dat";
                    preposition: null | string;
                    status: "Required" | "Optional";
                  };
                };
            scrollId: Id<"scrolls">;
            segments: Array<{
              fusionGroup?: number;
              gender?: "Fem" | "Masc" | "Neut" | "Com";
              kind:
                "ResolvableText" | "OpaqueText" | "Whitespace" | "Punctuation";
              text: string;
            }>;
            sentenceId?: Id<"sentences">;
            sentencePosition: number;
            sentenceSnippet: string;
            target:
              | {
                  focusAttestationId: Id<"attestations">;
                  kind: "Scroll";
                  scrollId: Id<"scrolls">;
                  title: string;
                }
              | { kind: "Reading"; readingId: Id<"readings"> };
          }>;
          target: {
            kind: "Surface";
            language: "de" | "nl";
            normalizedSurface: string;
          };
        }
      | {
          concepts?: Array<{
            guideId: string;
            nativeTerm?: string;
            reason: string;
            shortLabel: string;
            title: string;
          }>;
          connections: {
            continueCursor: string;
            isDone: boolean;
            readings: Array<{
              emojiDescription?: string;
              expletive?: null | {
                pronoun: string;
                status: "Required" | "Optional";
              };
              readingId: Id<"readings">;
              reflexive: null | {
                governedCase: null | "Acc" | "Dat";
                preposition: null | string;
                status: "Required" | "Optional";
              };
              target: { kind: "Reading"; readingId: Id<"readings"> };
            }>;
            sameWrittenForm: Array<{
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
              lemmaId: Id<"lemmas">;
              target: { kind: "Lemma"; lemmaId: Id<"lemmas"> };
            }>;
            surfaces: Array<{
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
              normalizedSurface: string;
              surfaceId: Id<"surfaces">;
              target: {
                kind: "Surface";
                language: "de" | "nl";
                normalizedSurface: string;
              };
            }>;
          };
          formations: Array<{
            formations: Array<{
              canonicalForm: string;
              emojiDescription: string;
              encounterCount?: number;
              gender?: string;
              gloss?: string;
              headRole?: "head" | "modifier" | null;
              hopDepth?: number;
              kind: string;
              readingId: Id<"readings">;
              reflexive: null | {
                governedCase: null | "Acc" | "Dat";
                preposition: null | string;
                status: "Required" | "Optional";
              };
              separabilityGroup?: "separable" | "inseparable";
              target: { kind: "Reading"; readingId: Id<"readings"> };
              viaCanonicalForm?: string;
            }>;
            group:
              "Prefixed" | "Compounds" | "Derivations" | "Sourced" | "Phrases";
          }>;
          guides?: Array<{
            guideId: string;
            language: string;
            level: "A1" | "A2" | "B1" | "B2" | "C1";
            locale: "en" | "ru";
            oneLiner: string;
            scope: "LexicalUsage" | "Grammar" | "Orthography" | "Contrast";
            status: "New" | "Seen" | "Dismissed" | "Reopened";
            surfaceOnFront: boolean;
            title: string;
          }>;
          kind: "Lemma";
          participialAdjectives: Array<{
            canonicalForm: string;
            emojiDescription: string;
            readingId: Id<"readings">;
            target: { kind: "Reading"; readingId: Id<"readings"> };
          }>;
          presented: {
            canonicalForm: string;
            coreFeatures: Record<
              string,
              null | string | Array<string> | { mixed: Array<string> }
            >;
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
          };
          target: { kind: "Lemma"; lemmaId: Id<"lemmas"> };
        }
    >;
  };
  scrollViews: {
    get: FunctionReference<
      "query",
      "public",
      { scrollId: string; visitorId?: string },
      null | {
        createdAt: number;
        folios?: Array<{
          end: number;
          folioId: Id<"folios">;
          start: number;
          state: "Unprocessed" | "Processing" | "Processed" | "Failed";
        }>;
        kind: "Scroll";
        language: "de" | "en" | "he" | "nl";
        media?: {
          captionTrack?: string;
          channelTitle?: string;
          durationMs?: number;
          kind: "youtube";
          partEndMs?: number;
          partStartMs?: number;
          videoId: string;
        };
        originalUrl?: string;
        pageTimeSpans?: Array<{
          end: number;
          endMs: number;
          start: number;
          startMs: number;
        }>;
        pages?: Array<{ end: number; start: number }>;
        sceneBreaks: Array<number>;
        scrollId: Id<"scrolls">;
        sentences: Array<{
          heading?: string;
          language?: "de" | "en" | "he" | "nl" | "other";
          paragraph: number;
          plain?: true;
          position: number;
          segmentationFailed?: true;
          segments: Array<{
            attestationId?: Id<"attestations">;
            encountered: boolean;
            familiar?: true;
            fusionGroup?: number;
            gender?: "Fem" | "Masc" | "Neut" | "Com";
            index: number;
            kind:
              "ResolvableText" | "OpaqueText" | "Whitespace" | "Punctuation";
            resolutionState?: "Active" | "Unresolved" | "PermanentFailure";
            surface?: string;
            text: string;
            unit?: {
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
            };
          }>;
          sentenceId: Id<"sentences">;
          stitchedText: string;
          timeSpan?: { endMs: number; startMs: number };
        }>;
        siblingParts?: Array<{
          endMs: number;
          scrollId: Id<"scrolls">;
          startMs: number;
          title: string;
        }>;
        sourceText: string;
        submissionKey: string;
        target: { kind: "Scroll"; scrollId: Id<"scrolls"> };
      }
    >;
    occurrenceFocus: FunctionReference<
      "query",
      "public",
      { attestationId: string; scrollId: string; visitorId?: string },
      | { kind: "Missing"; requestedAttestationId: string }
      | {
          attestationId: Id<"attestations">;
          kind: "Occurrence";
          memberSegmentIndices: Array<number>;
          position: number;
          sentenceId: Id<"sentences">;
        }
    >;
    page: FunctionReference<
      "query",
      "public",
      { end: number; scrollId: string; start: number; visitorId?: string },
      null | Array<{
        heading?: string;
        language?: "de" | "en" | "he" | "nl" | "other";
        paragraph: number;
        plain?: true;
        position: number;
        segmentationFailed?: true;
        segments: Array<{
          attestationId?: Id<"attestations">;
          encountered: boolean;
          familiar?: true;
          fusionGroup?: number;
          gender?: "Fem" | "Masc" | "Neut" | "Com";
          index: number;
          kind: "ResolvableText" | "OpaqueText" | "Whitespace" | "Punctuation";
          resolutionState?: "Active" | "Unresolved" | "PermanentFailure";
          surface?: string;
          text: string;
          unit?: {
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
          };
        }>;
        sentenceId: Id<"sentences">;
        stitchedText: string;
        timeSpan?: { endMs: number; startMs: number };
      }>
    >;
  };
  selectionTranslationActions: {
    provideContext: FunctionReference<
      "action",
      "public",
      {
        bypassGuideShortCircuit?: boolean;
        endOffset: number;
        endSentenceId: string;
        inspect?: boolean;
        language?: "en" | "ru";
        requestId?: string;
        selectedText: string;
        startOffset: number;
        startSentenceId: string;
        visitorId?: string;
      },
      | {
          aside?: string;
          body: string;
          difficulty:
            | "Trivial"
            | "Easy"
            | "Medium"
            | "Challenging"
            | "Formidable"
            | "Legendary";
          guideId?: string;
          kind: "Provided";
          language: "en" | "ru";
          subject: string;
        }
      | { kind: "Nothing"; language: "en" | "ru"; note?: string }
      | { kind: "Rejected"; message: string }
    >;
    translate: FunctionReference<
      "action",
      "public",
      {
        endOffset: number;
        endSentenceId: string;
        inspect?: boolean;
        requestId?: string;
        selectedText: string;
        startOffset: number;
        startSentenceId: string;
        visitorId?: string;
      },
      | {
          anchors?: Array<{
            attestationId: Id<"attestations">;
            id: string;
            lemma: string;
            memberSegmentIndices: Array<number>;
            sentenceId: Id<"sentences">;
            surface: string;
          }>;
          kind: "Translated";
          translations: Array<{ language: "en" | "ru"; translation: string }>;
        }
      | { kind: "Rejected"; message: string }
    >;
  };
  sentenceStyles: {
    forScroll: FunctionReference<
      "query",
      "public",
      { scrollId: string; visitorId?: string },
      Array<{
        sentenceId: Id<"sentences">;
        spans: Array<{ end: number; start: number; style: "bold" | "italic" }>;
      }>
    >;
    setForSentences: FunctionReference<
      "mutation",
      "public",
      {
        updates: Array<{
          sentenceId: string;
          spans: Array<{
            end: number;
            start: number;
            style: "bold" | "italic";
          }>;
        }>;
        visitorId?: string;
      },
      Array<{
        sentenceId: Id<"sentences">;
        spans: Array<{ end: number; start: number; style: "bold" | "italic" }>;
      }>
    >;
  };
  shadowNotes: {
    get: FunctionReference<
      "query",
      "public",
      { shadowId: string },
      null | {
        descriptor: {
          canonicalForm: string;
          family: string;
          kind: string;
          language: string;
        };
        displayFormHint?: string;
        formations: Array<{
          formations: Array<{
            canonicalForm: string;
            emojiDescription: string;
            encounterCount?: number;
            gender?: string;
            gloss?: string;
            headRole?: "head" | "modifier" | null;
            hopDepth?: number;
            kind: string;
            readingId: Id<"readings">;
            reflexive: null | {
              governedCase: null | "Acc" | "Dat";
              preposition: null | string;
              status: "Required" | "Optional";
            };
            separabilityGroup?: "separable" | "inseparable";
            target: { kind: "Reading"; readingId: Id<"readings"> };
            viaCanonicalForm?: string;
          }>;
          group:
            "Prefixed" | "Compounds" | "Derivations" | "Sourced" | "Phrases";
        }>;
        inspection: {
          candidates: Array<{
            canonicalForm: string;
            coreFeatures: Array<{ name: string; value: string }>;
            directReadingId?: Id<"readings">;
            emojiDescription?: string;
            family: string;
            gender?: string;
            gloss?: string;
            kind: string;
            lemmaId: Id<"lemmas">;
            readingCount?: number;
            target: { kind: "Lemma"; lemmaId: Id<"lemmas"> };
          }>;
        };
        kind: "Shadow";
        references: {
          continueCursor: string;
          isDone: boolean;
          page: Array<{
            pendingRelations: Array<{
              displayFormHint?: string;
              locatorKey: string;
              relation:
                | "synonym"
                | "nearSynonym"
                | "antonym"
                | "nearAntonym"
                | "converse"
                | "causativeOf"
                | "baseVerbOf"
                | "passiveOf"
                | "activeOf"
                | "hypernym"
                | "hyponym"
                | "meronym"
                | "holonym"
                | "endonym"
                | "exonym";
              senseGlossHint?: string;
            }>;
            reading: {
              canonicalForm: string;
              emojiDescription: string;
              gloss?: string;
              readingId: Id<"readings">;
              reflexive: null | {
                governedCase: null | "Acc" | "Dat";
                preposition: null | string;
                status: "Required" | "Optional";
              };
              target: { kind: "Reading"; readingId: Id<"readings"> };
            };
            structuralReferences: Array<{
              aspect: "breakdown" | "source";
              path: string;
            }>;
          }>;
        };
        senseGlossHint?: string;
        target: { kind: "Shadow"; shadowId: Id<"shadows"> };
      }
    >;
    references: FunctionReference<
      "query",
      "public",
      { cursor: string; shadowId: string },
      null | {
        continueCursor: string;
        isDone: boolean;
        page: Array<{
          pendingRelations: Array<{
            displayFormHint?: string;
            locatorKey: string;
            relation:
              | "synonym"
              | "nearSynonym"
              | "antonym"
              | "nearAntonym"
              | "converse"
              | "causativeOf"
              | "baseVerbOf"
              | "passiveOf"
              | "activeOf"
              | "hypernym"
              | "hyponym"
              | "meronym"
              | "holonym"
              | "endonym"
              | "exonym";
            senseGlossHint?: string;
          }>;
          reading: {
            canonicalForm: string;
            emojiDescription: string;
            gloss?: string;
            readingId: Id<"readings">;
            reflexive: null | {
              governedCase: null | "Acc" | "Dat";
              preposition: null | string;
              status: "Required" | "Optional";
            };
            target: { kind: "Reading"; readingId: Id<"readings"> };
          };
          structuralReferences: Array<{
            aspect: "breakdown" | "source";
            path: string;
          }>;
        }>;
      }
    >;
  };
  shadowPromotionActions: {
    ensureShadowPromotions: FunctionReference<
      "action",
      "public",
      { readingId: Id<"readings">; visitorId?: string },
      { promotedCount: number; rejectedCount: number; remainingCount: number }
    >;
    resolveShadowOnDemand: FunctionReference<
      "action",
      "public",
      {
        contextReadingId?: Id<"readings">;
        forceNewSense?: boolean;
        lemmaId?: Id<"lemmas">;
        rootDescriptor?: { canonicalForm: string; language: string };
        shadowId?: Id<"shadows">;
        visitorId?: string;
      },
      | {
          status: "Redirect";
          target:
            | {
                kind: "Reading";
                lemmaId: Id<"lemmas">;
                readingId: Id<"readings">;
              }
            | { kind: "Lemma"; lemmaId: Id<"lemmas"> }
            | {
                canonicalForm: string;
                family?: string;
                formKind?: string;
                kind: "Lens";
                language: string;
                lensKind: "hub";
                shadowId?: Id<"shadows">;
              };
        }
      | { lemmaId: Id<"lemmas">; readingId: Id<"readings">; status: "Resolved" }
      | { message: string; status: "RateLimited" }
      | { message: string; status: "Unavailable" }
      | { message: string; status: "Unresolved" }
    >;
  };
  shadowResolution: {
    cleanupPendingRelation: FunctionReference<
      "mutation",
      "public",
      { locatorKey: string; shadowId: Id<"shadows"> },
      | { message: string; status: "applied" }
      | { message: string; status: "conflict" }
      | { code: string; message: string; status: "rejected" }
    >;
  };
  starterShelf: {
    ensureStarterShelf: FunctionReference<
      "mutation",
      "public",
      {},
      { seeded: number; total: number }
    >;
  };
  textFileIntake: {
    submitTextFile: FunctionReference<
      "action",
      "public",
      {
        fileName: string;
        language?: "de" | "en" | "he" | "nl";
        storageId: Id<"_storage">;
        visitorId?: string;
      },
      | { sectionId: Id<"sections">; status: "Accepted"; title: string }
      | { message: string; status: "Rejected" }
    >;
  };
  textFiles: {
    generateUploadUrl: FunctionReference<
      "mutation",
      "public",
      { visitorId?: string },
      string
    >;
  };
  ttsActions: {
    synthesize: FunctionReference<
      "action",
      "public",
      {
        language: string;
        scope: "citation" | "sentence";
        text: string;
        visitorId?: string;
      },
      | { cached: boolean; kind: "Ready"; mimeType: string; url: string }
      | { kind: "Rejected"; message: string }
    >;
  };
  usageExplanationActions: {
    explainUsage: FunctionReference<
      "action",
      "public",
      {
        after?: string;
        attestationId?: string;
        before?: string;
        canonicalForm?: string;
        family?: string;
        kind?: string;
        language: "de" | "nl";
        markedPassage: string;
        surfacePattern: string;
        visitorId?: string;
      },
      | { guideId: string; kind: "ResurfacedGuide" }
      | {
          body: string;
          headline: string;
          kind: "Explained";
          language: "en" | "ru";
          linkedGuideId?: string;
        }
      | { kind: "Rejected"; message: string }
    >;
  };
  users: {
    current: FunctionReference<
      "query",
      "public",
      {},
      null | {
        email?: string;
        image?: string;
        name?: string;
        userId: Id<"users">;
      }
    >;
    ensureCurrentUser: FunctionReference<
      "mutation",
      "public",
      {},
      { email?: string; image?: string; name?: string; userId: Id<"users"> }
    >;
  };
  youtubeIntake: {
    submitYoutubeTranscript: FunctionReference<
      "mutation",
      "public",
      {
        autoStartFirstFolio?: boolean;
        captionTrack?: string;
        channelTitle?: string;
        chapters?: Array<{ startMs: number; title: string }>;
        cues: Array<{ endMs: number; startMs: number; text: string }>;
        durationMs?: number;
        language?: "de" | "en" | "he" | "nl";
        title?: string;
        videoId: string;
        visitorId?: string;
      },
      | {
          deduplicated: boolean;
          kind: "Scroll";
          scrollId: Id<"scrolls">;
          sentenceCount: number;
          status: "Accepted";
          title: string;
        }
      | {
          deduplicated: boolean;
          firstScrollId: Id<"scrolls">;
          kind: "Section";
          partCount: number;
          sectionId: Id<"sections">;
          sentenceCount: number;
          status: "Accepted";
          title: string;
        }
      | { message: string; status: "Rejected" }
    >;
  };
};

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: {
  analysisStripping: {
    clearLemmaDataBatch: FunctionReference<
      "mutation",
      "internal",
      {
        cursor?: {
          itemIndex: number;
          phase:
            | "Surfaces"
            | "ShadowReevaluation"
            | "IncomingSemanticEdges"
            | "Lemma";
        };
        lemmaIds: Array<Id<"lemmas">>;
      },
      {
        deleted: number;
        deletedLemmas: number;
        hasMore: boolean;
        nextCursor: null | {
          itemIndex: number;
          phase:
            | "Surfaces"
            | "ShadowReevaluation"
            | "IncomingSemanticEdges"
            | "Lemma";
        };
      }
    >;
    clearReadingDataBatch: FunctionReference<
      "mutation",
      "internal",
      {
        cursor?: {
          itemIndex: number;
          phase:
            | "GenerationAttempts"
            | "PendingRelations"
            | "KnowledgeChanges"
            | "StructuralReferences"
            | "GovernmentEdges"
            | "AccumulatedKnowledge"
            | "GeneratedRelationRuns"
            | "GeneratedRelationProposals"
            | "PersonalAnnotations"
            | "VisitorMorphemeFormations"
            | "OutgoingSemanticEdges"
            | "IncomingSemanticEdges"
            | "Reading";
        };
        readingKeys: Array<string>;
      },
      {
        deleted: number;
        deletedReadings: number;
        hasMore: boolean;
        nextCursor: null | {
          itemIndex: number;
          phase:
            | "GenerationAttempts"
            | "PendingRelations"
            | "KnowledgeChanges"
            | "StructuralReferences"
            | "GovernmentEdges"
            | "AccumulatedKnowledge"
            | "GeneratedRelationRuns"
            | "GeneratedRelationProposals"
            | "PersonalAnnotations"
            | "VisitorMorphemeFormations"
            | "OutgoingSemanticEdges"
            | "IncomingSemanticEdges"
            | "Reading";
        };
      }
    >;
    describeReadingCleanupCandidates: FunctionReference<
      "query",
      "internal",
      { readingIds: Array<Id<"readings">> },
      Array<{
        breakdownText?: { hasAnalysis: boolean; scrollId: Id<"scrolls"> };
        definitionText?: { hasAnalysis: boolean; scrollId?: Id<"scrolls"> };
        hasRemainingSource: boolean;
        lemmaId: Id<"lemmas">;
        lemmaKey: string;
        readingId: Id<"readings">;
        readingKey: string;
      }>
    >;
    getScrollAnalysisCandidates: FunctionReference<
      "query",
      "internal",
      { fromPosition?: number; scrollId: Id<"scrolls"> },
      null | { nextPosition: null | number; readingIds: Array<Id<"readings">> }
    >;
    stripScrollAnalysisGraphBatch: FunctionReference<
      "mutation",
      "internal",
      { fromPosition?: number; scrollId: Id<"scrolls"> },
      { deleted: number; hasMore: boolean; nextPosition: number }
    >;
  };
  authoredCatalogMutations: {
    clearCatalogTableBatch: FunctionReference<
      "mutation",
      "internal",
      {
        table:
          | "authoredCatalogReadings"
          | "authoredCatalogMorphemes"
          | "authoredCatalogFusions"
          | "authoredCatalogShorthands"
          | "authoredCatalogComponents"
          | "authoredCatalogAlternatives"
          | "authoredCatalogGuides"
          | "authoredCatalogGuideTriggers"
          | "authoredCatalogGuideMorphemeBands";
      },
      { deleted: number; hasMore: boolean }
    >;
    commitCatalogMeta: FunctionReference<
      "mutation",
      "internal",
      { closedRoutes: Array<string>; contentHash: string },
      null
    >;
    getCatalogMeta: FunctionReference<
      "query",
      "internal",
      {},
      null | { contentHash: string; syncedAt: number }
    >;
    insertAlternativesBatch: FunctionReference<
      "mutation",
      "internal",
      {
        rows: Array<{
          alternatives: Array<{
            canonicalForm: string;
            feature: "case" | "person" | "number" | "gender";
            readingJson: string;
            readingKey: string;
          }>;
          language: string;
          lemmaKey: string;
        }>;
      },
      null
    >;
    insertComponentsBatch: FunctionReference<
      "mutation",
      "internal",
      {
        rows: Array<{
          componentKey: string;
          language: string;
          readingJson: string;
          surfaceJson: string;
        }>;
      },
      null
    >;
    insertFusionsBatch: FunctionReference<
      "mutation",
      "internal",
      {
        rows: Array<{
          components: Array<string>;
          form: string;
          language: string;
          oneLiner: string;
        }>;
      },
      null
    >;
    insertGuideMorphemeBandsBatch: FunctionReference<
      "mutation",
      "internal",
      {
        rows: Array<{
          bandId: string;
          canonicalForm: string;
          catalogTier: "core" | "compound";
          certainty:
            "always" | "usually" | "split" | "inherits" | "conditional";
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
        }>;
      },
      null
    >;
    insertGuidesBatch: FunctionReference<
      "mutation",
      "internal",
      {
        rows: Array<{
          guideId: string;
          guideJson: string;
          language: string;
          level?: string;
          scope: string;
        }>;
      },
      null
    >;
    insertGuideTriggersBatch: FunctionReference<
      "mutation",
      "internal",
      {
        rows: Array<{
          guideId: string;
          language: string;
          noteScopes: Array<"Reading" | "Surface" | "Attestation" | "Lemma">;
          priority?: number;
          surfaceOnFront?: boolean;
          triggerKey: string;
          whereJson?: string;
        }>;
      },
      null
    >;
    insertMorphemesBatch: FunctionReference<
      "mutation",
      "internal",
      {
        rows: Array<{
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
        }>;
      },
      null
    >;
    insertReadingsBatch: FunctionReference<
      "mutation",
      "internal",
      {
        rows: Array<{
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
        }>;
      },
      null
    >;
    insertShorthandsBatch: FunctionReference<
      "mutation",
      "internal",
      {
        rows: Array<{
          expansions: Array<string>;
          form: string;
          kind: "Clitic" | "Abbreviation";
          language: string;
          normalizedForm: string;
        }>;
      },
      null
    >;
  };
  authoredCatalogSync: {
    syncAuthoredCatalog: FunctionReference<
      "action",
      "internal",
      { force?: boolean },
      {
        contentHash: string;
        counts: {
          alternatives: number;
          components: number;
          fusions: number;
          guideMorphemeBands: number;
          guideTriggers: number;
          guides: number;
          morphemes: number;
          readings: number;
          shorthands: number;
        };
        synced: boolean;
      }
    >;
  };
  backfillLenses: {
    backfillGovernmentEdges: FunctionReference<
      "mutation",
      "internal",
      { cursor?: string | null },
      { continueCursor: string; isDone: boolean; processed: number }
    >;
    backfillPendingBreakdownLinks: FunctionReference<
      "mutation",
      "internal",
      { cursor?: string | null },
      {
        continueCursor: string;
        isDone: boolean;
        movedOwners: number;
        processedLemmas: number;
      }
    >;
    continueMoveLinksToStoredLemma: FunctionReference<
      "mutation",
      "internal",
      {
        cursor: string | null;
        lemmaJson: string;
        mode: "promote" | "retract";
        shadowId: Id<"shadows">;
      },
      { isDone: boolean; movedCount: number }
    >;
  };
  backfillTranslations: {
    applyCorrection: FunctionReference<
      "mutation",
      "internal",
      { changes: Array<any>; reading: any; readingId: Id<"readings"> },
      { status: "Committed" } | { message: string; status: "Rejected" }
    >;
    listCandidates: FunctionReference<
      "query",
      "internal",
      { cursor?: string | null; limit?: number },
      {
        candidates: Array<{
          attestation: any;
          attitude?: string;
          definition?: string;
          encounter: any;
          languages: Array<string>;
          reading: any;
          readingId: Id<"readings">;
          readingKey: string;
          register?: string;
          translations: any;
          variety?: Array<string>;
        }>;
        continueCursor: string;
        isDone: boolean;
      }
    >;
  };
  breakdownTextActions: {
    backfillAll: FunctionReference<
      "action",
      "internal",
      {},
      { created: number; scanned: number }
    >;
    sync: FunctionReference<
      "action",
      "internal",
      { ownerReadingKey: string },
      null
    >;
  };
  breakdownTexts: {
    backfillMissingBatch: FunctionReference<
      "mutation",
      "internal",
      { cursor: null | string },
      {
        continueCursor: string;
        created: number;
        isDone: boolean;
        scanned: number;
      }
    >;
    beginSync: FunctionReference<
      "mutation",
      "internal",
      { ownerReadingKey: string },
      | null
      | { kind: "Done" }
      | { kind: "Strip"; runNumber: number; scrollId: Id<"scrolls"> }
    >;
    deleteRows: FunctionReference<
      "mutation",
      "internal",
      { ownerReadingKey: string },
      null
    >;
    finishSync: FunctionReference<
      "mutation",
      "internal",
      {
        expectedScrollId: Id<"scrolls">;
        ownerReadingKey: string;
        runNumber: number;
      },
      boolean
    >;
  };
  catalogGrowthSignals: {
    recordAndSettleCatalogMiss: FunctionReference<
      "mutation",
      "internal",
      {
        guard: {
          requestId: string;
          runToken: string;
          segmentId: Id<"segments">;
        };
        miss: {
          decision: "CatalogMiss";
          message: string;
          route: string;
          stage: string;
        };
      },
      null
    >;
    recordKnowledgeCatalogMiss: FunctionReference<
      "mutation",
      "internal",
      {
        attemptKey: string;
        miss: {
          decision: "CatalogMiss";
          message: string;
          route: string;
          stage: string;
        };
        productionEvidence?: {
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
        runNumber: number;
      },
      null
    >;
  };
  contrastExplanations: {
    prepareContrastRequest: FunctionReference<
      "query",
      "internal",
      { readingIds: Array<Id<"readings">>; visitorId: string },
      | {
          status: "Resolved";
          view:
            | {
                guideId: string;
                guideOneLiner?: string;
                guideTitle?: string;
                kind: "LinkedGuide";
                readings: Array<{
                  canonicalForm: string;
                  emojiDescription?: string;
                  gender?: string;
                  gloss?: string;
                  kind: string;
                  pragmatics: {
                    attitude?:
                      "Pejorative" | "Jocular" | "Euphemistic" | "Affectionate";
                    register?:
                      | "Vulgar"
                      | "Slang"
                      | "Colloquial"
                      | "Neutral"
                      | "Formal"
                      | "Literary"
                      | "Archaic";
                    variety?: Array<
                      | "DE"
                      | "AT"
                      | "CH"
                      | "NL"
                      | "BE"
                      | "US"
                      | "GB"
                      | "AU"
                      | "MSA"
                      | "Classical"
                      | "EGY"
                      | "LEV"
                      | "GLF"
                      | "MAG"
                      | "Yleiskieli"
                      | "Puhekieli"
                      | "StadinSlangi"
                      | "Tokyo"
                      | "Kansai"
                    >;
                  };
                  readingId: Id<"readings">;
                  valencySummary?: Array<string>;
                }>;
              }
            | {
                cached: boolean;
                explanationLanguage: "en" | "ru";
                headline: string;
                items: Array<{
                  canonicalForm: string;
                  coreDistinction: string;
                  emojiDescription?: string;
                  gender?: string;
                  gloss?: string;
                  kind: string;
                  pragmatics: {
                    attitude?:
                      "Pejorative" | "Jocular" | "Euphemistic" | "Affectionate";
                    register?:
                      | "Vulgar"
                      | "Slang"
                      | "Colloquial"
                      | "Neutral"
                      | "Formal"
                      | "Literary"
                      | "Archaic";
                    variety?: Array<
                      | "DE"
                      | "AT"
                      | "CH"
                      | "NL"
                      | "BE"
                      | "US"
                      | "GB"
                      | "AU"
                      | "MSA"
                      | "Classical"
                      | "EGY"
                      | "LEV"
                      | "GLF"
                      | "MAG"
                      | "Yleiskieli"
                      | "Puhekieli"
                      | "StadinSlangi"
                      | "Tokyo"
                      | "Kansai"
                    >;
                  };
                  readingId: Id<"readings">;
                  registerNote?: string;
                  valencyNote?: string;
                  visitorQuotes: Array<{
                    scrollId: Id<"scrolls">;
                    sentenceText: string;
                    target: {
                      focusAttestationId?: Id<"attestations">;
                      kind: "Scroll";
                      scrollId: Id<"scrolls">;
                      title?: string;
                    };
                    title?: string;
                  }>;
                }>;
                kind: "Contrasted";
                language: string;
                minimalPairs: Array<{
                  canonicalForm?: string;
                  highlight?: string;
                  readingId?: Id<"readings">;
                  sentence: string;
                  translation: string;
                }>;
                summary: string;
                valencyComparison?: string;
              }
            | {
                explanationLanguage: "en" | "ru";
                kind: "Uncached";
                language: string;
                readings: Array<{
                  canonicalForm: string;
                  emojiDescription?: string;
                  gender?: string;
                  gloss?: string;
                  kind: string;
                  pragmatics: {
                    attitude?:
                      "Pejorative" | "Jocular" | "Euphemistic" | "Affectionate";
                    register?:
                      | "Vulgar"
                      | "Slang"
                      | "Colloquial"
                      | "Neutral"
                      | "Formal"
                      | "Literary"
                      | "Archaic";
                    variety?: Array<
                      | "DE"
                      | "AT"
                      | "CH"
                      | "NL"
                      | "BE"
                      | "US"
                      | "GB"
                      | "AU"
                      | "MSA"
                      | "Classical"
                      | "EGY"
                      | "LEV"
                      | "GLF"
                      | "MAG"
                      | "Yleiskieli"
                      | "Puhekieli"
                      | "StadinSlangi"
                      | "Tokyo"
                      | "Kansai"
                    >;
                  };
                  readingId: Id<"readings">;
                  valencySummary?: Array<string>;
                }>;
              }
            | { kind: "Invalid"; message: string };
        }
      | {
          cacheKey: string;
          entriesForDumgen: Array<{
            attitude?: string;
            canonicalForm: string;
            definition?: string;
            emojiDescription?: string;
            kind?: string;
            readingKey: string;
            register?: string;
            translations?: Array<string>;
            valency?: Array<string>;
            variety?: Array<string>;
          }>;
          explanationLanguage: "en" | "ru";
          hydration: Array<{
            canonicalForm: string;
            emojiDescription?: string;
            gender?: string;
            gloss?: string;
            kind: string;
            pragmatics: {
              attitude?:
                "Pejorative" | "Jocular" | "Euphemistic" | "Affectionate";
              register?:
                | "Vulgar"
                | "Slang"
                | "Colloquial"
                | "Neutral"
                | "Formal"
                | "Literary"
                | "Archaic";
              variety?: Array<
                | "DE"
                | "AT"
                | "CH"
                | "NL"
                | "BE"
                | "US"
                | "GB"
                | "AU"
                | "MSA"
                | "Classical"
                | "EGY"
                | "LEV"
                | "GLF"
                | "MAG"
                | "Yleiskieli"
                | "Puhekieli"
                | "StadinSlangi"
                | "Tokyo"
                | "Kansai"
              >;
            };
            readingId: Id<"readings">;
            readingKey: string;
            visitorQuotes: Array<{
              scrollId: Id<"scrolls">;
              sentenceText: string;
              target: {
                focusAttestationId?: Id<"attestations">;
                kind: "Scroll";
                scrollId: Id<"scrolls">;
                title?: string;
              };
              title?: string;
            }>;
          }>;
          knowledgeFingerprint: string;
          language: string;
          sortedReadingKeys: Array<string>;
          status: "NeedGeneration";
        }
    >;
    saveContrastExplanation: FunctionReference<
      "mutation",
      "internal",
      {
        cacheKey: string;
        explanationLanguage: "en" | "ru";
        knowledgeFingerprint: string;
        language: string;
        readingKeys: Array<string>;
        resultJson: string;
      },
      null
    >;
  };
  dataReset: {
    clearResolutionInspectionBatch: FunctionReference<
      "mutation",
      "internal",
      { tableIndex?: number },
      { deleted: number; hasMore: boolean; nextTableIndex: number }
    >;
    clearSharedDataBatch: FunctionReference<
      "mutation",
      "internal",
      { tableIndex?: number },
      { deleted: number; hasMore: boolean; nextTableIndex: number }
    >;
    clearVisitorDataBatch: FunctionReference<
      "mutation",
      "internal",
      {
        phase?:
          | "ResolutionSessions"
          | "GenerationAttempts"
          | "KnowledgeSettings"
          | "PersonalAnnotations"
          | "ConceptAnnotations"
          | "ReadingLanguageLayouts"
          | "ReadingFamilyKindLayouts"
          | "VisitorEncounters"
          | "VisitorEncounterFacets"
          | "VisitorMorphemeFormations"
          | "VisitorGuideStates"
          | "VisitorSentenceStyles"
          | "ScrollProgress"
          | "SectionProgress";
        visitorId: string;
      },
      {
        deleted: number;
        hasMore: boolean;
        nextPhase:
          | null
          | "ResolutionSessions"
          | "GenerationAttempts"
          | "KnowledgeSettings"
          | "PersonalAnnotations"
          | "ConceptAnnotations"
          | "ReadingLanguageLayouts"
          | "ReadingFamilyKindLayouts"
          | "VisitorEncounters"
          | "VisitorEncounterFacets"
          | "VisitorMorphemeFormations"
          | "VisitorGuideStates"
          | "VisitorSentenceStyles"
          | "ScrollProgress"
          | "SectionProgress";
      }
    >;
    listScrollIds: FunctionReference<
      "query",
      "internal",
      {
        paginationOpts: {
          cursor: string | null;
          endCursor?: string | null;
          id?: number;
          maximumBytesRead?: number;
          maximumRowsRead?: number;
          numItems: number;
        };
      },
      {
        continueCursor: string;
        isDone: boolean;
        page: Array<Id<"scrolls">>;
        pageStatus?: "SplitRecommended" | "SplitRequired" | null;
        splitCursor?: string | null;
      }
    >;
    resetAllData: FunctionReference<
      "action",
      "internal",
      {},
      { deleted: number }
    >;
    stripScrollAnalysis: FunctionReference<
      "action",
      "internal",
      { scrollId: Id<"scrolls"> },
      { deletedLemmas: number; deletedReadings: number; removed: number }
    >;
  };
  definitionTextActions: {
    materialize: FunctionReference<
      "action",
      "internal",
      { inspectRequestId?: string; ownerReadingKey: string },
      null
    >;
  };
  definitionTexts: {
    begin: FunctionReference<
      "mutation",
      "internal",
      { ownerReadingKey: string },
      null | {
        runNumber: number;
        sync: {
          definition?: string;
          hasAnalysis?: boolean;
          language: null | "de" | "en" | "he" | "nl";
          materializedDefinition?: string;
          scrollId?: Id<"scrolls">;
          state: "Scheduled" | "Running" | "Ready" | "Failed";
        };
      }
    >;
    deleteRows: FunctionReference<
      "mutation",
      "internal",
      { ownerReadingKey: string },
      null
    >;
    deleteScrollRows: FunctionReference<
      "mutation",
      "internal",
      { ownerReadingKey: string; scrollId: Id<"scrolls"> },
      null
    >;
    loadSync: FunctionReference<
      "query",
      "internal",
      { ownerReadingKey: string },
      null | {
        definition?: string;
        hasAnalysis?: boolean;
        language: null | "de" | "en" | "he" | "nl";
        materializedDefinition?: string;
        scrollId?: Id<"scrolls">;
        state: "Scheduled" | "Running" | "Ready" | "Failed";
      }
    >;
    markRunning: FunctionReference<
      "mutation",
      "internal",
      { ownerReadingKey: string },
      number | null
    >;
    persistSegmented: FunctionReference<
      "mutation",
      "internal",
      {
        definition: string;
        language: "de" | "en" | "he" | "nl";
        ownerReadingKey: string;
        runNumber: number;
        segmentationFailed?: true;
        segments: Array<{
          fusionGroup?: number;
          kind: "ResolvableText" | "OpaqueText" | "Whitespace" | "Punctuation";
          surface?: string;
          text: string;
        }>;
        stitchedText: string;
        units: Array<{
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
      },
      "Ready" | "Stale"
    >;
    recoverStaleRun: FunctionReference<
      "mutation",
      "internal",
      { ownerReadingKey: string; runNumber: number },
      boolean
    >;
    settle: FunctionReference<
      "mutation",
      "internal",
      {
        inspectRequestId?: string;
        outcome: { kind: "Ready" } | { kind: "Retracted" } | { kind: "Failed" };
        ownerReadingKey: string;
        runNumber: number;
      },
      "Settled" | "Rescheduled" | "Ignored"
    >;
  };
  dumdictStorage: {
    queries: {
      findOptionallyReflexiveReadings: FunctionReference<
        "query",
        "internal",
        { lemmaKey: string },
        Array<string>
      >;
      findReadingCandidates: FunctionReference<
        "query",
        "internal",
        { includeOptionallyReflexive: boolean; lemmaKey: string },
        {
          optionallyReflexive: Array<string>;
          readings: Array<{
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
          }>;
        }
      >;
      findStoredReadings: FunctionReference<
        "query",
        "internal",
        { lemmaKey: string },
        Array<{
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
        }>
      >;
    };
  };
  encounterFacets: {
    backfillEncounterFacets: FunctionReference<
      "mutation",
      "internal",
      { cursor?: null | string; limit?: number },
      {
        continueCursor: string;
        isDone: boolean;
        patchedSurfaces: number;
        processed: number;
        writtenFacets: number;
      }
    >;
    syncForEncounters: FunctionReference<
      "mutation",
      "internal",
      {
        attestationId: Id<"attestations">;
        encounterIds: Array<Id<"visitorEncounters">>;
      },
      number
    >;
  };
  folioProcessing: {
    run: FunctionReference<
      "action",
      "internal",
      { folioId: Id<"folios">; inspectRequestId?: string; run: number },
      null
    >;
  };
  folios: {
    failRun: FunctionReference<
      "mutation",
      "internal",
      { folioId: Id<"folios">; inspectRequestId?: string; run: number },
      null
    >;
    nextWindow: FunctionReference<
      "mutation",
      "internal",
      { folioId: Id<"folios">; inspectRequestId?: string; run: number },
      null | {
        isLastWindow?: boolean;
        language: "de" | "nl";
        sentences: Array<{
          paragraph: number;
          sentenceId: Id<"sentences">;
          stitchedText: string;
        }>;
      }
    >;
    recoverStaleRun: FunctionReference<
      "mutation",
      "internal",
      { folioId: Id<"folios">; inspectRequestId?: string; run: number },
      null
    >;
    storeSave: FunctionReference<
      "mutation",
      "internal",
      {
        complete?: boolean;
        folioId: Id<"folios">;
        inspectRequestId?: string;
        run: number;
        shares: Array<{
          analysis?: {
            language?: "de" | "en" | "he" | "nl" | "other";
            segmentationFailed?: true;
            stitchedText: string;
            units: Array<{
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
          };
          from: number;
          segments: Array<{
            fusionGroup?: number;
            kind:
              "ResolvableText" | "OpaqueText" | "Whitespace" | "Punctuation";
            surface?: string;
            text: string;
          }>;
          sentenceId: Id<"sentences">;
        }>;
      },
      null
    >;
  };
  guides: {
    loadUsageExplainContext: FunctionReference<
      "query",
      "internal",
      {
        attestationId?: string;
        language: string;
        surfacePattern: string;
        visitorId: string;
      },
      {
        catalogGuides: Array<{
          guideId: string;
          oneLiner: string;
          title: string;
        }>;
        dismissedMatchingGuideIds: Array<string>;
        explanationLanguage: "en" | "ru";
      }
    >;
    recordDemandSignal: FunctionReference<
      "mutation",
      "internal",
      {
        canonicalForm?: string;
        explanationLanguage: "en" | "ru";
        hitGuideId?: string;
        language: string;
        routeKey?: string;
        surfacePattern: string;
      },
      null
    >;
  };
  intakeRuns: {
    record: FunctionReference<
      "mutation",
      "internal",
      {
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
      },
      null
    >;
  };
  knowledgeGeneration: {
    begin: FunctionReference<
      "mutation",
      "internal",
      { attemptKey: string },
      | null
      | { kind: "Full" }
      | {
          attestation?: any;
          authorization: {
            artifactPath: string | null;
            fingerprints: {
              evaluator: string;
              model: string;
              policy: string;
              prompt: string;
              schema: string;
            };
            invalidationReasons: Array<string>;
            qualifiedKinds: Array<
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
            rollbackReason: string;
            rollbackStopped: boolean;
          };
          checkedRelationKinds: Array<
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
          contextHint?: string;
          encounter?: any;
          existingKnowledge: any;
          kind: "Generate";
          mode: "Occurrence" | "Citation";
          origin: "New" | "TopUp";
          pendingValencyTopUp: boolean;
          reading: any;
          runNumber: number;
          semanticRelationsSettings?: Record<string, boolean>;
          topUpOnly: boolean;
          translationLanguages: Array<"en" | "ru">;
        }
    >;
    cleanupExpiredChanges: FunctionReference<"mutation", "internal", {}, null>;
    fail: FunctionReference<
      "mutation",
      "internal",
      {
        attemptKey: string;
        failureCode: string;
        failureMessage: string;
        productionEvidence?: {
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
        rejectedRelationRun?: {
          artifactPath: string | null;
          fingerprints: {
            evaluator: string;
            model: string;
            policy: string;
            prompt: string;
            schema: string;
          };
          requestedKinds: Array<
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
          runNumber: number;
        };
        runNumber: number | null;
      },
      null
    >;
    promoteWaiting: FunctionReference<
      "mutation",
      "internal",
      { ownerReadingKey: string },
      null
    >;
    publish: FunctionReference<
      "mutation",
      "internal",
      {
        attemptKey: string;
        changes: Array<any>;
        final: boolean;
        pendingRelations: Array<any>;
        productionEvidence: {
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
        reading: any;
        relationPublication: {
          artifactPath: string | null;
          fingerprints: {
            evaluator: string;
            model: string;
            policy: string;
            prompt: string;
            schema: string;
          };
          proposals: Array<{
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
            targetShadow: {
              canonicalForm: string;
              family: "Lexeme" | "Locution" | "Saying" | "Foreign" | "Morpheme";
              kind: string;
              language: "de" | "nl";
            };
          }>;
          requestedKinds: Array<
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
          runNumber: number;
        };
      },
      | { status: "Committed" }
      | { status: "AlreadyFull" }
      | { status: "Ignored" }
      | { status: "OverBudget" }
      | { message: string; status: "Rejected" }
    >;
    recoverStaleRun: FunctionReference<
      "mutation",
      "internal",
      { attemptKey: string; runNumber: number },
      boolean
    >;
    retry: FunctionReference<
      "mutation",
      "internal",
      {
        attemptKey: string;
        attestationId: Id<"attestations">;
        readingId: Id<"readings">;
        visitorId: string;
      },
      null
    >;
    sourcePointsBack: FunctionReference<
      "query",
      "internal",
      { change: any; reading: any },
      boolean
    >;
  };
  knowledgeGenerationActions: {
    runKnowledgeGeneration: FunctionReference<
      "action",
      "internal",
      { attemptKey: string; inspect?: boolean },
      null
    >;
  };
  knowledgeSettings: {
    getDraftContext: FunctionReference<
      "query",
      "internal",
      { visitorId: string },
      {
        authorization: {
          artifactPath: string | null;
          fingerprints: {
            evaluator: string;
            model: string;
            policy: string;
            prompt: string;
            schema: string;
          };
          invalidationReasons: Array<string>;
          qualifiedKinds: Array<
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
          rollbackReason: string;
          rollbackStopped: boolean;
        };
        settings: {
          definition: boolean;
          explanationLanguage?: "en" | "ru";
          semanticRelations: Record<string, boolean>;
          transcription: boolean;
          translations: { en: boolean; ru: boolean };
        };
      }
    >;
  };
  libraryFixtures: {
    seedNestedBook: FunctionReference<
      "mutation",
      "internal",
      {},
      Id<"sections">
    >;
  };
  lunaAheadBatchActions: {
    poll: FunctionReference<
      "action",
      "internal",
      { batchId: Id<"lunaAheadBatches"> },
      null
    >;
    submit: FunctionReference<
      "action",
      "internal",
      { folioId?: Id<"folios">; scrollId: Id<"scrolls"> },
      null
    >;
  };
  lunaAheadBatches: {
    answeredKeys: FunctionReference<
      "query",
      "internal",
      { requestKeys: Array<string> },
      Array<string>
    >;
    batch: FunctionReference<
      "query",
      "internal",
      { batchId: Id<"lunaAheadBatches"> },
      null | {
        openAIBatchId?: string;
        polls: number;
        state: "Submitted" | "Completed" | "Failed" | "Expired" | "Cancelled";
        submittedAt: number;
      }
    >;
    cleanupExpired: FunctionReference<"mutation", "internal", {}, null>;
    recordAskedLive: FunctionReference<
      "mutation",
      "internal",
      {
        folioId?: Id<"folios">;
        requestCount: number;
        scrollId: Id<"scrolls">;
        stageCounts: Record<string, number>;
        unitCount: number;
      },
      Id<"lunaAheadBatches">
    >;
    recordPolled: FunctionReference<
      "mutation",
      "internal",
      { batchId: Id<"lunaAheadBatches">; nextPollAfterMs: number },
      null
    >;
    recordSettled: FunctionReference<
      "mutation",
      "internal",
      {
        answerCount?: number;
        batchId: Id<"lunaAheadBatches">;
        failedCount?: number;
        failure?: string;
        state: "Submitted" | "Completed" | "Failed" | "Expired" | "Cancelled";
        tokens?: { cachedInput: number; input: number; output: number };
      },
      null
    >;
    recordSubmitted: FunctionReference<
      "mutation",
      "internal",
      {
        firstPollAfterMs: number;
        folioId?: Id<"folios">;
        openAIBatchId: string;
        requestCount: number;
        scrollId: Id<"scrolls">;
        stageCounts: Record<string, number>;
        unitCount: number;
      },
      Id<"lunaAheadBatches">
    >;
    sentenceUnitContexts: FunctionReference<
      "query",
      "internal",
      {
        sentences: Array<{
          clickedSegmentIndices: Array<number>;
          sentenceId: Id<"sentences">;
        }>;
      },
      Array<{
        error?: string;
        neighbours: { after?: string; before?: string };
        sentence: null | {
          definitionText: boolean;
          language?: "de" | "en" | "he" | "nl" | "other";
          scrollId: Id<"scrolls">;
          segmentationFailed?: true;
          segments: Array<{
            fusionGroup?: number;
            index: number;
            kind:
              "ResolvableText" | "OpaqueText" | "Whitespace" | "Punctuation";
            surface?: string;
            text: string;
          }>;
          sentenceId: Id<"sentences">;
          stitchedText: string;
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
        };
        sentenceId: Id<"sentences">;
        units: Array<{
          clickedSegmentIndex: number;
          error?: string;
          lemmaCandidates: Array<{
            foundUnder: Array<string>;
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
          }>;
          reusable: boolean;
        }>;
      }>
    >;
    storeAnswers: FunctionReference<
      "mutation",
      "internal",
      {
        answers: Array<{ body: string; requestKey: string }>;
        batchId: Id<"lunaAheadBatches">;
      },
      null
    >;
    storedAnswer: FunctionReference<
      "query",
      "internal",
      { requestKey: string },
      null | { body: string; source: string }
    >;
    unitContext: FunctionReference<
      "query",
      "internal",
      { clickedSegmentIndex: number; sentenceId: Id<"sentences"> },
      {
        lemmaCandidates: Array<{
          foundUnder: Array<string>;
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
        }>;
        neighbours: { after?: string; before?: string };
        reusable: null | {
          attestationId: Id<"attestations">;
          grammatical: {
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
                            components: Array<{
                              span: string;
                              surface: string;
                            }>;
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
                    | "ResolvableText"
                    | "OpaqueText"
                    | "Whitespace"
                    | "Punctuation";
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
        };
        sentence: null | {
          definitionText: boolean;
          language?: "de" | "en" | "he" | "nl" | "other";
          scrollId: Id<"scrolls">;
          segmentationFailed?: true;
          segments: Array<{
            fusionGroup?: number;
            index: number;
            kind:
              "ResolvableText" | "OpaqueText" | "Whitespace" | "Punctuation";
            surface?: string;
            text: string;
          }>;
          sentenceId: Id<"sentences">;
          stitchedText: string;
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
        };
      }
    >;
    unitsAhead: FunctionReference<
      "query",
      "internal",
      { folioId?: Id<"folios">; scrollId: Id<"scrolls"> },
      {
        firstStretch: Array<{
          clickedSegmentIndex: number;
          sentenceId: Id<"sentences">;
        }>;
        rest: Array<{
          clickedSegmentIndex: number;
          sentenceId: Id<"sentences">;
        }>;
      }
    >;
  };
  orchestration: {
    runResolutionSession: FunctionReference<
      "action",
      "internal",
      {
        inspect?: boolean;
        requestId: string;
        runToken: string;
        segmentId: Id<"segments">;
      },
      null
    >;
  };
  persistence: {
    analyzedSubmission: FunctionReference<
      "query",
      "internal",
      {
        language?: "de" | "en" | "he" | "nl";
        sourceText: string;
        submissionKey: string;
      },
      null | Id<"scrolls">
    >;
    persistResolvedClick: FunctionReference<
      "mutation",
      "internal",
      {
        clickedSegmentIndex: number;
        occurrence: {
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
          lemmaKey: string;
          memberSegmentIndices: Array<number>;
          surfaceKey: string;
        };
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
        readingAvailable?: {
          reading: {
            canonicalForm: string;
            emojiDescription?: string;
            family: string;
            kind: string;
          };
          readingCheckpoint: {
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
        };
        readingCandidates?: Array<string>;
        readingDecision: "Reuse" | "New";
        readingKey: string;
        requestId: string;
        sentenceId: Id<"sentences">;
        sessionGuard: {
          requestId: string;
          runToken: string;
          segmentId: Id<"segments">;
        };
        succeeded?: {
          generationEvents: Array<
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
        };
        visitorId: string;
      },
      | {
          attestationId: Id<"attestations">;
          deduplicated: boolean;
          encounterId: Id<"visitorEncounters">;
          occurrence: {
            attestationId: Id<"attestations">;
            grammatical: {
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
                              components: Array<{
                                span: string;
                                surface: string;
                              }>;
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
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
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
                            | "Licensed"
                            | "Historical"
                            | "Regional"
                            | "Expressive"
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
                      | "ResolvableText"
                      | "OpaqueText"
                      | "Whitespace"
                      | "Punctuation";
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
          };
          readingId: Id<"readings">;
          status: "Committed" | "Reused";
        }
      | {
          code: "partialOverlap";
          conflictingAttestationIds: Array<Id<"attestations">>;
          message: string;
          status: "MembershipConflict";
        }
      | {
          code: "semanticPreconditionFailed";
          message: string;
          status: "DictionaryConflict";
        }
      | { candidates: Array<string>; status: "StaleReading" }
    >;
    persistReusedResolvedClick: FunctionReference<
      "mutation",
      "internal",
      {
        attestationId: Id<"attestations">;
        clickedSegmentIndex: number;
        requestId: string;
        sentenceId: Id<"sentences">;
        sessionGuard: {
          requestId: string;
          runToken: string;
          segmentId: Id<"segments">;
        };
        visitorId: string;
      },
      {
        attestationId: Id<"attestations">;
        deduplicated: boolean;
        encounterId: Id<"visitorEncounters">;
        readingId: Id<"readings">;
        status: "Reused";
      }
    >;
    persistSubmittedScroll: FunctionReference<
      "mutation",
      "internal",
      {
        extractedText?: any;
        language?: "de" | "nl";
        link?: {
          original: Id<"_storage">;
          owner: string;
          title?: string;
          url: string;
        };
        owner?: string;
        sentences: Array<{
          language?: "de" | "en" | "he" | "nl" | "other";
          paragraph: number;
          position: number;
          segmentationFailed?: true;
          segmentedSentenceId: string;
          segments: Array<{
            fusionGroup?: number;
            kind:
              "ResolvableText" | "OpaqueText" | "Whitespace" | "Punctuation";
            surface?: string;
            text: string;
          }>;
          stitchedText: string;
          units: Array<{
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
        }>;
        sourceText: string;
        submissionKey: string;
      },
      {
        deduplicated: boolean;
        scrollId: Id<"scrolls">;
        sentenceIds: Array<Id<"sentences">>;
      }
    >;
    persistUnresolvedClick: FunctionReference<
      "mutation",
      "internal",
      {
        clickedSegmentIndex: number;
        requestId: string;
        sentenceId: Id<"sentences">;
        sessionGuard: {
          requestId: string;
          runToken: string;
          segmentId: Id<"segments">;
        };
        visitorId: string;
      },
      | {
          deduplicated: boolean;
          encounterId: Id<"visitorEncounters">;
          status: "Unresolved";
        }
      | {
          attestationId: Id<"attestations">;
          deduplicated: boolean;
          encounterId: Id<"visitorEncounters">;
          occurrence: {
            attestationId: Id<"attestations">;
            grammatical: {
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
                              components: Array<{
                                span: string;
                                surface: string;
                              }>;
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
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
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
                            | "Licensed"
                            | "Historical"
                            | "Regional"
                            | "Expressive"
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
                      | "ResolvableText"
                      | "OpaqueText"
                      | "Whitespace"
                      | "Punctuation";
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
          };
          readingId: Id<"readings">;
          status: "Reused";
        }
    >;
    storedExtractedText: FunctionReference<
      "query",
      "internal",
      {
        language?: "de" | "en" | "he" | "nl";
        sourceText: string;
        submissionKey: string;
      },
      any
    >;
    storeResegmentedSentence: FunctionReference<
      "mutation",
      "internal",
      {
        clickedSegmentIndex: number;
        requestId: string;
        segments: Array<{
          fusionGroup?: number;
          kind: "ResolvableText" | "OpaqueText" | "Whitespace" | "Punctuation";
          surface?: string;
          text: string;
        }>;
        sentenceId: Id<"sentences">;
        sessionGuard: {
          requestId: string;
          runToken: string;
          segmentId: Id<"segments">;
        };
        units: Array<{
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
        visitorId: string;
      },
      { clickedSegmentIndex: number }
    >;
  };
  pronounExplanationActions: {
    explain: FunctionReference<
      "action",
      "internal",
      {
        explanationId: Id<"pronounExplanations">;
        inspectRequestId?: string;
        run: number;
      },
      null
    >;
  };
  pronounExplanations: {
    loadRequest: FunctionReference<
      "query",
      "internal",
      { explanationId: Id<"pronounExplanations">; run: number },
      null | {
        input: {
          language: "de" | "nl";
          passage: Array<{
            candidates: Array<Array<number>>;
            cut?: true;
            segments: Array<{ index: number; text: string }>;
          }>;
          pronoun: Array<number>;
        };
        sentenceIds: Array<Id<"sentences">>;
      }
    >;
    settle: FunctionReference<
      "mutation",
      "internal",
      {
        explanationId: Id<"pronounExplanations">;
        inspectRequestId?: string;
        outcome:
          | {
              antecedents: Array<{
                segments: Array<number>;
                sentenceId: Id<"sentences">;
              }>;
              kind: "Resolved";
            }
          | { kind: "Failed"; message: string };
        run: number;
      },
      null
    >;
  };
  rateLimits: {
    consumeSelectionContext: FunctionReference<
      "mutation",
      "internal",
      { visitorId: string },
      { ok: true } | { message: string; ok: false }
    >;
    consumeSelectionTranslation: FunctionReference<
      "mutation",
      "internal",
      { visitorId: string },
      { ok: true } | { message: string; ok: false }
    >;
    consumeShadowResolution: FunctionReference<
      "mutation",
      "internal",
      { visitorId: string },
      { ok: true } | { message: string; ok: false }
    >;
    consumeTextSubmission: FunctionReference<
      "mutation",
      "internal",
      { visitorId: string },
      { ok: true } | { message: string; ok: false }
    >;
    consumeTtsSynthesis: FunctionReference<
      "mutation",
      "internal",
      { visitorId: string },
      { ok: true } | { message: string; ok: false }
    >;
  };
  relationPublication: {
    getAuthorization: FunctionReference<
      "query",
      "internal",
      {},
      {
        artifactPath: string | null;
        fingerprints: {
          evaluator: string;
          model: string;
          policy: string;
          prompt: string;
          schema: string;
        };
        invalidationReasons: Array<string>;
        qualifiedKinds: Array<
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
        rollbackReason: string;
        rollbackStopped: boolean;
      }
    >;
    listAttemptProvenance: FunctionReference<
      "query",
      "internal",
      { attemptKey: string; limit?: number; runNumber: number },
      Array<{
        attemptKey: string;
        contextAttestationId?: Id<"attestations">;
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
        reviewStatus: "NotSampled" | "Pending" | "Accepted" | "Rejected";
        runNumber: number;
        sourceReadingId: Id<"readings">;
        sourceReadingKey: string;
        targetShadow: {
          canonicalForm: string;
          family: "Lexeme" | "Locution" | "Saying" | "Foreign" | "Morpheme";
          kind: string;
          language: "de" | "nl";
        };
        verdictArtifactPath: string;
      }>
    >;
    listPendingReviews: FunctionReference<
      "query",
      "internal",
      { limit?: number },
      Array<{
        attemptKey: string;
        contextAttestationId?: Id<"attestations">;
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
        reviewStatus: "NotSampled" | "Pending" | "Accepted" | "Rejected";
        runNumber: number;
        sourceReadingId: Id<"readings">;
        sourceReadingKey: string;
        targetShadow: {
          canonicalForm: string;
          family: "Lexeme" | "Locution" | "Saying" | "Foreign" | "Morpheme";
          kind: string;
          language: "de" | "nl";
        };
        verdictArtifactPath: string;
      }>
    >;
    monitorKind: FunctionReference<
      "query",
      "internal",
      {
        from: number;
        limit?: number;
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
        to: number;
      },
      {
        directMatches: number;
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
        rows: number;
        truncated: boolean;
      }
    >;
    recordRejectedOutput: FunctionReference<
      "mutation",
      "internal",
      {
        artifactPath: string | null;
        attemptKey: string;
        fingerprints: {
          evaluator: string;
          model: string;
          policy: string;
          prompt: string;
          schema: string;
        };
        requestedKinds: Array<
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
        runNumber: number;
      },
      null
    >;
    recordReview: FunctionReference<
      "mutation",
      "internal",
      {
        decision: "Accepted" | "Rejected";
        note: string;
        proposalKey: string;
        reviewer: string;
      },
      null
    >;
    setRollback: FunctionReference<
      "mutation",
      "internal",
      { reason: string; stopped: boolean },
      null
    >;
  };
  resolutionContext: {
    load: FunctionReference<
      "query",
      "internal",
      {
        clickedSegmentIndex: number;
        requestId: string;
        sentenceId: Id<"sentences">;
        visitorId: string;
      },
      {
        lemmaCandidates: Array<{
          foundUnder: Array<string>;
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
        }>;
        neighbours: { after?: string; before?: string };
        reusable: null | {
          attestationId: Id<"attestations">;
          grammatical: {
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
                            components: Array<{
                              span: string;
                              surface: string;
                            }>;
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
                    | "ResolvableText"
                    | "OpaqueText"
                    | "Whitespace"
                    | "Punctuation";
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
        };
        sentence: null | {
          definitionText: boolean;
          language?: "de" | "en" | "he" | "nl" | "other";
          scrollId: Id<"scrolls">;
          segmentationFailed?: true;
          segments: Array<{
            fusionGroup?: number;
            index: number;
            kind:
              "ResolvableText" | "OpaqueText" | "Whitespace" | "Punctuation";
            surface?: string;
            text: string;
          }>;
          sentenceId: Id<"sentences">;
          stitchedText: string;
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
        };
      }
    >;
  };
  resolutionInspection: {
    beginAnalysis: FunctionReference<
      "mutation",
      "internal",
      { requestId: string; sourceText: string; visitorId: string },
      null
    >;
    beginSelectionInspection: FunctionReference<
      "mutation",
      "internal",
      {
        requestId: string;
        selectedText: string;
        selectionKind: "SelectionTranslation" | "SelectionContext";
        startSentenceId: string;
        visitorId: string;
      },
      null
    >;
    cleanupExpired: FunctionReference<"mutation", "internal", {}, null>;
    finishAnalysis: FunctionReference<
      "mutation",
      "internal",
      { requestId: string; state: "Complete" | "PermanentFailure" },
      null
    >;
    finishSelectionInspection: FunctionReference<
      "mutation",
      "internal",
      { requestId: string; state: "Complete" | "PermanentFailure" },
      null
    >;
    recordSteps: FunctionReference<
      "mutation",
      "internal",
      {
        requestId: string;
        scope?: "Resolution" | "Knowledge" | "DefinitionText" | "PostClick";
        steps: Array<{
          durationMs: number;
          id: string;
          kind: "Code" | "LLM" | "TypeSafe";
          name: string;
          owner: string;
          parentId?: string;
          payloadJson: string;
          startedAt: number;
          status: "Success" | "Partial" | "Failure" | "Interrupted";
          timing?: "Unmeasured";
        }>;
      },
      null
    >;
  };
  resolutionSessions: {
    advance: FunctionReference<
      "mutation",
      "internal",
      {
        grammar: {
          canonicalForm: string;
          coreFeatures: Record<
            string,
            null | string | Array<string> | { mixed: Array<string> }
          >;
          family: string;
          grundform: boolean | null;
          kind: string;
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
                  | "ResolvableText"
                  | "OpaqueText"
                  | "Whitespace"
                  | "Punctuation";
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
        guard: {
          requestId: string;
          runToken: string;
          segmentId: Id<"segments">;
        };
        progress: "GrammarAvailable";
      },
      boolean
    >;
    beginRun: FunctionReference<
      "mutation",
      "internal",
      {
        guard: {
          requestId: string;
          runToken: string;
          segmentId: Id<"segments">;
        };
      },
      null | {
        checkpoints: {
          grammatical?: {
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
                            components: Array<{
                              span: string;
                              surface: string;
                            }>;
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
                    | "ResolvableText"
                    | "OpaqueText"
                    | "Whitespace"
                    | "Punctuation";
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
          reading?: {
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
        };
        context: {
          lemmaCandidates: Array<{
            foundUnder: Array<string>;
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
          }>;
          neighbours: { after?: string; before?: string };
          reusable: null | {
            attestationId: Id<"attestations">;
            grammatical: {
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
                              components: Array<{
                                span: string;
                                surface: string;
                              }>;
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
                          | null
                          | string
                          | Array<string>
                          | { mixed: Array<string> }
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
                            | "Licensed"
                            | "Historical"
                            | "Regional"
                            | "Expressive"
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
                      | "ResolvableText"
                      | "OpaqueText"
                      | "Whitespace"
                      | "Punctuation";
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
          };
          sentence: null | {
            definitionText: boolean;
            language?: "de" | "en" | "he" | "nl" | "other";
            scrollId: Id<"scrolls">;
            segmentationFailed?: true;
            segments: Array<{
              fusionGroup?: number;
              index: number;
              kind:
                "ResolvableText" | "OpaqueText" | "Whitespace" | "Punctuation";
              surface?: string;
              text: string;
            }>;
            sentenceId: Id<"sentences">;
            stitchedText: string;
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
          };
        };
        selection: {
          clickedSegmentIndex: number;
          requestId: string;
          sentenceId: Id<"sentences">;
          visitorId: string;
        };
      }
    >;
    cleanup: FunctionReference<
      "mutation",
      "internal",
      { staleBefore: number; terminalBefore: number },
      { deleted: number; hasMore: boolean }
    >;
    cleanupExpired: FunctionReference<"mutation", "internal", {}, null>;
    recordRunFailure: FunctionReference<
      "mutation",
      "internal",
      {
        failure:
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
              kind: "Generation";
              phase: "Route" | "Grammar" | "Reading" | "Commit";
            }
          | {
              diagnosticId: string;
              errorFingerprint: string;
              errorName: string;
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
              kind: "Internal";
              phase: "Route" | "Grammar" | "Reading" | "Commit";
            };
        guard: {
          requestId: string;
          runToken: string;
          segmentId: Id<"segments">;
        };
      },
      boolean
    >;
    recordRunSuccess: FunctionReference<
      "mutation",
      "internal",
      {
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
        guard: {
          requestId: string;
          runToken: string;
          segmentId: Id<"segments">;
        };
        phase: "Route" | "Grammar" | "Reading" | "Commit";
      },
      boolean
    >;
    recoverStaleRun: FunctionReference<
      "mutation",
      "internal",
      { requestId: string; runToken: string },
      boolean
    >;
    saveJudged: FunctionReference<
      "mutation",
      "internal",
      {
        guard: {
          requestId: string;
          runToken: string;
          segmentId: Id<"segments">;
        };
        judged: {
          coreFeatures: Record<
            string,
            null | string | Array<string> | { mixed: Array<string> }
          >;
          members: Array<{
            orthography: "Standard" | "Typo" | "Fused" | "Shorthand";
          }>;
        };
      },
      boolean
    >;
  };
  selectionTranslation: {
    loadContext: FunctionReference<
      "query",
      "internal",
      {
        endOffset: number;
        endSentenceId: string;
        includeDecorations?: boolean;
        requestedLanguage?: "en" | "ru";
        selectedText: string;
        skipGuideMatch?: boolean;
        startOffset: number;
        startSentenceId: string;
        visitorId: string;
      },
      | {
          after?: string;
          anchors?: Array<{
            attestationId: Id<"attestations">;
            id: string;
            lemma: string;
            memberSegmentIndices: Array<number>;
            sentenceId: Id<"sentences">;
            surface: string;
          }>;
          before?: string;
          explanationLanguage: "en" | "ru";
          into: Array<"en" | "ru">;
          kind: "Ready";
          language: "de" | "nl";
          markedPassage: string;
          matchedGuide?: {
            body: string;
            guideId: string;
            locale: "en" | "ru";
            oneLiner: string;
            title: string;
          };
          resolved?: Array<{
            definite?: string;
            gloss?: { en?: Array<string>; ru?: Array<string> };
            id: string;
            kind: string;
            lemma: string;
            reading?: string;
            sense?: string;
          }>;
          scrollTitle?: string;
          senseHints?: Array<{
            definite?: string;
            gloss?: { en?: Array<string>; ru?: Array<string> };
            kind: string;
            lemma: string;
            reading?: string;
            sense?: string;
            surface: string;
          }>;
        }
      | { kind: "Rejected"; message: string }
    >;
  };
  shadowPromotion: {
    applyPromotionDecisions: FunctionReference<
      "mutation",
      "internal",
      {
        promoteLocatorKeys: Array<string>;
        readingId: Id<"readings">;
        rejectLocatorKeys: Array<string>;
      },
      { promotedCount: number; rejectedCount: number }
    >;
    preparePromotionBatch: FunctionReference<
      "query",
      "internal",
      { readingId: Id<"readings">; visitorId?: string },
      null | {
        autoPromoteLocatorKeys: Array<string>;
        autoRejectLocatorKeys: Array<string>;
        language: string;
        readingId: Id<"readings">;
        readingKey: string;
        remainingCount: number;
        verifyPairs: Array<{
          candidate: {
            canonicalForm: string;
            definition?: string;
            emojiDescription?: string;
            kind: string;
            readingKey: string;
            translations?: Array<string>;
            valency?: Array<string>;
          };
          displayFormHint?: string;
          id: string;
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
          senseGlossHint?: string;
          source: {
            canonicalForm: string;
            definition?: string;
            emojiDescription?: string;
            kind: string;
            translations?: Array<string>;
            valency?: Array<string>;
          };
        }>;
      }
    >;
  };
  shadowResolution: {
    commitAuthoredShadowReading: FunctionReference<
      "mutation",
      "internal",
      {
        contextReadingId?: Id<"readings">;
        readingKey: string;
        shadowId?: Id<"shadows">;
      },
      null | { lemmaId: Id<"lemmas">; readingId: Id<"readings"> }
    >;
    commitResolvedLexemeShadow: FunctionReference<
      "mutation",
      "internal",
      {
        contextHint?: string;
        contextReadingId?: Id<"readings">;
        emojiDescription: string;
        explicitBind?: boolean;
        lemmaJson: string;
        shadowId?: Id<"shadows">;
        visitorId: string;
      },
      { lemmaId: Id<"lemmas">; readingCount: number; readingId: Id<"readings"> }
    >;
    commitResolvedMorphemeRoot: FunctionReference<
      "mutation",
      "internal",
      {
        definition?: string;
        emojiDescription: string;
        lemmaJson: string;
        translations?: { en: Array<string>; ru: Array<string> };
      },
      { lemmaId: Id<"lemmas">; readingId: Id<"readings"> }
    >;
    prepareShadowResolution: FunctionReference<
      "query",
      "internal",
      {
        contextReadingId?: Id<"readings">;
        forceNewSense?: boolean;
        lemmaId?: Id<"lemmas">;
        rootDescriptor?: { canonicalForm: string; language: string };
        shadowId?: Id<"shadows">;
      },
      | null
      | {
          canonicalForm: string;
          family: string;
          kind: string;
          language: string;
          shadowId?: Id<"shadows">;
          tier: "TierA";
        }
      | {
          lemmaId: Id<"lemmas">;
          readingCount: number;
          readingId?: Id<"readings">;
          tier: "AlreadyResolved";
        }
      | {
          lemmaId: Id<"lemmas">;
          readingId: Id<"readings">;
          tier: "AlreadyResolvedRoot";
        }
      | {
          readingKey: string;
          shadowId?: Id<"shadows">;
          tier: "AuthoredReading";
        }
      | {
          canonicalForm: string;
          exampleWords: Array<string>;
          existingReadings: Array<{ emojiDescription: string; gloss?: string }>;
          language: string;
          shadowId?: Id<"shadows">;
          tier: "TierB";
        }
      | {
          canonicalForm: string;
          contextHint?: string;
          contextReadingId?: Id<"readings">;
          existingCandidates: Array<{
            lemmaId: Id<"lemmas">;
            lemmaJson: string;
            readings: Array<{
              emojiDescription: string;
              gloss?: string;
              readingId: Id<"readings">;
            }>;
          }>;
          family: "Lexeme" | "Locution" | "Saying";
          forceNewSense: boolean;
          kind: string;
          language: string;
          shadowId?: Id<"shadows">;
          tier: "TierC";
        }
    >;
  };
  starterShelf: {
    seedStarterShelf: FunctionReference<
      "mutation",
      "internal",
      {},
      { seeded: number; total: number }
    >;
  };
  textFiles: {
    discardSectionBatch: FunctionReference<
      "mutation",
      "internal",
      { sectionId: Id<"sections"> },
      boolean
    >;
    storedSubmission: FunctionReference<
      "query",
      "internal",
      {
        language?: "de" | "en" | "he" | "nl";
        scrollCount: number;
        submissionKey: string;
      },
      null | { sectionId: Id<"sections">; title: string }
    >;
    writeScrolls: FunctionReference<
      "mutation",
      "internal",
      {
        language?: "de" | "en" | "he" | "nl";
        owner?: string;
        scrolls: Array<{
          extractedText: any;
          order: number;
          sceneBreaks: Array<number>;
          sectionId: Id<"sections">;
          sentences: Array<{
            paragraph: number;
            position: number;
            stitchedText: string;
          }>;
          sourceText: string;
          submissionKey: string;
          title?: string;
        }>;
      },
      null
    >;
    writeSections: FunctionReference<
      "mutation",
      "internal",
      {
        language?: "de" | "en" | "he" | "nl";
        originalId: Id<"_storage">;
        owner?: string;
        sections: Array<{
          order: number;
          parent: null | number;
          title: string;
        }>;
        submissionKey: string;
      },
      Array<Id<"sections">>
    >;
  };
  translationAccumulation: {
    begin: FunctionReference<
      "query",
      "internal",
      { attestationId: Id<"attestations">; languages: Array<"en" | "ru"> },
      null | {
        attestation: any;
        attitude?: string;
        definition?: string;
        encounter: any;
        reading: any;
        readingId: Id<"readings">;
        register?: string;
        translations: any;
      }
    >;
    publish: FunctionReference<
      "mutation",
      "internal",
      { changes: Array<any>; reading: any; readingId: Id<"readings"> },
      { status: "Committed" } | { message: string; status: "Rejected" }
    >;
  };
  translationAccumulationActions: {
    accumulate: FunctionReference<
      "action",
      "internal",
      {
        attestationId: Id<"attestations">;
        inspectRequestId?: string;
        languages: Array<"en" | "ru">;
      },
      null
    >;
  };
  tts: {
    lookupCached: FunctionReference<
      "query",
      "internal",
      { cacheKey: string },
      null | { mimeType: string; storageId: Id<"_storage">; url: string }
    >;
    storeCached: FunctionReference<
      "mutation",
      "internal",
      {
        cacheKey: string;
        language: "de" | "en" | "he" | "nl";
        mimeType: string;
        model: string;
        scope: "citation" | "sentence";
        spokenText: string;
        storageId: Id<"_storage">;
        voice: string;
      },
      { deduplicated: boolean; mimeType: string; url: string }
    >;
  };
  users: {
    actorIdForTokenIdentifier: FunctionReference<
      "query",
      "internal",
      { tokenIdentifier: string },
      null | string
    >;
    ensureUserForTokenIdentity: FunctionReference<
      "mutation",
      "internal",
      {
        email?: string;
        emailVerified?: boolean;
        name?: string;
        pictureUrl?: string;
        tokenIdentifier: string;
      },
      string
    >;
  };
  valencyAccumulation: {
    begin: FunctionReference<
      "query",
      "internal",
      { attestationId: Id<"attestations"> },
      null | {
        attestation: any;
        encounter: any;
        reading: any;
        readingId: Id<"readings">;
        valency: any;
      }
    >;
    publish: FunctionReference<
      "mutation",
      "internal",
      {
        attestationId: Id<"attestations">;
        changes: Array<any>;
        reading: any;
        readingId: Id<"readings">;
        realizedPattern: null | any;
      },
      { status: "Committed" } | { message: string; status: "Rejected" }
    >;
  };
  valencyAccumulationActions: {
    accumulate: FunctionReference<
      "action",
      "internal",
      { attestationId: Id<"attestations">; inspectRequestId?: string },
      null
    >;
  };
  visitorEncounters: {
    advanceMemberEncounters: FunctionReference<
      "mutation",
      "internal",
      { attestationId: Id<"attestations">; segmentIds: Array<Id<"segments">> },
      null
    >;
  };
  visitorMorphemeFormations: {
    backfill: FunctionReference<
      "mutation",
      "internal",
      { cursor?: null | string; limit?: number },
      {
        continueCursor: string;
        isDone: boolean;
        processed: number;
        writtenFormations: number;
      }
    >;
    recomputeForVisitorReadings: FunctionReference<
      "mutation",
      "internal",
      { pairs: Array<{ readingId: Id<"readings">; visitorId: string }> },
      number
    >;
    syncForReading: FunctionReference<
      "mutation",
      "internal",
      { ownerReadingKey: string },
      number
    >;
  };
};

export declare const components: {
  betterAuth: import("@convex-dev/better-auth/_generated/component.js").ComponentApi<"betterAuth">;
  rateLimiter: import("@convex-dev/rate-limiter/_generated/component.js").ComponentApi<"rateLimiter">;
};
