/**
 * The code rules (`code-rules.ts`) the words decide: `split-adverb`,
 * `stranded-adverb`, `anchors`, `quantifier` and its routes, `pronoun`,
 * `article-head`, `was-fuer`, `binomial`, `saying-closed` and
 * `answer-apart`.
 */
import {
	authoredRealizations,
	germanConjunctionLocutions,
} from "dumcorpus/inventories";
import {
	foldedText,
	fusedSiblings,
	isArticle,
	nounLike,
	particleForms,
	reflexiveSubject,
	splitAdverbForm,
	splitTails,
	wasFuerId,
	wasFuerPairs,
} from "../../../../src/segment/de/candidates.js";
import { oldSpellingCorrelators } from "../../../../src/segment/de/pair-candidates.js";
import {
	adjectiveEnding,
	fusedPrepositions,
	phraseWindow,
} from "../../../../src/segment/de/phrase.js";
import type { RouteKey } from "../../../../src/segment/de/routes.js";
import type { Piece } from "../../../../src/segment/de/sentence.js";
import { groupKey } from "../../../../src/segment/partition.js";
import {
	type AssembledEdge,
	fusedArticle,
	type Membership,
} from "./assembly.js";
import type { ClosedUnit, Decision } from "./code-rules.js";
import { bracketClauses } from "./code-rules-verbs.js";
import { displacedArticles, type Nomination } from "./nomination.js";
import type { FixedRoute } from "./routing.js";

const lower = (piece: Piece) => piece.word.toLowerCase();

const accepted = (nomination: Nomination) => {
	const pairs: [number, number, string][] = nomination.accepted.map(
		([left, right, kind]) => [left, right, kind],
	);
	// Step 0's old-spelling so … daß joins as a correlator (`c4_` ids).
	for (const [id, answer] of Object.entries(nomination.final))
		if (
			id.startsWith("c4_") &&
			answer.type === "noul" &&
			answer.noul >= 0.5
		) {
			const [, left, right] = id.split("_").map(Number);
			if (left && right) pairs.push([left, right, "correlator"]);
		}
	return pairs;
};

export function splitAdverbs(nomination: Nomination): Decision {
	return {
		closed: accepted(nomination)
			.filter(([, , kind]) => kind === "split-adverb")
			.map(([left, right]) => ({
				pieces: [left, right],
				family: "Lexeme",
			})),
	};
}

/**
 * The split-adverb tails that open no particle slot (für, von, gegen, in,
 * neben, hinter, zwischen), so one left at its clause's end is stranded.
 */
export const strandedTails: ReadonlySet<string> = new Set(
	[...splitTails].filter((tail) => !particleForms.has(tail)),
);

export function strandedAdverbs(nomination: Nomination): Decision {
	const { pieces } = nomination.sentence;
	const clauseOf = bracketClauses(nomination);
	const paired = new Set(
		// biome-ignore lint/complexity/noFlatMapIdentity: the flatMap drops each pair's kind; .flat() would keep it
		accepted(nomination)
			.filter(([, , kind]) => kind === "split-adverb")
			.flatMap(([left, right]) => [left, right]),
	);
	const closed: ClosedUnit[] = [];
	for (const tail of pieces) {
		const clause = clauseOf.get(tail.id);
		if (
			!strandedTails.has(lower(tail)) ||
			tail.fusedWord ||
			paired.has(tail.id) ||
			pieces.some(
				(other) =>
					other.id > tail.id && clauseOf.get(other.id) === clause,
			)
		)
			continue;
		const head = pieces
			.filter(
				(other) =>
					other.id < tail.id &&
					clauseOf.get(other.id) === clause &&
					!other.fusedWord &&
					splitAdverbForm(lower(other), lower(tail)) !== undefined,
			)
			.at(-1);
		if (head && !paired.has(head.id))
			closed.push({ pieces: [head.id, tail.id], family: "Lexeme" });
	}
	return { closed };
}

/** The anchors right after a correlator's own two: nicht nur … sondern auch, sowohl … als auch. */
const extraAnchors: Readonly<
	Record<string, readonly (readonly [string, string])[]>
> = {
	"nicht nur … sondern auch": [
		["nicht", "nur"],
		["sondern", "auch"],
	],
	"sowohl … als auch": [["als", "auch"]],
	"sowohl … wie auch": [["wie", "auch"]],
};

/**
 * The zu-infinitive conjunctions dumcorpus lists (um … zu): a circumposition
 * candidate so named is one. Other circumpositions are left to the judge,
 * since a bracket particle verb (führt an … vorbei) or an idiom (Um Himmels
 * willen) can hold their pieces (de/bracket-particle-or-circumposition).
 */
const zuInfinitive: ReadonlySet<string> = new Set(
	germanConjunctionLocutions.zuInfinitive,
);

/** The name of each proposed pair, old-spelling so … daß included, by its two piece ids. */
function pairNames(nomination: Nomination): ReadonlyMap<string, string> {
	return new Map(
		[
			...nomination.pairs,
			...oldSpellingCorrelators(nomination.sentence),
		].map((pair) => [`${pair.left.id},${pair.right.id}`, pair.name]),
	);
}

/** A unit the `anchors` rule closes: its anchors and the correlator or conjunction they form. */
export type AnchoredUnit = {
	readonly pieces: readonly number[];
	readonly name: string;
};

/**
 * The units the `anchors` rule closes: each accepted correlator, X-dass
 * subordinator and zu-infinitive circumposition, its anchors only.
 */
export function anchoredUnits(nomination: Nomination): AnchoredUnit[] {
	const { pieces } = nomination.sentence;
	const named = pairNames(nomination);
	return accepted(nomination)
		.filter(
			([left, right, kind]) =>
				kind === "correlator" ||
				(kind === "circumposition" &&
					zuInfinitive.has(named.get(`${left},${right}`) ?? "")),
		)
		.map(([left, right]) => {
			const name = named.get(`${left},${right}`) ?? "";
			const ids = [left, right];
			for (const [anchor, next] of extraAnchors[name] ?? []) {
				const at = ids.find(
					(id) => pieces[id - 1]?.word.toLowerCase() === anchor,
				);
				const following = at === undefined ? undefined : pieces[at];
				if (following && lower(following) === next)
					ids.push(following.id);
			}
			return { pieces: ids, name };
		});
}

/**
 * The accepted one-word prepositions written as two words, each its two
 * piece ids: [auf, Grund] is aufgrund (de/preposition-spelled-apart).
 */
export function spelledApartPrepositions(
	nomination: Nomination,
): (readonly [number, number])[] {
	return accepted(nomination)
		.filter(([, , kind]) => kind === "spelled-apart")
		.map(([left, right]) => [left, right] as const);
}

export function anchors(nomination: Nomination): Decision {
	return {
		closed: [
			...anchoredUnits(nomination).map(
				({ pieces }): ClosedUnit => ({ pieces, family: "Locution" }),
			),
			...spelledApartPrepositions(nomination).map(
				(pieces): ClosedUnit => ({ pieces, family: "Lexeme" }),
			),
		],
	};
}

/**
 * The accepted circumpositions no zu-infinitive conjunction names, each its
 * two piece ids, which `anchorRoutes` routes Locution ADP.
 */
export function plainCircumpositions(
	nomination: Nomination,
): (readonly [number, number])[] {
	const named = pairNames(nomination);
	return accepted(nomination)
		.filter(
			([left, right, kind]) =>
				kind === "circumposition" &&
				!zuInfinitive.has(named.get(`${left},${right}`) ?? ""),
		)
		.map(([left, right]) => [left, right] as const);
}

/** Quantity bisschen, in its spelling and its Historical spelling: the realizations of PRON bisschen. */
export const quantityBisschen: ReadonlySet<string> = new Set(
	authoredRealizations
		.filter(
			({ member }) =>
				member.lemma.kind === "PRON" &&
				member.lemma.canonicalForm === "bisschen",
		)
		.map(({ spelled }) => spelled),
);

/** The two pieces of each unit the `quantifier` rule closes. */
function quantifierPairs(
	nomination: Nomination,
): (readonly [number, number])[] {
	const { pieces } = nomination.sentence;
	const pairs: (readonly [number, number])[] = [];
	for (const piece of pieces) {
		const before = pieces[piece.id - 2];
		if (!before || before.clause !== piece.clause) continue;
		const word = lower(piece);
		if (
			(quantityBisschen.has(word) && isArticle(before)) ||
			(word === "wenig" && lower(before) === "ein") ||
			// Capitalized Paar is the noun 'pair' (ein Paar Schuhe).
			(piece.word === "paar" && lower(before) === "ein")
		)
			pairs.push([before.id, piece.id]);
	}
	return pairs;
}

export function quantifiers(nomination: Nomination): Decision {
	return {
		closed: quantifierPairs(nomination).map((pieces) => ({
			pieces,
			family: "Lexeme",
		})),
	};
}

/**
 * The route of a unit the `quantifier` rule closes, and of a one-piece
 * lowercase bisschen or bißchen, and undefined for any other group: Lexeme
 * PRON in every use (de/quantifier-by-use). Capitalized Bisschen may be the
 * noun 'small bite', so the judge keeps it.
 */
export function quantifierRoutes(nomination: Nomination): FixedRoute {
	const { pieces } = nomination.sentence;
	const fixed = new Set([
		...quantifierPairs(nomination).map((pair) => groupKey(pair)),
		...pieces
			.filter((piece) => quantityBisschen.has(piece.word))
			.map((piece) => groupKey([piece.id])),
	]);
	return (group) => (fixed.has(groupKey(group)) ? "Lexeme/PRON" : undefined);
}

/**
 * Each personal object pronoun and the subject its reflexive use needs, if
 * any: the reflexive ones' subjects, and the 3rd person object pronouns this
 * rule also frees, which are never reflexive (sich is).
 */
export const objectPronounSubject: ReadonlyMap<string, string | null> = new Map<
	string,
	string | null
>([...reflexiveSubject, ["ihm", null], ["ihn", null], ["ihnen", null]]);

export function pronouns(nomination: Nomination): Decision {
	const { pieces } = nomination.sentence;
	const free = new Set<number>();
	for (const piece of pieces) {
		const subject = objectPronounSubject.get(foldedText(piece));
		if (subject === undefined) continue;
		const coreferent =
			subject !== null &&
			pieces.some(
				(other) =>
					other.clause === piece.clause && lower(other) === subject,
			);
		if (!coreferent) free.add(piece.id);
	}
	return {
		drop: (edge) =>
			edge.source === "expression" &&
			edge.pieces.some((id) => free.has(id)),
		bound: [...free],
	};
}

/** Only whitespace or quote marks between two Segments. */
const quoteMark = /^[„“”"»«‚‘’›‹]$/u;

/**
 * The noun a fused article opens, by the words alone: the first noun-like
 * piece after it that its phrase reaches within the article slot's window,
 * past the commas of coordinated adjectives and an ordinal's full stop (im
 * rohen, geschälten und kalten Zustand; am 1. Mai), or the noun after it
 * when that one has an adjective's ending (im Deutschen Museum).
 */
function headAfter(sentence: Nomination["sentence"], article: Piece) {
	const window = phraseWindow(sentence, article, 6);
	const position = window.findIndex(nounLike);
	const head = window[position];
	const after = window[position + 1];
	return head && adjectiveEnding.test(head.text) && after && nounLike(after)
		? after
		: head;
}

export function articleHeads(
	nomination: Nomination,
	edges: readonly AssembledEdge[],
): Decision {
	const { pieces, segments } = nomination.sentence;
	const moved = new Map<number, number>();
	for (const piece of pieces) {
		if (!isArticle(piece)) continue;
		const slot = nomination.slots.find(
			(candidate) =>
				candidate.kind === "article" && candidate.piece.id === piece.id,
		);
		const answer = nomination.first[`s_article_${piece.id}`];
		if (slot && answer?.type !== "choice") continue;
		const next = pieces[piece.id];
		if (
			!next ||
			!nounLike(next) ||
			!segments
				.slice(piece.segment + 1, next.segment)
				.every(
					(segment) =>
						segment.kind === "Whitespace" ||
						quoteMark.test(segment.text),
				)
		)
			continue;
		// The judge reads it as an article when its hosts outweigh none, and
		// its none counts only against a noun it was offered: a quote mark
		// ends the slot's clause, so die »Vorderreihe« offers none.
		const offered = slot?.hosts.some((host) => host.id === next.id);
		if (
			offered &&
			answer?.type === "choice" &&
			(answer.probabilities.none ?? 0) >= 0.5
		)
			continue;
		const after = pieces[next.id];
		if (
			adjectiveEnding.test(next.text) &&
			after &&
			after.clause === next.clause &&
			nounLike(after)
		)
			continue;
		moved.set(piece.id, next.id);
	}
	// A fused article piece is always an article (de/fused-word-pieces):
	// one no link reaches from outside its written word belongs to the noun
	// its phrase opens, whatever the judge's slot said. With no noun after
	// it, its written word stays whole, and a fused word whose pieces are
	// one unit is a fixed expression: Was zum …? gives [zu, m] Locution.
	const siblings = fusedSiblings(nomination.sentence);
	const claimed = (id: number) =>
		moved.has(id) ||
		edges.some(
			({ pieces: [left, right] }) =>
				(left === id || right === id) &&
				!siblings.get(id)?.includes(left === id ? right : left),
		);
	const closed: ClosedUnit[] = [];
	for (const piece of pieces) {
		if (!fusedArticle(piece) || claimed(piece.id)) continue;
		const head = headAfter(nomination.sentence, piece);
		const word = siblings.get(piece.id);
		if (head) moved.set(piece.id, head.id);
		else if (word) closed.push({ pieces: word, family: "Locution" });
	}
	return {
		closed,
		drop: (edge) =>
			edge.source === "satellite" && moved.has(edge.pieces[0]),
		add: [...moved],
	};
}

/**
 * The routes the `article-head` rule fixes for one-piece units:
 * - A fused word's preposition piece, the zu of zum or the i of im, is
 *   Lexeme ADP, whatever the route Choice hears (de/fused-word-pieces:
 *   outside a fixed expression a preposition piece is a single-member ADP
 *   unless a word governs it, and then it joins that word). Its spelling's
 *   closed-class use is never asked (`closedPlan`): the judge heard the zu
 *   of zum Kochen as the infinitive's PART.
 * - An article spelling a nearer article displaced from its noun
 *   (`displacedArticles`) is Lexeme PRON when it spells an authored PRON:
 *   the judge reads einem in einem der Ausläufer as an article (#1340).
 */
export function articleHeadRoutes(nomination: Nomination): FixedRoute {
	const prepositions = fusedPrepositions(nomination.sentence);
	const displaced = displacedArticles(nomination);
	const { pieces } = nomination.sentence;
	const pronoun = (id: number) =>
		displaced.has(id) &&
		nomination.inventory
			.identityCandidates(pieces[id - 1]?.word ?? "")
			.some((candidate) => candidate.kind === "PRON");
	return (group) => {
		const [only] = group;
		if (group.length !== 1 || only === undefined) return undefined;
		if (prepositions.has(only)) return "Lexeme/ADP";
		// An article whose noun a nearer article took stands for a noun
		// phrase itself (de/pron-or-det-by-use): einem der Ausläufer (#1340).
		return pronoun(only) ? "Lexeme/PRON" : undefined;
	};
}

/** The was … für pairs the judge, asked in `final`, reads as was für. */
function wasFuerUnits(nomination: Nomination): (readonly [Piece, Piece])[] {
	const units: (readonly [Piece, Piece])[] = [];
	const used = new Set<number>();
	for (const [was, fuer] of wasFuerPairs(nomination.sentence)) {
		const answer = nomination.final[wasFuerId(was.id, fuer.id)];
		if (answer?.type !== "noul" || answer.noul < 0.5) continue;
		if (used.has(was.id) || used.has(fuer.id)) continue;
		used.add(was.id).add(fuer.id);
		units.push([was, fuer]);
	}
	return units;
}

export function wasFuer(nomination: Nomination): Decision {
	return {
		closed: wasFuerUnits(nomination).map(([was, fuer]) => ({
			pieces: [was.id, fuer.id],
			family: "Locution",
		})),
	};
}

/** The forms of the indefinite PRONs einer and welcher, standalone after was für. */
export const standaloneAfterWasFuer: ReadonlySet<string> = new Set(
	authoredRealizations
		.filter(({ member: { lemma } }) => {
			const core: Readonly<Record<string, unknown>> = lemma.coreFeatures;
			return (
				lemma.kind === "PRON" &&
				lemma.family === "Lexeme" &&
				core.pronType === "Ind" &&
				/^(eine[mnrs]?|welcher)$/u.test(lemma.canonicalForm)
			);
		})
		.map(({ spelled }) => spelled.toLowerCase()),
);

/**
 * The routes the `was-fuer` rule fixes (de/was-fuer): Locution DET for a
 * unit it closes, and Lexeme PRON for a form of einer or welcher left alone
 * right after its für (aber was für einen?, was für welche?). An ein that
 * opens a noun phrase groups with its noun, so it is never alone.
 */
export function wasFuerRoutes(nomination: Nomination): FixedRoute {
	const { pieces } = nomination.sentence;
	const fixed = new Map<string, RouteKey>();
	for (const [was, fuer] of wasFuerUnits(nomination)) {
		fixed.set(groupKey([was.id, fuer.id]), "Locution/DET");
		// Piece ids count from 1, so the piece after für sits at its id.
		const next = pieces[fuer.id];
		if (
			next &&
			next.clause === fuer.clause &&
			standaloneAfterWasFuer.has(lower(next))
		)
			fixed.set(groupKey([next.id]), "Lexeme/PRON");
	}
	return (group) => fixed.get(groupKey(group));
}

const coordinators = new Set(["und", "oder"]);

/** The conjunctions standing right between two members of one Locution. */
export function binomialLinks(
	nomination: Nomination,
	partition: readonly (readonly number[])[],
	familyOf: Membership["familyOf"],
): (readonly [number, number])[] {
	const { pieces, segments } = nomination.sentence;
	const groupOf = new Map(
		partition.flatMap((group) => group.map((id) => [id, group] as const)),
	);
	const beside = (left: Piece, right: Piece) =>
		segments
			.slice(left.segment + 1, right.segment)
			.every((segment) => segment.kind === "Whitespace");
	const links: [number, number][] = [];
	for (const piece of pieces) {
		const left = pieces[piece.id - 2];
		const right = pieces[piece.id];
		if (!coordinators.has(lower(piece)) || !left || !right) continue;
		const group = groupOf.get(left.id);
		if (
			group &&
			group === groupOf.get(right.id) &&
			group !== groupOf.get(piece.id) &&
			familyOf(group) === "Locution" &&
			beside(left, piece) &&
			beside(piece, right)
		)
			links.push([left.id, piece.id]);
	}
	return links;
}

/** Each Saying span's pieces, keyed to its first piece, from the `saying` edges. */
function sayingSpanOf(edges: readonly AssembledEdge[]): Map<number, number> {
	const spanOf = new Map<number, number>();
	for (const { pieces, source } of edges)
		if (source === "saying") {
			spanOf.set(pieces[0], pieces[0]);
			spanOf.set(pieces[1], pieces[0]);
		}
	return spanOf;
}

export function sayingsClosed(edges: readonly AssembledEdge[]): Decision {
	const spanOf = sayingSpanOf(edges);
	return {
		drop: (edge) => {
			if (edge.source === "saying") return false;
			const [left, right] = edge.pieces.map((id) => spanOf.get(id));
			return (
				(left !== undefined || right !== undefined) && left !== right
			);
		},
	};
}

/**
 * Whether two adjacent interjection pieces stay apart: an answer word
 * before a formula (de/interjection-counts-its-words).
 */
export function answerBeforeFormula(left: Piece, right: Piece): boolean {
	return (
		["ja", "nein", "doch", "jawohl", "jein"].includes(lower(left)) &&
		["danke", "bitte", "gern", "gerne"].includes(lower(right))
	);
}
