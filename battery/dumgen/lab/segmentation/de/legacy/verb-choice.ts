/**
 * The Verb Choice (#851, D4): one follow-up request, `verb`, for the verb
 * satellites whose grouping a dumcorpus Rule decides from the sense, which
 * the `candidates` request's slot questions don't ask. The auxiliary slot
 * asks for a perfect, future or passive auxiliary, so it misses causative
 * lassen and the recipient passive and has no state reading; the reflexive
 * and expletive slots name no alternation or position test. Code flags each
 * satellite whose slot names a host (`flaggedVerbs`), and the judge answers
 * one Choice per flag, worded from its Rule:
 *
 * - `lassen` (de/causative-lassen, ADR 0026): an AUX lassen form with an
 *   infinitive is causative (joins it), the modal passive sich lassen
 *   (joins its sich), or lassen with a doer named or letting (apart).
 * - `recipient` (de/recipient-passive): an AUX bekommen, kriegen or
 *   erhalten form with a participle is the recipient passive (joins it), or
 *   resultative or lexical (apart).
 * - `state` (de/sein-perfect-or-copula, de/verbal-participle, ADR 0036):
 *   haben or sein with a participle reports the event (joins it) or
 *   describes a state (apart). Haben that the sentence can't settle joins as
 *   the perfect (#725, de/unresolved-over-repair), and so does haben with
 *   a reflexive of its subject in its clause, whatever the answer (#1336). A sein form also asks
 *   which auxiliary the participle's verb takes in its perfect, since sein
 *   is a perfect only when that is sein: a haben answer splits whatever the
 *   event answer says, so Sein bisschen Geld ist schnell ausgegeben gives
 *   [ist] and [ausgegeben] (ausgeben has hat ausgegeben), where the event
 *   question heard a perfect at 0.6.
 * - `expletive` (de/expletive-es-joins-its-verb): es that its verb selects
 *   and that refers to nothing joins the verb, weather and time es with
 *   sein included; positional, anticipatory and referential es stay apart.
 * - `reflexive` (de/verb-owns-its-scattered-members): a reflexive the sense
 *   needs joins its verb; one an ordinary object could replace, a dative
 *   and a reciprocal stay apart.
 *
 * An answer moves membership only past the floor, and `other` never does,
 * so an unclear flag keeps the judge's slot answer. A split drops only the
 * satellite link between the two pieces; a join never reaches a Saying or
 * a piece a code rule decides. The request depends on the nomination and
 * the families asked, so settings that differ only in floor or applied
 * families read the same answers. A Sentence with no flag asks nothing.
 *
 * On dev (#851) the expletive and reflexive families mostly re-asked what
 * their slots ask and lost as many units as they won (wandte sich read
 * lexical at 0.91, es herrschte selected at 0.92); production asks the
 * other three.
 */

import {
	authoredRealizations,
	closedVerbForms,
	closedVerbParticiples,
} from "dumcorpus/inventories";
import type * as Effect from "effect/Effect";
import type { Answers, Ask, AskFailure } from "../../../../src/segment/ask.js";
import {
	expletiveForms,
	foldedText,
	reflexiveForms,
	reflexiveSubject,
} from "../../../../src/segment/de/candidates.js";
import type { Piece } from "../../../../src/segment/de/sentence.js";
import {
	argmaxBesideNone,
	pairKey,
	partitionOf,
} from "../../../../src/segment/partition.js";
import { askPlan, type Plan } from "../../../../src/segment/stage-graph.js";
import {
	type AssembledEdge,
	type Membership,
	openPiecePredicate,
} from "./assembly.js";
import { boundPieces, type CodeRule } from "./code-rules.js";
import { type Nomination, slotId } from "./nomination.js";
import {
	asksPerfectAuxiliary,
	perfectAuxiliaryId,
	verbId,
	verbQuestions,
} from "./verb-questions.js";

export const verbFamilies = [
	"lassen",
	"recipient",
	"state",
	"expletive",
	"reflexive",
] as const;

export type VerbFamily = (typeof verbFamilies)[number];

/** How the Verb Choice's answers move membership. */
export type VerbSettings = {
	/** The share an answer needs before it joins or splits. */
	readonly floor: number;
	/** The families whose answers apply. */
	readonly families: readonly VerbFamily[];
};

/** The setting D4 pre-registered: every family at 0.6. */
export const verbSettings: VerbSettings = {
	floor: 0.6,
	families: verbFamilies,
};

/** One flagged satellite and the host its slot named. */
export type VerbFlag = {
	readonly family: VerbFamily;
	readonly piece: number;
	readonly host: number;
};

const lower = (piece: Piece) => piece.word.toLowerCase();

/** The spellings of one authored AUX Lemma. */
const auxiliaryForms = (lemma: string): ReadonlySet<string> =>
	new Set(
		authoredRealizations
			.filter(
				({ member }) =>
					member.lemma.kind === "AUX" &&
					member.lemma.canonicalForm === lemma,
			)
			.map(({ spelled }) => spelled.toLowerCase()),
	);

let lassenForms: ReadonlySet<string> | undefined;
let bekommenForms: ReadonlySet<string> | undefined;
let closedVerbFormSet: ReadonlySet<string> | undefined;

/** haben and sein forms that can carry a perfect; their participles are hosts' business (`sein-chain`). */
export const perfectAuxiliaries: ReadonlySet<string> = new Set(
	[...(closedVerbForms.haben ?? []), ...(closedVerbForms.sein ?? [])].filter(
		(form) =>
			!closedVerbParticiples.haben.includes(form) &&
			!closedVerbParticiples.sein.includes(form),
	),
);

/** Verb forms that are never the participle a haben or sein serves: modals, auxiliaries, lassen. */
function closedVerbForm(word: string): boolean {
	if (closedVerbFormSet === undefined) {
		lassenForms ??= auxiliaryForms("lassen");
		closedVerbFormSet = new Set([
			...lassenForms,
			...Object.values(closedVerbForms).flat(),
		]);
	}
	return closedVerbFormSet.has(word);
}

/** What the Verb Choice's flags read: `candidates` alone. */
type VerbReads = Pick<Nomination, "sentence" | "ref" | "slots" | "first">;

/** The slot's most probable host other than `none`, at `floor` or above. */
function slotHost(
	nomination: VerbReads,
	kind: "auxiliary" | "reflexive" | "expletive",
	piece: Piece,
	floor: number,
): Piece | undefined {
	const slot = nomination.slots.find(
		(candidate) =>
			candidate.kind === kind && candidate.piece.id === piece.id,
	);
	const answer = slot ? nomination.first[slotId(slot)] : undefined;
	if (answer?.type !== "choice") return undefined;
	const top = argmaxBesideNone(answer.probabilities);
	if (!top || top.share < floor) return undefined;
	return nomination.sentence.pieces[Number(top.key.slice(1)) - 1];
}

/** A host share that flags an auxiliary or reflexive slot. */
const hostFlag = 0.1;
/** Expletive es: any named verb, since weather and time es with sein is heard near zero. */
const expletiveFlag = 0.02;

const lowercase = (piece: Piece) => /^\p{Ll}/u.test(piece.text);

/**
 * A Partizip II's shape: ge- inside the word, an inseparable prefix, or
 * -iert. It only narrows what the `state` family asks: a copula's
 * adjective (krank, tot, fertig) is no participle.
 */
const participleShape =
	/^(\p{Ll}*ge\p{Ll}{2,}(t|en|n)|(be|ver|er|ent|zer|emp|miss|über|unter|hinter|wider|voll|durch)\p{Ll}{2,}(t|en|n)|\p{Ll}+iert)$/u;

/** The satellites whose slot named a host, one flag each, from the nomination alone. */
// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: complexity baseline (#994): decompose to remove
function flaggedVerbs(nomination: VerbReads): VerbFlag[] {
	lassenForms ??= auxiliaryForms("lassen");
	bekommenForms ??= auxiliaryForms("bekommen");
	const { pieces } = nomination.sentence;
	const flags: VerbFlag[] = [];
	const lassenClauses = new Set<number>();
	for (const piece of pieces) {
		const word = lower(piece);
		const auxiliary = (family: VerbFamily) => {
			const host = slotHost(nomination, "auxiliary", piece, hostFlag);
			if (
				host &&
				lowercase(host) &&
				!closedVerbForm(lower(host)) &&
				(family !== "state" || participleShape.test(lower(host)))
			) {
				flags.push({ family, piece: piece.id, host: host.id });
				return true;
			}
			return false;
		};
		if (lassenForms.has(word)) {
			if (auxiliary("lassen")) lassenClauses.add(piece.clause);
		} else if (bekommenForms.has(word)) auxiliary("recipient");
		else if (perfectAuxiliaries.has(word)) auxiliary("state");
	}
	for (const piece of pieces) {
		const word = lower(piece);
		if (
			expletiveForms.has(foldedText(piece)) &&
			piece.surface.toLowerCase() === "es"
		) {
			const host = slotHost(
				nomination,
				"expletive",
				piece,
				expletiveFlag,
			);
			if (host)
				flags.push({
					family: "expletive",
					piece: piece.id,
					host: host.id,
				});
		}
		if (
			!reflexiveForms.has(foldedText(piece)) ||
			lassenClauses.has(piece.clause)
		)
			continue;
		// The subject a non-sich reflexive needs in its clause, as the
		// `pronoun` code rule reads it.
		const subject = reflexiveSubject.get(word);
		if (
			subject &&
			!pieces.some(
				(other) =>
					other.clause === piece.clause && lower(other) === subject,
			)
		)
			continue;
		const host = slotHost(nomination, "reflexive", piece, hostFlag);
		if (host && !lassenForms.has(lower(host)))
			flags.push({ family: "reflexive", piece: piece.id, host: host.id });
	}
	return flags;
}

/** What the `verb` request was asked and answered. */
export type VerbAnswers = {
	readonly flags: readonly VerbFlag[];
	readonly answers: Answers;
};

/** The `verb` request over the verb satellites of `families`, which reads only `candidates`. */
export function verbPlan(
	nomination: VerbReads,
	families: readonly VerbFamily[] = verbFamilies,
): Plan<VerbAnswers> {
	const flags = flaggedVerbs(nomination).filter((flag) =>
		families.includes(flag.family),
	);
	return {
		questions: verbQuestions(nomination, flags),
		read: (answers) => ({ flags, answers }),
	};
}

/** Asks the `verb` request on its own. */
export const askVerbChoice = (
	nomination: Nomination,
	ask: Ask,
	families: readonly VerbFamily[] = verbFamilies,
): Effect.Effect<VerbAnswers, AskFailure> =>
	askPlan(
		ask,
		{ stage: "verb", state: nomination.state },
		verbPlan(nomination, families),
	);

type Action =
	| { readonly join: readonly [number, number] }
	| { readonly split: readonly [number, number] }
	| undefined;

/** The nearest sich in the piece's clause: the modal passive's reflexive. */
function clauseSich(nomination: Nomination, id: number): number | undefined {
	const piece = nomination.sentence.pieces[id - 1];
	return nomination.sentence.pieces
		.filter(
			(other) =>
				other.clause === piece?.clause && lower(other) === "sich",
		)
		.sort((a, b) => Math.abs(a.id - id) - Math.abs(b.id - id))[0]?.id;
}

/**
 * Whether the piece's clause holds a reflexive of its subject: sich, or
 * mich, dich, uns or euch with the subject they need (`reflexiveSubject`).
 */
function reflexiveInClause(nomination: Nomination, id: number): boolean {
	const { pieces } = nomination.sentence;
	const clause = pieces[id - 1]?.clause;
	const inClause = pieces.filter((other) => other.clause === clause);
	return inClause.some((piece) => {
		if (!reflexiveForms.has(foldedText(piece))) return false;
		const subject = reflexiveSubject.get(lower(piece));
		return (
			subject === undefined ||
			inClause.some((other) => lower(other) === subject)
		);
	});
}

/** What one answered flag does under the floor. */
// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: complexity baseline (#994): decompose to remove
function actionOf(
	nomination: Nomination,
	flag: VerbFlag,
	answers: Answers,
	floor: number,
): Action[] {
	const answer = answers[verbId(flag)];
	if (answer?.type !== "choice") return [];
	const shares = answer.probabilities;
	const share = (...keys: string[]) =>
		keys.reduce((total, key) => total + (shares[key] ?? 0), 0);
	const pair = [flag.piece, flag.host] as const;
	switch (flag.family) {
		case "lassen": {
			if (share("causative") >= floor) return [{ join: pair }];
			if (share("modal") >= floor) {
				const sich = clauseSich(nomination, flag.piece);
				return sich === undefined
					? []
					: [{ join: [flag.piece, sich] }, { split: pair }];
			}
			return share("doer") >= floor ? [{ split: pair }] : [];
		}
		case "recipient":
			if (share("recipient") >= floor) return [{ join: pair }];
			return share("resultative", "lexical") >= floor
				? [{ split: pair }]
				: [];
		case "state": {
			const haben = (closedVerbForms.haben ?? []).includes(
				nomination.sentence.pieces[
					flag.piece - 1
				]?.word.toLowerCase() ?? "",
			);
			// haben with a reflexive of its subject in its clause reports
			// the event: the participle can't describe a state the subject
			// is in with itself as haben's object (sich … abgefunden hat).
			if (haben && reflexiveInClause(nomination, flag.piece))
				return [{ join: pair }];
			if (share("state") >= floor) return [{ split: pair }];
			// de/sein-perfect-or-copula: sein is no perfect of a verb whose perfect takes haben.
			const auxiliary = answers[perfectAuxiliaryId(flag)];
			if (
				asksPerfectAuxiliary(nomination, flag) &&
				auxiliary?.type === "choice" &&
				(auxiliary.probabilities.haben ?? 0) >= floor
			)
				return [{ split: pair }];
			// #725: haben with a participle the sentence can't settle is the perfect.
			return share("perfect", ...(haben ? ["open"] : [])) >= floor
				? [{ join: pair }]
				: [];
		}
		case "expletive":
			if (share("selected") >= floor) return [{ join: pair }];
			return share("positional", "anticipatory", "referential") >= floor
				? [{ split: pair }]
				: [];
		case "reflexive":
			if (share("lexical") >= floor) return [{ join: pair }];
			return share("free", "dative", "reciprocal") >= floor
				? [{ split: pair }]
				: [];
	}
}

/**
 * The membership with the answers past the floor applied: each split drops
 * the satellite link between its two pieces, each join links them, unless
 * a piece is in a Saying or decided by a code rule.
 */
export function withVerbChoice(
	nomination: Nomination,
	membership: Membership,
	asked: VerbAnswers,
	rules: readonly CodeRule[],
	settings: VerbSettings,
): Membership {
	const actions = asked.flags
		.filter((flag) => settings.families.includes(flag.family))
		.flatMap((flag) =>
			actionOf(nomination, flag, asked.answers, settings.floor),
		);
	if (actions.length === 0) return membership;
	const bound = boundPieces(nomination, membership, rules);
	const open = openPiecePredicate(membership.edges, bound);
	const splits = new Set<string>();
	const joins: AssembledEdge[] = [];
	for (const action of actions) {
		if (!action) continue;
		if ("split" in action) splits.add(pairKey(...action.split));
		else if (action.join.every(open))
			joins.push({ pieces: action.join, source: "verb" });
	}
	const edges = [
		...membership.edges.filter(
			(edge) =>
				edge.source !== "satellite" ||
				!splits.has(pairKey(...edge.pieces)),
		),
		...joins,
	];
	return {
		...membership,
		edges,
		partition: partitionOf(
			nomination.sentence.pieces.map((piece) => piece.id),
			edges.map(({ pieces }) => pieces),
		),
	};
}
