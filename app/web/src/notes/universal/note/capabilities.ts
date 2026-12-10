import type { SegmentSelectionSeedContext } from "@/hooks/use-segment-selection";
import type {
	NotePresentationContext,
	WorkspaceTarget,
} from "@/workspace/workspace-subject";
import type { Id } from "../../../../convex/_generated/dataModel";
import type { KnowledgePreferences } from "../../../../shared/knowledge-preferences";
import type { NoteDataFor } from "./data";

type SourceContext = NoteDataFor<"Reading">["sourceContexts"]["page"][number];
type ShadowNoteReferrer = NoteDataFor<"Shadow">["references"]["page"][number];

/** Target handed to the reader's pronoun explainer from a Reading or Attestation Note. */
export type PronounExplainTarget = {
	readonly sentenceId: string;
	readonly pronoun: readonly number[];
	readonly segmentIndex: number;
};

/** Mastery & Deck-awareness hooks for Authored Guide cues (ADR 0058). */
export type GuideCueCapabilities = {
	/** Whether the current click's Deck also dealt a Surface or Attestation Tail Card. */
	readonly hasDeckTail?: boolean;
	readonly dismiss?: (guideId: string) => void;
	readonly reopen?: (guideId: string) => void;
};

/**
 * One-shot opacity arrival cues owned by the Reading view across
 * ResolutionStep -> Reading commit so Beat 1 (headword + emoji), Beat 2
 * (Translations + Definition batch), and secondary blocks fade in once
 * when they replace pending placeholders or arrive after Frame 0.
 */
export type ReadingArrivalCues = {
	readonly headword?: boolean;
	readonly meaning?: boolean;
	readonly secondary?: boolean;
};

/** Quiet footer escape hatch on a compound-arrived Reading or Lemma Sheet. */
export type CompoundSenseEscapeCapability = {
	readonly pending: boolean;
	readonly error: string | null;
	readonly lookupAnother: () => Promise<void>;
};

/** Inspection hooks exposed on a Reading NoteFrame for deterministic playtest & E2E settling. */
export type ReadingInspectionAttributes = {
	readonly state:
		| "resolving"
		| "knowledge-loading"
		| "knowledge-incomplete"
		| "knowledge-failed"
		| "settled";
	readonly knowledgeStatus?: "Absent" | "Partial" | "Full";
	readonly knowledgeActivity?: "Idle" | "Loading" | "Failed";
	readonly requestId?: string;
	readonly readingId?: string;
};

export type ReadingPresentationCapabilities = {
	readonly grammaticalAlternatives?: {
		readonly follow: (readingKey: string) => Promise<void>;
		readonly pending: boolean;
		readonly error: string | null;
	};
	readonly presentation?: "Card" | "Sheet";
	readonly knowledgeSettings: KnowledgePreferences;
	readonly sourceContexts: {
		readonly items: readonly SourceContext[];
		readonly hasMore: boolean;
		readonly isLoading: boolean;
		readonly error: string | null;
		readonly loadMore: (() => Promise<void>) | null;
	};
	readonly personalAnnotation: {
		readonly isSaving: boolean;
		readonly error: string | null;
		readonly save: ((text: string) => Promise<void>) | null;
	};
	/**
	 * Makes the Definition block read like a Sentence: its Segments select
	 * like the reader's. Only a Sheet offers this; a Card leaves it undefined.
	 */
	readonly definition?: DefinitionCapabilities;
	/**
	 * Makes a phraseme Breakdown block read like a Sentence: its Constituents
	 * select like the reader's and resolve in the phraseme's context. Only a
	 * Sheet offers this; a Card leaves it undefined.
	 */
	readonly breakdown?: DefinitionCapabilities;
	/** Triggers sticky pronoun pen marks in the open reader for one quoted occurrence. */
	readonly explainPronoun?: (target: PronounExplainTarget) => void;
	/** Mastery & front-Card fallback cues for Authored Guides (ADR 0058). */
	readonly guides?: GuideCueCapabilities;
	/** One-shot opacity arrival cues for Beat 1, Beat 2, and secondary blocks (Decision A3). */
	readonly arrival?: ReadingArrivalCues;
	/** Single-line quiet escape hatch when opened from a compound/source Reading Sheet. */
	readonly compoundSenseEscape?: CompoundSenseEscapeCapability;
	/** Optional lifecycle/request metadata mirrored onto `NoteFrame` data attributes. */
	readonly inspection?: ReadingInspectionAttributes;
	readonly follow: (
		target: WorkspaceTarget,
		presentationContext?: NotePresentationContext,
	) => void;
};

export type DefinitionCapabilities = {
	readonly selectedSegmentKey: string | null;
	readonly error: string | null;
	readonly selectSegment: (
		sentenceId: Id<"sentences">,
		clickedSegmentIndex: number,
		anchorElement: HTMLElement,
		seedContext?: SegmentSelectionSeedContext,
	) => Promise<void>;
};

export type RoutePresentationCapabilities = {
	readonly presentation?: "Card" | "Sheet";
	readonly activeAnalysisKey?: Id<"surfaces">;
	/** The Segment the click that dealt an Attestation landed on. */
	readonly clickedSegmentIndex?: number;
	/** The Reading the Deck that dealt a Lemma leads to. */
	readonly activeReadingId?: Id<"readings">;
	readonly pagination: {
		readonly hasMore: boolean;
		readonly isLoading: boolean;
		readonly error: string | null;
		readonly loadMore: (() => Promise<void>) | null;
	};
	/** Triggers sticky pronoun pen marks in the open reader for one quoted occurrence. */
	readonly explainPronoun?: (target: PronounExplainTarget) => void;
	/** Mastery & front-Card fallback cues for Authored Guides (ADR 0058). */
	readonly guides?: GuideCueCapabilities;
	/** Single-line quiet escape hatch when opened from a compound/source Reading Sheet. */
	readonly compoundSenseEscape?: CompoundSenseEscapeCapability;
	readonly follow: (
		target: WorkspaceTarget,
		presentationContext?: NotePresentationContext,
	) => void;
};

export type SurfacePresentationCapabilities = {
	readonly presentation?: "Card" | "Sheet";
	readonly activeAnalysisKey?: Id<"surfaces">;
	readonly pagination?: RoutePresentationCapabilities["pagination"];
	/** Mastery controls for Authored Guides on Surface Notes (ADR 0058). */
	readonly guides?: GuideCueCapabilities;
	readonly follow: (
		target: WorkspaceTarget,
		presentationContext?: NotePresentationContext,
	) => void;
};

export type ShadowPresentationCapabilities = {
	readonly presentation?: "Card" | "Sheet";
	readonly references: {
		readonly items: readonly ShadowNoteReferrer[];
		readonly hasMore: boolean;
		readonly isLoading: boolean;
		readonly error: string | null;
		readonly loadMore: (() => Promise<void>) | null;
	};
	readonly cleanup: {
		readonly activeLocator: string | null;
		readonly actionError: string | null;
		readonly outcome: string | null;
		readonly resolve: ((locatorKey: string) => Promise<void>) | null;
	};
	/** On-demand Citation Lookup (`Look up [word]` / `Look up another [word]`) (ADR 0050). */
	readonly lookup?: {
		readonly pending: boolean;
		readonly error: string | null;
		readonly resolve: (options?: {
			readonly forceNewSense?: boolean;
		}) => Promise<void>;
	};
	readonly follow: (
		target: WorkspaceTarget,
		presentationContext?: NotePresentationContext,
	) => void;
};
