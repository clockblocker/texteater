/**
 * Language-neutral types and dense piece extraction for the unified
 * `segment.inUnits` engine (`de`, `nl`, `he`, `en`, and future languages).
 */
import type * as Dumling from "dumling/types";
import type { AskRequest } from "../ask.js";
import type { ProposalRelation, VerbSubkind } from "../proposer.js";
import type {
	ClosedClassIdentity,
	Segment,
	WordSeparation,
} from "../segmented-sentence.js";
import type { Degraded } from "../stage-graph.js";

/** Any Dumling Family that a biggest unit routes to (excludes Morpheme). */
type EngineUnitFamily<L extends Dumling.Language> = Exclude<
	Dumling.Family<L>,
	"Morpheme"
>;

/** A Dumling route object for any Dumling language `L`. */
export type EngineRoute<L extends Dumling.Language> = {
	[F in EngineUnitFamily<L>]: {
		readonly language: L;
		readonly family: F;
		readonly kind: Dumling.Kind<L, F>;
	};
}[EngineUnitFamily<L>];

/** One biggest unit produced by the generic segmentation engine for language `L`. */
export type EngineUnit<L extends Dumling.Language> = {
	segments: number[];
	route: EngineRoute<L> | "Unresolved";
	variants?: EngineRoute<L>[];
	identity?: ClosedClassIdentity;
};

/** Output of `segmentUnitsWithEngine` for language `L`. */
export type EngineUnitsResult<L extends Dumling.Language> = {
	readonly units: readonly EngineUnit<L>[];
	readonly degraded: readonly Degraded[];
};

/** One 1-based clickable `ResolvableText` piece inside an `EngineSentence`. */
export type EnginePiece = {
	readonly id: number;
	readonly segment: number;
	readonly text: string;
	readonly surface: string;
	readonly word: string;
	readonly clause: number;
	readonly span: number;
	readonly fusedWord?: string;
};

/** One Sentence prepared for the generic segmentation engine. */
export type EngineSentence = {
	readonly text: string;
	readonly pieces: readonly EnginePiece[];
	readonly segments: readonly Segment[];
	readonly wordSeparation?: WordSeparation;
};

export type QuestionMap = AskRequest["questions"];
export type StateRecord = AskRequest["state"];

export type CandidateOrigin = "primary" | "borderline";

export type NormalizedCandidate = {
	readonly key: string;
	readonly origin: CandidateOrigin;
	readonly relation: ProposalRelation;
	readonly members: readonly number[];
	readonly head: number | null;
	readonly dependent: number | null;
	readonly verbSubkind: VerbSubkind | null;
	readonly subMembers: readonly (readonly number[])[] | null;
};

export type ForcedClosedUnit = {
	readonly members: readonly number[];
	readonly family: "Lexeme" | "Locution";
	readonly fixedRoute?: string;
	readonly narrowedRouteKeys?: readonly string[];
	readonly verbalRole?: "aux" | "particle";
	readonly lockAll: boolean;
	readonly source: string;
};

export type PrePassResult = {
	readonly clauseOf: ReadonlyMap<number, number>;
	readonly bracketClauseOf: ReadonlyMap<number, number>;
	readonly forcedUnits: readonly ForcedClosedUnit[];
	readonly forcedLockedPieces: ReadonlySet<number>;
	readonly forbidPairs: ReadonlySet<string>;
	readonly forcedArticles: ReadonlySet<number>;
	readonly candidates: readonly NormalizedCandidate[];
};

export type DuelSpec = {
	readonly id: string;
	readonly host: number;
	readonly prepLemma: string;
	readonly rivals: readonly number[];
};

export type RescueChoiceSpec = {
	readonly id: string;
	readonly kind:
		| "article"
		| "reflexive"
		| "expletive"
		| "particle"
		| "preposition"
		| "auxiliary";
	readonly piece: number;
	readonly floor: number;
};

export type RescuePairSpec = {
	readonly id: string;
	readonly kind:
		| "correlator"
		| "circumposition"
		| "split-adverb"
		| "spelled-apart"
		| "name"
		| "was-fuer"
		| "locution-pair"
		| "prefix-article";
	readonly members: readonly number[];
	readonly name: string;
	readonly floor: number;
};

export type SpeculativeRouteSpec = {
	readonly group: readonly number[];
	readonly family: "Lexeme" | "Locution";
	readonly narrowedKeys?: readonly string[];
};

export type AuditQuestionKind =
	| "state"
	| "lassen"
	| "recipient"
	| "particle-prep"
	| "gov"
	| "refl"
	| "expl"
	| "saying"
	| "noul";

export type Step2bPlan<PlanState = undefined> = {
	readonly state: StateRecord;
	readonly questions: QuestionMap;
	readonly duels: readonly DuelSpec[];
	readonly rescueChoices: readonly RescueChoiceSpec[];
	readonly rescuePairs: readonly RescuePairSpec[];
	readonly locutionLiteralChecks: ReadonlyMap<string, string>;
	readonly locutionMemberChecks: ReadonlyMap<
		string,
		readonly { readonly qid: string; readonly chunk: readonly number[] }[]
	>;
	readonly auditQuestionOf: ReadonlyMap<
		string,
		{
			readonly kind: AuditQuestionKind;
			readonly qid: string;
			readonly auxQid?: string;
		}
	>;
	readonly askedRouteGroups: ReadonlyMap<string, SpeculativeRouteSpec>;
	readonly profilePlanState: PlanState;
};

/** Structural relations audited with a single `noul` question and assembled before open classes. */
export const STRUCTURAL_RELATIONS: ReadonlySet<string> = new Set([
	"correlator",
	"circumposition",
	"split-adverb",
	"spelled-apart",
	"name",
	"construct-compound",
	"possessive-clitic",
]);

/** Connects `members[0]` to every subsequent id in `edges` for Union-Find grouping. */
export function addEdgesFromFirst(
	edges: [number, number][],
	members: readonly number[],
): void {
	const first = members[0];
	if (first === undefined) return;
	for (const id of members.slice(1)) edges.push([first, id]);
}

/** Inserts every id in `members` into `target`. */
export function addAllIds(
	target: Set<number>,
	members: readonly number[],
): void {
	for (const id of members) target.add(id);
}

const CLAUSE_BREAK = /[,;:.!?–—"„“”«»‚‘’()[\]、。！？，；：「」『』（）،؛؟]/u;
const SPAN_BREAK = /[;:.!?。！？；؟]/u;
const BRACKET_BREAK = /[,;:.!?–—、。！？，；،؛؟]/u;
const SPAN_OPEN = new Set(["(", "[", "（", "「", "『"]);
const SPAN_CLOSE = new Set([")", "]", "）", "」", "』"]);

/**
 * Whether two adjacent Segments belong to the same fused word (#1396):
 * - Both must be `ResolvableText`.
 * - If either carries `fusionGroup`, they fuse iff their `fusionGroup` values match.
 * - When neither carries `fusionGroup`, adjacency fuses only in `"whitespace"` scripts.
 */
function sameFusionRun(
	left: Segment | undefined,
	right: Segment | undefined,
	wordSeparation: WordSeparation = "whitespace",
): boolean {
	if (left?.kind !== "ResolvableText" || right?.kind !== "ResolvableText")
		return false;
	if (left.fusionGroup !== undefined || right.fusionGroup !== undefined)
		return (
			left.fusionGroup !== undefined &&
			left.fusionGroup === right.fusionGroup
		);
	return wordSeparation === "whitespace";
}

/** Builds an `EngineSentence` from `segments`, normalizing words via `normalizeWord`. */
export function buildEngineSentence(
	segments: readonly Segment[],
	normalizeWord: (surface: string) => string = (surface) => surface,
	wordSeparation: WordSeparation = "whitespace",
): EngineSentence {
	const pieces: EnginePiece[] = [];
	let clause = 0;
	let spans = 0;
	const open: number[] = [0];
	for (const [index, segment] of segments.entries()) {
		if (segment.kind === "Punctuation") {
			if (CLAUSE_BREAK.test(segment.text)) clause++;
			if (SPAN_OPEN.has(segment.text)) {
				open.push(++spans);
			} else if (SPAN_CLOSE.has(segment.text) && open.length > 1) {
				open.pop();
			} else if (SPAN_BREAK.test(segment.text)) {
				open[open.length - 1] = ++spans;
			}
		}
		if (segment.kind !== "ResolvableText") continue;
		const surface = segment.surface ?? segment.text;
		pieces.push({
			id: pieces.length + 1,
			segment: index,
			text: segment.text,
			surface,
			word: normalizeWord(surface),
			clause,
			span: open[open.length - 1] ?? 0,
		});
	}
	const withFusion = pieces.map((piece) => {
		let start = piece.segment;
		while (
			sameFusionRun(segments[start - 1], segments[start], wordSeparation)
		)
			start--;
		let end = piece.segment;
		while (sameFusionRun(segments[end], segments[end + 1], wordSeparation))
			end++;
		if (start === end) return piece;
		const fusedWord = segments
			.slice(start, end + 1)
			.map(({ text }) => text)
			.join("");
		return { ...piece, fusedWord };
	});
	return {
		text: segments.map(({ text }) => text).join(""),
		pieces: withFusion,
		segments,
		wordSeparation,
	};
}

/** Bracket-clause index per piece ID (breaks on `, ; : . ! ? – —`). */
export function computeBracketClauses(
	sentence: EngineSentence,
): Map<number, number> {
	const clauseAt: number[] = [];
	let clause = 0;
	for (const seg of sentence.segments) {
		if (seg.kind === "Punctuation" && BRACKET_BREAK.test(seg.text)) {
			clause++;
		}
		clauseAt.push(clause);
	}
	return new Map(
		sentence.pieces.map((piece) => [
			piece.id,
			clauseAt[piece.segment] ?? 0,
		]),
	);
}

/** Contiguous fused-word sibling piece IDs keyed by each member piece ID. */
export function fusedSiblingsOf(
	sentence: EngineSentence,
): Map<number, readonly number[]> {
	const siblings = new Map<number, readonly number[]>();
	const { pieces, segments } = sentence;
	const wordSeparation = sentence.wordSeparation ?? "whitespace";
	let i = 0;
	while (i < pieces.length) {
		const startPiece = pieces[i];
		if (!startPiece) break;
		let end = i;
		while (end + 1 < pieces.length) {
			const cur = pieces[end];
			const next = pieces[end + 1];
			if (
				!cur ||
				!next ||
				next.segment !== cur.segment + 1 ||
				!sameFusionRun(
					segments[cur.segment],
					segments[next.segment],
					wordSeparation,
				)
			)
				break;
			end++;
		}
		if (end > i) {
			const run = pieces.slice(i, end + 1).map((p) => p.id);
			for (const id of run) siblings.set(id, run);
		}
		i = end + 1;
	}
	return siblings;
}

export function isPureNumber(text: string): boolean {
	return /^\p{N}+(?:[.,]\p{N}+)*$/u.test(text);
}

export function isPureSymbol(text: string): boolean {
	return !/[\p{L}\p{N}]/u.test(text);
}
