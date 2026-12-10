/**
 * Dumgen's public entry (Dumgen ADR 0007, #701, #859). It re-exports
 * Dumtext's readers and splitter, which lived here until #1294, so its
 * consumers keep their imports for now: `extractPastedText`,
 * `extractTextFile`, `scrollFromHtml`, `extractedTextFromMarkdown`
 * (consumed by filler-de#49, outside this repository, so knip's baseline
 * keeps it), `parseScroll` and `splitScroll`.
 * `operations` are Dumgen's operations, Effect 4 Effects that name the
 * models they need (Dumgen ADR 0009): `language.detect`,
 * which gives each Sentence its Detected Language (Dumgen ADR 0001);
 * `segment.inUnits`, which turns each Sentence into
 * its Segments and its biggest units, each with its route or `Unresolved`,
 * and needs `Jev | SegmentProposer` (Dumgen ADR 0010); `resolve.grammar`, which
 * resolves a stored unit's Attestation with jev judging and Luna writing;
 * `resolve.reading`, which picks a stored Emoji Description of the
 * Attestation's Lemma or writes a new one; `translate.sentence`, which
 * translates one Sentence with Luna (#1210); `explain.pronoun`, which
 * picks the nouns a pronoun refers to with Luna; `knowledge.produce`,
 * which fills the resolved Reading's missing Knowledge aspect by aspect;
 * and `knowledge.accumulateTranslations`, which adds the translations a
 * later occurrence needs to a Reading's stored ones (ADR 0047).
 * `DumgenLive(options)` is the Layer a host provides them, once per
 * action, over its transports: `JevTransport.typeSafe` and
 * `LunaTransport.openAI` in production, `fromAsk` over a fake elsewhere,
 * both `fetch` with no `node:*` import. `TraceSink` and `TracePayloads`
 * say where each operation's trace goes and what it keeps, per program.
 */

export {
	cutBySize,
	type ExtractedText,
	extractedTextFromMarkdown,
	extractPastedText,
	extractTextFile,
	parseScroll,
	type Scroll,
	scrollFromHtml,
	splitScroll,
} from "dumtext";
export { TracePayloads, TraceSink } from "./call.js";
export { DumgenLive } from "./dumgen-live.js";
export { InvalidModelOutput, ProviderFailure } from "./errors.js";
export type {
	ContextDifficulty,
	ContrastExplanation,
	ContrastItem,
	ContrastMinimalPair,
	ExplainContrastEntry,
	ExplainContrastInput,
	ExplainPronounInput,
	PassageSentence,
} from "./explain/types.js";
export { Jev, JevTransport } from "./jev-call.js";
export type {
	AccumulateTranslationsInput,
	AccumulateValencyInput,
	ShadowPromotionDecision,
	ShadowPromotionPair,
	TranslationAccumulation,
	ValencyAccumulation,
	VerifyShadowPromotionsInput,
} from "./knowledge/types.js";
export type {
	DetectedLanguage,
	LanguagedText,
} from "./language/detect.js";
export type { LunaAsk, LunaConfiguration, LunaRequest } from "./luna.js";
export {
	type BatchLine,
	type BatchRequest,
	type BatchState,
	createOpenAILunaBatch,
	type LunaBatch,
} from "./luna-batch.js";
export { Luna, LunaTransport, lunaTokens } from "./luna-call.js";
export {
	createOpenAILunaBodyAsk,
	type LunaBodyAsk,
} from "./openai-luna.js";
export type { OperationTrace } from "./operation-trace.js";
export { operations } from "./operations.js";
export {
	defaultSegmentProposerConfiguration,
	SegmentProposer,
} from "./proposer-call.js";
export {
	type LunaRequestAhead,
	lunaAheadStages,
	lunaRequestAhead,
} from "./resolve/luna-ahead.js";
export type {
	DictionaryLookupCandidate,
	DictionaryLookupResolution,
	GrammarResolution,
	JudgedGrammar,
	MorphemeRootResolution,
	ReadingResolution,
	ResolveDictionaryLookupInput,
	ResolveGrammarInput,
	ResolveMorphemeRootInput,
	ResolveReadingInput,
} from "./resolve/types.js";
export type { Answer } from "./segment/ask.js";
export type { SentenceCancelSignal } from "./segment/in-units.js";
export type { JevAsk, JevRequest } from "./segment/jev.js";
export type {
	Route,
	SegmentedSentence,
	SegmentedText,
	Unit,
} from "./segment/segmented-sentence.js";
export { stitchedText } from "./segment/stitched-text.js";
export {
	lunaRequestKey,
	type StoredLunaAnswer,
	storedLunaAsk,
} from "./stored-luna.js";
export type {
	TranslateSelectionInput,
	TranslateSentenceInput,
} from "./translate/types.js";
