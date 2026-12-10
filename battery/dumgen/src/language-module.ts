/**
 * The seam each language plugs into (#772): what Dumgen's operations need
 * from one language. Every operation looks the module up by language and
 * treats an unregistered language as bad input, a Defect; each language's
 * own prompts, fusion/proclitic handling, reflexive rules and engines stay
 * behind its module. `languages.ts` registers the modules.
 */
import type * as Dumling from "dumling/types";
import type * as Effect from "effect/Effect";
import type { CallLog } from "./call.js";
import type { InvalidModelOutput, ProviderFailure } from "./errors.js";
import type { Jev } from "./jev-call.js";
import type {
	AccumulateTranslationsInput,
	AccumulateValencyInput,
	KnowledgeProduction,
	ProduceKnowledgeInput,
	TranslationAccumulation,
	ValencyAccumulation,
} from "./knowledge/types.js";
import type { StagedLunaDraft } from "./luna.js";
import type { Luna } from "./luna-call.js";
import type { MarkTargetSegment } from "./resolve/reading-helpers.js";
import type {
	GrammarResolution,
	ResolveGrammarInput,
} from "./resolve/types.js";
import type { Ask, AskFailure } from "./segment/ask.js";
import type {
	BreakdownInput,
	Constituents,
	ProducedPiece,
} from "./segment/breakdown-pieces.js";
import type { Propose } from "./segment/proposer.js";
import type {
	Segment,
	SegmentLanguage,
	Unit,
} from "./segment/segmented-sentence.js";
import type { Degraded } from "./segment/stage-graph.js";

/** The services the bodies of the operations that write need: jev, Luna and their operation's log. */
type Needs = Jev | Luna | CallLog;

/**
 * One Sentence after the Segment stage: its Stitched Text, its Segments and
 * the Segments whose written run kept its spelling unresolved.
 */
export type SentenceSegmentation = {
	readonly text: string;
	readonly segments: readonly Segment[];
	readonly unresolved: readonly number[];
};

/**
 * One Sentence's units from the unit stage, and the stages it settled
 * without their failed request's answers, each as its declaration says.
 */
type SentenceUnits = {
	readonly units: readonly Unit[];
	readonly degraded: readonly Degraded[];
};

/** Judge question copy supplied by a language for `resolve.reading`. */
type ReadingJudgeQuestions = {
	readonly stored: string;
	readonly storedWithAuthored: string;
	readonly noMatch: string;
	readonly verify: string;
	readonly verifyTrue: string;
	readonly verifyFalse: string;
	readonly authored: string;
};

/**
 * Optional lexical-reflexive marker policy for `resolve.reading` (ADR 0052).
 * Languages with pronominal lexical reflexives (`de`, `en`, `nl`) supply it;
 * languages without them (Hebrew `HITPAEL`) leave it undefined.
 */
type ReadingReflexivePolicy<L extends SegmentLanguage = SegmentLanguage> = {
	readonly marker: string;
	readonly holdsReflexive: (attestation: Dumling.Attestation<L>) => boolean;
};

/** Language-owned prompts and optional reflexive policy for `resolve.reading`. */
export type ReadingLanguageConfig<L extends SegmentLanguage = SegmentLanguage> =
	{
		readonly judgePolicy: Readonly<Record<string, string>>;
		readonly judgeQuestion: ReadingJudgeQuestions;
		readonly generationPrompt: string;
		readonly emojiDescriptionSchemaDescription: string;
		readonly reflexivePolicy?: ReadingReflexivePolicy<L>;
	};

export type LanguageModule<L extends SegmentLanguage = SegmentLanguage> = {
	readonly segment: {
		/** The Segment stage: one Sentence's Segments, cut with jev. */
		readonly segments: (
			sentence: string,
			ask: Ask,
		) => Effect.Effect<SentenceSegmentation, AskFailure>;
		/**
		 * Optional batch Segment stage: resolves unambiguous Sentences
		 * synchronously and batches all remaining Sentences' ambiguous runs
		 * into a single `segments` jev request.
		 */
		readonly prepareSegmentsBatch?: (sentences: readonly string[]) => {
			readonly immediate: ReadonlyMap<number, SentenceSegmentation>;
			readonly pending: readonly number[];
			readonly resolvePending: (
				ask: Ask,
			) => Effect.Effect<
				ReadonlyMap<number, SentenceSegmentation>,
				AskFailure
			>;
		};
		/** The Segments code alone cuts, for a Sentence whose Segment stage failed. */
		readonly writtenSegments: (sentence: string) => SentenceSegmentation;
		/** The unit stage: the Sentence's biggest units, each with its route or `Unresolved`. */
		readonly units: (
			segmentation: SentenceSegmentation,
			ask: Ask,
			propose?: Propose,
		) => Effect.Effect<SentenceUnits, AskFailure>;
		/** The body of `segment.inConstituents`: a Reading's immediate parts, or none. */
		readonly constituents: (
			input: BreakdownInput,
			ask: Ask,
		) => Effect.Effect<Constituents, AskFailure>;
		/** The body of `segment.inMorphemes`: a single-word Lexeme's morphemes. */
		readonly morphemes: (
			input: BreakdownInput,
			ask: Ask,
		) => Effect.Effect<readonly ProducedPiece[], AskFailure>;
	};
	/**
	 * Marks a unit's Segments in a Sentence with `<TARGET>…</TARGET>`.
	 * Opaque to core operations so each language owns its own partial-word
	 * spelling rules (fusions in German, proclitics in Hebrew, etc.).
	 */
	readonly markTargetInSentence: (
		segments: readonly MarkTargetSegment[],
		targetSegments: readonly number[],
	) => string;
	/** Prompts and optional reflexive policy for `resolve.reading`. */
	readonly reading: ReadingLanguageConfig<L>;
	/** The body of `resolve.grammar` for a click on a Sentence that segmented. */
	readonly resolveGrammar: (
		input: ResolveGrammarInput<L>,
	) => Effect.Effect<
		GrammarResolution<L>,
		ProviderFailure | InvalidModelOutput,
		Needs
	>;
	/**
	 * The Luna request `resolveGrammar` sends for the click before jev
	 * answers, if any, with its stage, so a host may ask it ahead (#1351).
	 */
	readonly lunaAhead: (
		input: ResolveGrammarInput<L>,
	) => StagedLunaDraft | undefined;
	/** The Luna stages this language's `lunaAhead` may build. */
	readonly lunaAheadStages: readonly string[];
	/** System prompt for `translate.sentence`. */
	readonly translateSentencePrompt: string;
	/** System prompt for `translate.selection`. */
	readonly translateSelectionPrompt: string;
	/** System prompt for `explain.pronoun`. */
	readonly explainPronounPrompt: string;
	/** System prompt for `explain.context`. */
	readonly explainContextPrompt: string;
	/** The body of `knowledge.produce` for a Reading of the language. */
	readonly produceKnowledge: <E>(
		input: ProduceKnowledgeInput<E, L>,
	) => Effect.Effect<KnowledgeProduction<L>, E, Needs>;
	/** The body of `knowledge.accumulateTranslations` for a Reading of the language. */
	readonly accumulateTranslations: (
		input: AccumulateTranslationsInput<L>,
	) => Effect.Effect<TranslationAccumulation<L>, never, Needs>;
	/** The body of `knowledge.accumulateValency` for a Reading of the language. */
	readonly accumulateValency: (
		input: AccumulateValencyInput<L>,
	) => Effect.Effect<ValencyAccumulation<L>, never, Needs>;
};

/** Each registered language's module. */
export type LanguageModules = {
	readonly [L in SegmentLanguage]: LanguageModule<L>;
};

/** The module of `language`, or undefined where none is registered. */
export function languageModuleOf<L extends SegmentLanguage>(
	modules: LanguageModules,
	language: L,
): LanguageModule<L> | undefined;
export function languageModuleOf(
	modules: LanguageModules,
	language: string,
): LanguageModule | undefined;
export function languageModuleOf(
	modules: LanguageModules,
	language: string,
): LanguageModule | undefined {
	return Object.entries(modules).find(([key]) => key === language)?.[1] as
		| LanguageModule
		| undefined;
}

/** Dynamic Defect message when an operation receives an unregistered language. */
export function unsupportedLanguageMessage(
	operation: string,
	modules: LanguageModules,
	language: string,
): string {
	const registered = Object.keys(modules).map((code) => JSON.stringify(code));
	return `${operation} supports ${registered.join(", ")} only, not ${JSON.stringify(language)}`;
}
