/**
 * Dumgen's operations (Dumgen ADR 0009, ADR 0010). Each is an Effect whose
 * error channel holds only `ProviderFailure` and `InvalidModelOutput` (#552),
 * and whose requirements name the services it reaches: `Jev`, `Luna`,
 * `SegmentProposer`, or a combination. `segment.inUnits` needs
 * `Jev | SegmentProposer` and never reaches resolution's `Luna`.
 * `DumgenLive` provides them; `runOperation` gives each its own `CallLog` and
 * trace.
 */
import type * as Effect from "effect/Effect";
import { runOperation } from "./call.js";
import type { InvalidModelOutput, ProviderFailure } from "./errors.js";
import { explainContext } from "./explain/context.js";
import { explainContrast } from "./explain/contrast.js";
import { explainPronoun } from "./explain/pronoun.js";
import type {
	Antecedent,
	ContrastExplanation,
	ExplainContextInput,
	ExplainContrastInput,
	ExplainPronounInput,
	ExplainUsageInput,
	PassageContext,
	UsageExplanation,
} from "./explain/types.js";
import { explainUsage } from "./explain/usage.js";
import type { Jev } from "./jev-call.js";
import { accumulateTranslations } from "./knowledge/accumulate.js";
import { accumulateValency } from "./knowledge/accumulate-valency.js";
import { produceKnowledge } from "./knowledge/produce.js";
import type {
	AccumulateTranslationsInput,
	AccumulateValencyInput,
	KnowledgeProduction,
	ProduceKnowledgeInput,
	ShadowPromotionDecision,
	TranslationAccumulation,
	ValencyAccumulation,
	VerifyShadowPromotionsInput,
} from "./knowledge/types.js";
import { verifyShadowPromotions } from "./knowledge/verify-shadow-promotions.js";
import {
	type DetectLanguagesInput,
	detectLanguages,
	type LanguagedText,
} from "./language/detect.js";
import type { Luna } from "./luna-call.js";
import type { SegmentProposer } from "./proposer-call.js";
import { resolveDictionaryLookup } from "./resolve/dictionary-lookup.js";
import { resolveGrammar } from "./resolve/grammar.js";
import { resolveMorphemeRoot } from "./resolve/morpheme-root.js";
import { resolveReading } from "./resolve/reading.js";
import type {
	DictionaryLookupResolution,
	GrammarResolution,
	MorphemeRootResolution,
	ReadingResolution,
	ResolveDictionaryLookupInput,
	ResolveGrammarInput,
	ResolveMorphemeRootInput,
	ResolveReadingInput,
} from "./resolve/types.js";
import { constituentsOf, morphemesOf } from "./segment/breakdown.js";
import type {
	BreakdownInput,
	Constituents,
	ProducedPiece,
} from "./segment/breakdown-pieces.js";
import { type InUnitsInput, segmentText } from "./segment/in-units.js";
import type {
	SegmentedText,
	SegmentLanguage,
} from "./segment/segmented-sentence.js";
import { translateSelection } from "./translate/selection.js";
import { translateSentence } from "./translate/sentence.js";
import type {
	SelectionTranslation,
	TranslateSelectionInput,
	TranslateSentenceInput,
} from "./translate/types.js";

type ModelFailure = ProviderFailure | InvalidModelOutput;

export const operations = {
	language: {
		/**
		 * Each Sentence's Detected Language, or none when it stays
		 * undetermined (Dumgen ADR 0001): code settles what script decides,
		 * jev judges the rest in windows, and surroundings fill what neither
		 * placed. A failed window fails the operation; nothing is retried.
		 */
		detect: (
			input: DetectLanguagesInput,
		): Effect.Effect<LanguagedText, ModelFailure, Jev> =>
			runOperation("language.detect", detectLanguages(input)),
	},
	segment: {
		/**
		 * Segments every Sentence and groups its Segments into biggest
		 * units. A Sentence whose model calls fail comes back marked
		 * `failed`, and the others are kept. An unregistered language
		 * or a blank Sentence is a Defect, raised before anything is asked.
		 */
		inUnits: (
			input: InUnitsInput,
		): Effect.Effect<SegmentedText, never, Jev | SegmentProposer> =>
			runOperation("segment.inUnits", segmentText(input)),
		/**
		 * A Reading's Constituents, its immediate parts one level down
		 * (system ADR 0050), or none for a bottom word. The host runs it
		 * only on a Reading with no Source, after Knowledge's `source`
		 * answered none. Code proposes the cuts and Canonical Forms and
		 * jev picks; each piece links to a Unit Shadow. Any failed call
		 * fails it. An unregistered language is a Defect.
		 */
		inConstituents: (
			input: BreakdownInput,
		): Effect.Effect<Constituents, ModelFailure, Jev> =>
			runOperation("segment.inConstituents", constituentsOf(input)),
		/**
		 * A bottom word's Morphemic Breakdown (ADR 0051): prefixes, Root,
		 * suffixes and its Ending, a zero ending included, each linked to
		 * a Morpheme's Unit Shadow. The host runs it only when
		 * `segment.inConstituents` found none on a word with no Source;
		 * every other word's morphemes are
		 * propagated (Dumrel `propagateMorphemes`). A phraseme, a
		 * Morpheme or an unregistered language is a Defect.
		 */
		inMorphemes: (
			input: BreakdownInput,
		): Effect.Effect<readonly ProducedPiece[], ModelFailure, Jev> =>
			runOperation("segment.inMorphemes", morphemesOf(input)),
	},
	resolve: {
		/**
		 * The grammar of the stored unit a click landed on (#859): its
		 * Attestation, or Unresolved, or a Catalog Miss, all as answers. A
		 * click is all-or-nothing: any failed call fails it and interrupts
		 * its other calls. `onJudged` hears what jev judged of an open-route
		 * click before Luna has written its headword. An unregistered
		 * language, a failed Sentence or a unit that is no unit of its
		 * Sentence is a Defect.
		 */
		grammar: <L extends SegmentLanguage = SegmentLanguage>(
			input: ResolveGrammarInput<L>,
		): Effect.Effect<GrammarResolution<L>, ModelFailure, Jev | Luna> =>
			runOperation("resolve.grammar", resolveGrammar(input)),
		/**
		 * The Reading a resolved click lands on (#859, ADR 0031): a stored
		 * Emoji Description it reuses, or a New one, or a Catalog Miss, all
		 * as answers. jev judges the stored candidates first; Luna writes
		 * only after NoMatch or when nothing is stored. Authored Lemmas take
		 * their authored Reading. A click is all-or-nothing, as in grammar.
		 * Bad input, a Foreign Attestation among it, is a Defect.
		 */
		reading: <L extends SegmentLanguage = SegmentLanguage>(
			input: ResolveReadingInput<L>,
		): Effect.Effect<ReadingResolution, ModelFailure, Jev | Luna> =>
			runOperation("resolve.reading", resolveReading(input)),
		/**
		 * On-demand Citation-mode lookup for an unmet Tier C Lexeme/Locution/Saying
		 * Unit Shadow (ADR 0050, ADR 0059): produces a validated Dumling Lemma +
		 * standalone sense without a Scroll Attestation, disambiguating homographs
		 * without inventing compound-only ghost senses.
		 */
		dictionaryLookup: <L extends SegmentLanguage = SegmentLanguage>(
			input: ResolveDictionaryLookupInput<L>,
		): Effect.Effect<
			DictionaryLookupResolution<L>,
			ModelFailure,
			Jev | Luna
		> =>
			runOperation(
				"resolve.dictionaryLookup",
				resolveDictionaryLookup(input),
			),
		/**
		 * Explicit Tier B `Morpheme/Root` explanation triggered by the Root Hub's
		 * `Explain root` CTA (ADR 0051, ADR 0059): returns a validated
		 * `Morpheme/Root` Lemma, Emoji Description, definition, and EN/RU glosses.
		 */
		morphemeRoot: <L extends SegmentLanguage = SegmentLanguage>(
			input: ResolveMorphemeRootInput<L>,
		): Effect.Effect<MorphemeRootResolution<L>, ModelFailure, Jev | Luna> =>
			runOperation("resolve.morphemeRoot", resolveMorphemeRoot(input)),
	},
	translate: {
		/**
		 * One Sentence's translation into a Dumrel translation language
		 * (#1210), Luna's text in one call, with the neighbouring Sentences
		 * as context only. Interrupting it aborts the call. An unregistered
		 * language, a blank Sentence or another translation language is
		 * a Defect, raised before anything is asked.
		 */
		sentence: (
			input: TranslateSentenceInput,
		): Effect.Effect<string, ModelFailure, Luna> =>
			runOperation("translate.sentence", translateSentence(input)),
		/**
		 * One marked `<target>…</target>` span's contextual translation into
		 * one or more Dumrel translation languages, in one Luna call, using
		 * its containing sentence(s) and neighbours as context only.
		 * Interrupting it aborts the call. Bad input is a Defect.
		 */
		selection: (
			input: TranslateSelectionInput,
		): Effect.Effect<readonly SelectionTranslation[], ModelFailure, Luna> =>
			runOperation("translate.selection", translateSelection(input)),
	},
	explain: {
		/**
		 * What one pronoun refers to among the noun units the host offers
		 * in its passage: those candidates, each once, picked by Luna in one
		 * call, or none, with no call when there is no candidate. Interrupting
		 * it aborts the call. An unregistered language, a pronoun outside
		 * the passage's last Sentence or overlapping candidates are a Defect.
		 */
		pronoun: (
			input: ExplainPronounInput,
		): Effect.Effect<readonly Antecedent[], ModelFailure, Luna> =>
			runOperation("explain.pronoun", explainPronoun(input)),
		/**
		 * Encyclopedia-style cultural, historical, ironic, or pragmatic context
		 * for one marked `<target>…</target>` span: fast `jev` judges whether
		 * hidden context exists first, returning `Nothing` without calling Luna
		 * for plain face-value text; otherwise Luna writes a multi-beat entry
		 * using its containing sentence(s), title, and neighbours as context.
		 * Interrupting it aborts the call. Bad input is a Defect.
		 */
		context: (
			input: ExplainContextInput,
		): Effect.Effect<PassageContext, ModelFailure, Jev | Luna> =>
			runOperation("explain.context", explainContext(input)),
		/**
		 * Tier-2b learner usage explanation (ADR 0058): resurfaces a dismissed
		 * curated Guide at $0 with zero model calls when one matches; otherwise
		 * asks Luna in `into` (`en`/`ru`) and validates any `linkedGuideId`
		 * strictly against `catalogGuides`.
		 */
		usage: (
			input: ExplainUsageInput,
		): Effect.Effect<UsageExplanation, ModelFailure, Luna> =>
			runOperation("explain.usage", explainUsage(input)),
		/**
		 * Explicit user-triggered Lexicon Comparator (ADR 0023, ADR 0059):
		 * contrasts 2–4 Readings in `into` (`en`/`ru`), short-circuiting at $0
		 * when a curated ADR 0058 Contrast Guide already covers the set.
		 */
		contrast: (
			input: ExplainContrastInput,
		): Effect.Effect<ContrastExplanation, ModelFailure, Luna> =>
			runOperation("explain.contrast", explainContrast(input)),
	},
	knowledge: {
		/**
		 * The Knowledge one occurrence asks for its resolved Reading (#883):
		 * changes, Pending Semantic Relations and per-aspect failures, all
		 * values. Each aspect's changes reach `onContribution` as soon as it
		 * has them; its failure is the only error, and it interrupts the
		 * rest. Bad input is a Defect.
		 */
		produce: <E = never, L extends SegmentLanguage = SegmentLanguage>(
			input: ProduceKnowledgeInput<E, L>,
		): Effect.Effect<KnowledgeProduction<L>, E, Jev | Luna> =>
			runOperation("knowledge.produce", produceKnowledge(input)),
		/**
		 * The translations one occurrence adds to a Reading that already
		 * has some (ADR 0047): per language, jev judges whether a stored
		 * one covers the occurrence, and only after NoMatch does Luna write
		 * the occurrence's equivalents, without seeing the stored ones.
		 * Out comes a Contribute of those not stored yet per language, and
		 * per-language failures, all values. Bad input is a Defect.
		 */
		accumulateTranslations: <L extends SegmentLanguage = SegmentLanguage>(
			input: AccumulateTranslationsInput<L>,
		): Effect.Effect<TranslationAccumulation<L>, never, Jev | Luna> =>
			runOperation(
				"knowledge.accumulateTranslations",
				accumulateTranslations(input),
			),
		/**
		 * The concrete Valency Pattern one occurrence realizes and adds to a
		 * Reading's accumulated patterns (ADR 0034): jev judges stored
		 * patterns first, and only after NoMatch (or when none are stored)
		 * does Luna extract the occurrence's concrete pattern. Returns both
		 * any Contribute change and the Attestation's `realizedPattern`.
		 */
		accumulateValency: <L extends SegmentLanguage = SegmentLanguage>(
			input: AccumulateValencyInput<L>,
		): Effect.Effect<ValencyAccumulation<L>, never, Jev | Luna> =>
			runOperation(
				"knowledge.accumulateValency",
				accumulateValency(input),
			),
		/**
		 * Step-3 bounded Shadow promotion verification (ADR 0023, ADR 0059):
		 * verifies up to 10 `(PendingSemanticRelation, CandidateReading)` pairs
		 * in one batched `jev` request, returning `Promote`, `Reject`, or `Unsure`.
		 */
		verifyShadowPromotions: (
			input: VerifyShadowPromotionsInput,
		): Effect.Effect<
			readonly ShadowPromotionDecision[],
			ModelFailure,
			Jev
		> =>
			runOperation(
				"knowledge.verifyShadowPromotions",
				verifyShadowPromotions(input),
			),
	},
};
