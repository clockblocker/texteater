/**
 * Declarative `LanguageSegmentationProfile<L>` seam (Dumgen ADR 0010):
 * every language (`de`, `nl`, `he`, `en`, and future languages) supplies its
 * lexical inventories, deterministic closed units, hard exclusions, structural
 * pair candidates, and route catalog behind this single interface. The shared
 * engine (`prepass.ts`, `audit-plan.ts`, `assemble.ts`, `run.ts`) owns all
 * graph assembly, rule audits, symmetric rescue, and routing mechanics.
 */
import type * as Dumling from "dumling/types";
import type { Answers } from "../ask.js";
import type { ProposalRelation, VerbSubkind } from "../proposer.js";
import type { ClosedClassIdentity, Segment } from "../segmented-sentence.js";
import type {
	EnginePiece,
	EngineRoute,
	EngineSentence,
	ForcedClosedUnit,
	PrePassResult,
	QuestionMap,
	RescueChoiceSpec,
	RescuePairSpec,
} from "./types.js";

export type RouteScope = "singleton" | "lexeme-multi" | "locution-only" | "all";

export type DeterministicRouteExtras = {
	readonly verbComplexGroups?: ReadonlySet<string>;
	readonly namePieceSets?: readonly ReadonlySet<number>[];
	readonly displacedArticles?: ReadonlySet<number>;
	readonly forcedPronounIds?: ReadonlySet<number>;
};

export type ForcedClosedResult = {
	readonly units: readonly ForcedClosedUnit[];
	readonly forbidPairs?: readonly string[];
	readonly forcedArticles?: readonly number[];
};

export type PrePassRoleSets = {
	readonly article: ReadonlySet<number>;
	readonly reflexive: ReadonlySet<number>;
	readonly expletive: ReadonlySet<number>;
	readonly particle: ReadonlySet<number>;
	readonly prep: ReadonlySet<number>;
	readonly aux: ReadonlySet<number>;
	readonly inAny: ReadonlySet<number>;
	readonly pairKeys: ReadonlySet<string>;
};

type SingletonRouteHooks<PlanState> = {
	readonly addQuestions: (params: {
		readonly sentence: EngineSentence;
		readonly piece: EnginePiece;
		readonly questions: QuestionMap;
		readonly planState: PlanState;
	}) => void;
	readonly resolveRoute: (params: {
		readonly sentence: EngineSentence;
		readonly piece: EnginePiece;
		readonly answers: Answers;
		readonly planState: PlanState;
	}) => string;
	readonly identityOf: (params: {
		readonly sentence: EngineSentence;
		readonly piece: EnginePiece;
		readonly answers: Answers;
		readonly routeKey: string;
		readonly planState: PlanState;
	}) => ClosedClassIdentity | undefined;
};

export type LanguageSegmentationProfile<
	L extends Dumling.Language = Dumling.Language,
	PlanState = undefined,
> = {
	readonly language: L;

	/** Builds the engine's dense piece view from raw Stage-0 segments. */
	readonly buildSentence: (segments: readonly Segment[]) => EngineSentence;

	/** Lowercased canonical spelling of `piece` for lexical set lookups. */
	readonly lowerWord: (piece: EnginePiece) => string;

	// --- Route catalog & deterministic routing ---
	readonly routeKeys: (scope: RouteScope) => readonly string[];
	readonly routeCriteria: (keys: readonly string[]) => Record<string, string>;
	readonly isValidRouteKey: (key: string) => boolean;
	readonly routeObject: (key: string) => EngineRoute<L> | "Unresolved";
	readonly deterministicRoute: (
		sentence: EngineSentence,
		group: readonly number[],
		family: "Lexeme" | "Locution" | "Saying",
		fixedRoutes: ReadonlyMap<string, string>,
		extras?: DeterministicRouteExtras,
	) => string | undefined;

	// --- Core lexical classifiers ---
	readonly isArticle: (piece: EnginePiece) => boolean;
	readonly isDetLike: (piece: EnginePiece) => boolean;
	readonly isNounLike: (piece: EnginePiece) => boolean;
	readonly isAdposition: (piece: EnginePiece) => boolean;
	readonly isNegation?: (piece: EnginePiece) => boolean;
	readonly isInfinitiveMarkerPair?: (
		first: EnginePiece,
		second: EnginePiece,
	) => boolean;
	readonly isReflexive?: (piece: EnginePiece) => boolean;
	readonly isExpletive?: (piece: EnginePiece) => boolean;
	readonly isGovernablePrep?: (
		sentence: EngineSentence,
		piece: EnginePiece,
	) => boolean;
	readonly isSeinLike?: (piece: EnginePiece) => boolean;
	readonly isHabenLike?: (piece: EnginePiece) => boolean;
	readonly isChainParticiple?: (piece: EnginePiece) => boolean;
	readonly isLassenLike?: (piece: EnginePiece) => boolean;
	readonly isRecipientAux?: (piece: EnginePiece) => boolean;
	readonly isCoreferentReflexive?: (
		sentence: EngineSentence,
		clauseOf: ReadonlyMap<number, number>,
		piece: EnginePiece,
	) => boolean;

	// --- Step 2a: Deterministic forced units, expansion, and hard vetoes ---
	readonly forcedClosedUnits?: (
		sentence: EngineSentence,
		bracketClauseOf: ReadonlyMap<number, number>,
	) => ForcedClosedResult;

	/** True when non-saying, non-correlator units cannot cross parenthetical spans. */
	readonly enforceSameSpan?: boolean;

	/** Optional negation-in-correlator validator (`nicht nur ... sondern`). */
	readonly isValidNegativeCorrelator?: (words: readonly string[]) => boolean;

	/** Fixed 2-word negative locutions allowed through bare-negation guard. */
	readonly allowedTwoWordNegativeLocutionWords?: ReadonlySet<string>;

	/** Returns true when a binary verbal-complex has inverted (head, dep) order. */
	readonly shouldSwapVerbalHeadDep?: (
		dep: EnginePiece,
		head: EnginePiece,
	) => boolean;

	/** Returns true when a candidate atomic proposal is unconditionally vetoed. */
	readonly vetoAtomic: (params: {
		readonly sentence: EngineSentence;
		readonly clauseOf: ReadonlyMap<number, number>;
		readonly relation: ProposalRelation;
		readonly members: readonly number[];
		readonly head: number | null;
		readonly dependent: number | null;
	}) => boolean;

	/** Strips non-coreferent personal pronouns from locution members if applicable. */
	readonly filterLocutionMembers?: (
		sentence: EngineSentence,
		clauseOf: ReadonlyMap<number, number>,
		members: readonly number[],
	) => number[];

	/** Infers the formal `VerbSubkind` for a binary verbal-complex pair. */
	readonly inferVerbSubkind: (
		dep: EnginePiece,
		head: EnginePiece,
		provided: VerbSubkind | null,
	) => VerbSubkind;

	/** Picks the main verb head when decomposing a 3+-piece verbal complex. */
	readonly isNonMainVerbSatellite?: (piece: EnginePiece) => boolean;

	/** Trims over-long correlators to their true anchors (`[um, zu, verb]` -> `[um, zu]`). */
	readonly trimCorrelator?: (
		sentence: EngineSentence,
		members: readonly number[],
	) => readonly number[];

	/** Expands multi-token correlators (`nicht nur ... sondern auch`). */
	readonly expandCorrelatorMembers?: (
		sentence: EngineSentence,
		members: readonly number[],
		isOpen?: (id: number) => boolean,
	) => number[];

	// --- Step 2b: Rule-audit & rescue configuration ---
	readonly perfectAuxCriteria?: Readonly<Record<string, string>>;
	readonly activePerfectHabenKey?: string;
	readonly lassenVerbLabel?: string;
	readonly isStateAmbiguous?: (
		dep: EnginePiece,
		head: EnginePiece,
		subkind: VerbSubkind | null,
	) => boolean;
	readonly isParticlePrepClash?: (
		sentence: EngineSentence,
		dep: EnginePiece,
		subkind: VerbSubkind | null,
	) => boolean;
	readonly needsArticleCheck: (
		origin: "primary" | "borderline",
		dep: EnginePiece,
		head: EnginePiece,
	) => boolean;
	readonly articleCheckPrompt: (
		dep: EnginePiece,
		head: EnginePiece,
	) => string;
	readonly phraseSnippet: (
		sentence: EngineSentence,
		prep: EnginePiece,
	) => readonly number[];
	readonly canBeLiteralIdiomVerb?: (piece: EnginePiece) => boolean;
	readonly canBeLiteralIdiomNoun?: (
		piece: EnginePiece,
		id: number,
		prepId: number | undefined,
		headId: number | null,
	) => boolean;

	// --- Step 2b: Symmetric rescue builders ---
	readonly addRescueQuestions: (params: {
		readonly sentence: EngineSentence;
		readonly prePass: PrePassResult;
		readonly primaryByRole: PrePassRoleSets;
		readonly questions: QuestionMap;
		readonly rescueChoices: RescueChoiceSpec[];
		readonly rescuePairs: RescuePairSpec[];
		readonly skipGovPrepRescue?: boolean;
	}) => void;

	// --- Step 3: Assembly, structural routes, post-processing, singleton routing ---
	readonly structuralUnitRoute: (
		sentence: EngineSentence,
		kind: string,
		members: readonly number[],
		name: string,
	) => {
		readonly route?: string;
		readonly isLocution: boolean;
		readonly lockAll: boolean;
		readonly forcedPronounId?: number;
	};
	readonly canonicalSpelledApartName?: (
		sentence: EngineSentence,
		members: readonly number[],
	) => string;
	readonly nearestClauseModalPassiveRefl?: (
		sentence: EngineSentence,
		clauseOf: ReadonlyMap<number, number>,
		pieceId: number,
		isOpen: (id: number) => boolean,
	) => number | undefined;
	readonly strandedSplitAdverbs?: (
		sentence: EngineSentence,
		bracketClauseOf: ReadonlyMap<number, number>,
		isOpen: (id: number) => boolean,
	) => readonly {
		readonly members: readonly number[];
		readonly name: string;
	}[];
	readonly absorbLocutionNeighbors?: (params: {
		readonly sentence: EngineSentence;
		readonly keptMembers: readonly number[];
		readonly siblings: ReadonlyMap<number, readonly number[]>;
		readonly articleOfNoun: ReadonlyMap<number, number>;
		readonly isOpen: (id: number) => boolean;
		readonly edges: [number, number][];
		readonly locutionPieces: Set<number>;
	}) => void;
	readonly repairStrandedFusedArticles?: (params: {
		readonly sentence: EngineSentence;
		readonly prePass: PrePassResult;
		readonly groupOf: ReadonlyMap<number, readonly number[]>;
		readonly siblings: ReadonlyMap<number, readonly number[]>;
		readonly articleOfNoun: Map<number, number>;
		readonly isOpen: (id: number) => boolean;
		readonly edges: [number, number][];
		readonly locutionPieces: Set<number>;
	}) => void;
	readonly binomialWords?: ReadonlySet<string>;
	/** True when a single contiguous word split into prefix+stem (e.g. Hebrew בבקשה) takes Lexeme family. */
	readonly contiguousWordIsLexeme?: boolean;
	readonly overrideMultiPieceRoute?: (params: {
		readonly sentence: EngineSentence;
		readonly group: readonly number[];
		readonly family: "Lexeme" | "Locution" | "Saying";
		readonly verbComplexPieces: ReadonlySet<number>;
		readonly probabilities: Readonly<Record<string, number>>;
	}) => string | undefined;
	readonly keepAdjacentInterjectionsApart?: (
		prev: EnginePiece,
		cur: EnginePiece,
	) => boolean;
	readonly mergeAdjacentInterjections?: boolean;

	// --- Per-plan state for singleton routing & identity ---
	readonly createPlanState: (sentence: EngineSentence) => PlanState;
	readonly mergePlanStates: (base: PlanState, extra: PlanState) => PlanState;
	readonly singletonRoutes: SingletonRouteHooks<PlanState>;
};
