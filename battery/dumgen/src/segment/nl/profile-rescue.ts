/**
 * Clause-scoped symmetric recall-rescue questions for the Dutch
 * `LanguageSegmentationProfile<"nl">` (Dumgen ADR 0010).
 */
import {
	dutchCorePrepositions,
	dutchFiniteAuxiliaries,
	dutchReflexiveForms,
	dutchSeparableParticles,
	dutchSplitAdverbParts,
} from "dumcorpus/inventories";
import { choice, noul } from "../ask.js";
import {
	NL_PERFECT_AUX_CRITERIA,
	pieceRef,
	VERB_STATE_CRITERIA,
} from "../engine/criteria.js";
import type { PrePassRoleSets } from "../engine/profile.js";
import {
	type EnginePiece,
	type EngineSentence,
	isPureNumber,
	isPureSymbol,
	type PrePassResult,
	type QuestionMap,
	type RescueChoiceSpec,
	type RescuePairSpec,
} from "../engine/types.js";
import { pairKey } from "../partition.js";
import {
	isClauseCoreferentNl,
	NL_ARTICLES,
	NL_CORRELATOR_PAIRS,
	NL_GOV_PREPS,
	NL_HEBBEN_FORMS,
	NL_MODAL_FORMS,
	NL_MODAL_INFINITIVES,
	NL_NON_VERB_CLOSED,
	NL_PARTICIPLE_SHAPE,
	NL_WORDEN_RESCUE_FORMS,
	NL_ZIJN_FORMS,
	NL_ZULLEN_FORMS,
	nlWord,
} from "./profile-lexicon.js";

export type NlRescueContext = {
	readonly sentence: EngineSentence;
	readonly prePass: PrePassResult;
	readonly primaryByRole: PrePassRoleSets;
	readonly questions: QuestionMap;
	readonly rescueChoices: RescueChoiceSpec[];
	readonly rescuePairs: RescuePairSpec[];
	readonly skipGovPrepRescue?: boolean;
};

const sameProposerClause = (
	clauseOf: ReadonlyMap<number, number>,
	a: EnginePiece,
	b: EnginePiece,
): boolean =>
	(clauseOf.get(a.id) ?? a.clause) === (clauseOf.get(b.id) ?? b.clause);

const isClauseFinal = (
	sentence: EngineSentence,
	piece: EnginePiece,
): boolean => {
	const next = sentence.segments
		.slice(piece.segment + 1)
		.find((seg) => seg.kind !== "Whitespace");
	return !next || next.kind === "Punctuation";
};

function isPlausibleNlVerbHost(
	ctx: NlRescueContext,
	other: EnginePiece,
	allowModal: boolean,
): boolean {
	if (ctx.prePass.forcedLockedPieces.has(other.id)) return false;
	if (isPureNumber(other.text) || isPureSymbol(other.text)) return false;
	const ow = nlWord(other);
	if (
		NL_ARTICLES.has(ow) ||
		dutchCorePrepositions.has(ow) ||
		NL_GOV_PREPS.has(ow) ||
		NL_NON_VERB_CLOSED.has(ow)
	) {
		return false;
	}
	return allowModal || !NL_MODAL_FORMS.has(ow);
}

function rescueNlArticle(ctx: NlRescueContext, piece: EnginePiece): void {
	const w = nlWord(piece);
	if (
		!NL_ARTICLES.has(w) ||
		ctx.primaryByRole.article.has(piece.id) ||
		ctx.primaryByRole.expletive.has(piece.id)
	) {
		return;
	}
	const hosts = ctx.sentence.pieces
		.filter(
			(other) =>
				other.id > piece.id &&
				other.id <= piece.id + 6 &&
				sameProposerClause(ctx.prePass.clauseOf, piece, other) &&
				!ctx.prePass.forcedLockedPieces.has(other.id) &&
				!NL_ARTICLES.has(nlWord(other)) &&
				nlWord(other) !== "te" &&
				nlWord(other) !== "niet",
		)
		.slice(0, 6);
	if (hosts.length === 0) return;
	const qid = `rs_art_${piece.id}`;
	ctx.questions[qid] = choice(
		`In \`sentence\`, which head noun does the Dutch article ${pieceRef(piece)} belong to (NEVER an intervening adjective)? Choose none if standalone or a pronoun.`,
		{
			...Object.fromEntries(hosts.map((h) => [`p${h.id}`, h.text])),
			none: "None of these",
		},
	);
	ctx.rescueChoices.push({
		id: qid,
		kind: "article",
		piece: piece.id,
		floor: 0.55,
	});
}

function rescueNlExpletive(ctx: NlRescueContext, piece: EnginePiece): void {
	const w = nlWord(piece);
	if (
		(w !== "het" && w !== "'t") ||
		ctx.primaryByRole.expletive.has(piece.id) ||
		ctx.primaryByRole.article.has(piece.id) ||
		ctx.primaryByRole.inAny.has(piece.id)
	) {
		return;
	}
	const verbHosts = ctx.sentence.pieces
		.filter(
			(other) =>
				other.id !== piece.id &&
				sameProposerClause(ctx.prePass.clauseOf, piece, other) &&
				Math.abs(other.id - piece.id) <= 8 &&
				isPlausibleNlVerbHost(ctx, other, false),
		)
		.slice(0, 6);
	if (verbHosts.length === 0) return;
	const qid = `rs_expl_${piece.id}`;
	ctx.questions[qid] = choice(
		`In \`sentence\`, is ${pieceRef(piece)} a non-referential subject expletive lexically selected by an impersonal/weather verb (het regent, sneeuwde het, het gaat over)? If so, which piece is that verb? Choose none if it is an article, referential pronoun, anticipatory subject, or object.`,
		{
			...Object.fromEntries(verbHosts.map((h) => [`p${h.id}`, h.text])),
			none: "None of these",
		},
	);
	ctx.rescueChoices.push({
		id: qid,
		kind: "expletive",
		piece: piece.id,
		floor: 0.55,
	});
}

function rescueNlReflexive(ctx: NlRescueContext, piece: EnginePiece): void {
	const w = nlWord(piece);
	if (
		!dutchReflexiveForms.forms.has(w) ||
		!isClauseCoreferentNl(ctx.sentence, ctx.prePass.clauseOf, piece) ||
		ctx.primaryByRole.reflexive.has(piece.id) ||
		ctx.primaryByRole.inAny.has(piece.id)
	) {
		return;
	}
	const verbHosts = ctx.sentence.pieces
		.filter(
			(other) =>
				other.id !== piece.id &&
				sameProposerClause(ctx.prePass.clauseOf, piece, other) &&
				Math.abs(other.id - piece.id) <= 25 &&
				isPlausibleNlVerbHost(ctx, other, false),
		)
		.slice(0, 8);
	if (verbHosts.length === 0) return;
	const qid = `rs_refl_${piece.id}`;
	ctx.questions[qid] = choice(
		`In \`sentence\`, is ${pieceRef(piece)} the lexical reflexive of a verb? Test it: put an ordinary object (ihn/hem/den Kunden) in its place. If the verb keeps the same meaning, choose none. If the verb keeps this meaning ONLY with the reflexive (sich beeilen, sich schämen, sich erinnern, zich herinneren), which piece is that verb? Choose none also for a dative or reciprocal ('each other').`,
		{
			...Object.fromEntries(verbHosts.map((h) => [`p${h.id}`, h.text])),
			none: "None of these",
		},
	);
	ctx.rescueChoices.push({
		id: qid,
		kind: "reflexive",
		piece: piece.id,
		floor: 0.55,
	});
}

function rescueNlParticle(ctx: NlRescueContext, piece: EnginePiece): void {
	const w = nlWord(piece);
	const nextPiece = ctx.sentence.pieces[piece.id];
	const beforeTe = nextPiece !== undefined && nlWord(nextPiece) === "te";
	if (
		!dutchSeparableParticles.has(w) ||
		(!isClauseFinal(ctx.sentence, piece) && !beforeTe) ||
		ctx.primaryByRole.particle.has(piece.id) ||
		ctx.primaryByRole.inAny.has(piece.id)
	) {
		return;
	}
	const verbHosts = ctx.sentence.pieces
		.filter(
			(other) =>
				other.id !== piece.id &&
				sameProposerClause(ctx.prePass.clauseOf, piece, other) &&
				isPlausibleNlVerbHost(ctx, other, false),
		)
		.slice(0, 8);
	if (verbHosts.length === 0) return;
	const qid = `rs_part_${piece.id}`;
	ctx.questions[qid] = choice(
		`In \`sentence\`, is ${pieceRef(piece)} the separable particle of a verb standing apart from it (bel … op, uit … leggen)? If so, which piece is that verb? Choose none if it is a preposition, an adverb or anything else.`,
		{
			...Object.fromEntries(verbHosts.map((h) => [`p${h.id}`, h.text])),
			none: "None of these",
		},
	);
	ctx.rescueChoices.push({
		id: qid,
		kind: "particle",
		piece: piece.id,
		floor: 0.55,
	});
}

function rescueNlPrep(ctx: NlRescueContext, piece: EnginePiece): void {
	if (ctx.skipGovPrepRescue) return;
	const w = nlWord(piece);
	if (
		!NL_GOV_PREPS.has(w) ||
		isClauseFinal(ctx.sentence, piece) ||
		ctx.primaryByRole.prep.has(piece.id) ||
		ctx.primaryByRole.inAny.has(piece.id)
	) {
		return;
	}
	const surface = piece.surface.toLowerCase();
	const sameLemmaInClause = ctx.prePass.candidates.some((cand) => {
		if (cand.relation !== "governed-prep" || cand.dependent === null) {
			return false;
		}
		const depPiece = ctx.sentence.pieces[cand.dependent - 1];
		return (
			depPiece !== undefined &&
			depPiece.surface.toLowerCase() === surface &&
			sameProposerClause(ctx.prePass.clauseOf, piece, depPiece)
		);
	});
	if (sameLemmaInClause) return;
	const govHosts = ctx.sentence.pieces
		.filter((other) => {
			if (
				other.id === piece.id ||
				!sameProposerClause(ctx.prePass.clauseOf, piece, other) ||
				Math.abs(other.id - piece.id) > 10 ||
				ctx.prePass.forcedLockedPieces.has(other.id)
			) {
				return false;
			}
			const ow = nlWord(other);
			return (
				!NL_ARTICLES.has(ow) &&
				!NL_GOV_PREPS.has(ow) &&
				!NL_MODAL_FORMS.has(ow) &&
				!dutchFiniteAuxiliaries.has(ow) &&
				ow !== "niet" &&
				ow !== "te"
			);
		})
		.sort((a, b) => Math.abs(a.id - piece.id) - Math.abs(b.id - piece.id))
		.slice(0, 4);
	if (govHosts.length === 0) return;
	const qid = `rs_prep_${piece.id}`;
	ctx.questions[qid] = choice(
		`In \`sentence\`, does a verb, adjective or noun lexically govern ${pieceRef(piece)} as its required prepositional complement (E-VALBU valency: replaceable by da(r)-/er-+prep, NOT dort/dorthin, e.g. warten auf, denken an, abhängig von, Angst vor, wachten op, trots op)? Choose none for free prepositions of place, direction, time, cause, manner, instrument, or passive agent.`,
		{
			...Object.fromEntries(govHosts.map((h) => [`p${h.id}`, h.text])),
			none: "None of these",
		},
	);
	ctx.rescueChoices.push({
		id: qid,
		kind: "preposition",
		piece: piece.id,
		floor: 0.6,
	});
}

function rescueNlAuxiliary(ctx: NlRescueContext, piece: EnginePiece): void {
	const w = nlWord(piece);
	const isAux =
		NL_HEBBEN_FORMS.has(w) ||
		NL_ZIJN_FORMS.has(w) ||
		NL_ZULLEN_FORMS.has(w) ||
		NL_WORDEN_RESCUE_FORMS.has(w);
	if (
		!isAux ||
		ctx.primaryByRole.aux.has(piece.id) ||
		ctx.primaryByRole.inAny.has(piece.id)
	) {
		return;
	}
	const verbTargets = ctx.sentence.pieces
		.filter((other) => {
			if (
				other.id === piece.id ||
				!sameProposerClause(ctx.prePass.clauseOf, piece, other) ||
				!isPlausibleNlVerbHost(ctx, other, true)
			) {
				return false;
			}
			const ow = nlWord(other);
			if (NL_ZIJN_FORMS.has(w)) return NL_PARTICIPLE_SHAPE.test(ow);
			if (NL_HEBBEN_FORMS.has(w)) {
				return (
					NL_PARTICIPLE_SHAPE.test(ow) || NL_MODAL_INFINITIVES.has(ow)
				);
			}
			return NL_PARTICIPLE_SHAPE.test(ow) || /en$/u.test(ow);
		})
		.slice(0, 4);
	if (verbTargets.length === 0) return;
	const qid = `rs_aux_${piece.id}`;
	ctx.questions[qid] = choice(
		`In \`sentence\`, is ${pieceRef(piece)} an auxiliary forming the perfect, future, conditional, or passive of another verb? If so, which piece is that participle or infinitive? Choose none if ${pieceRef(piece)} is a standalone main verb or copula before a predicative adjective/state.`,
		{
			...Object.fromEntries(verbTargets.map((h) => [`p${h.id}`, h.text])),
			none: "None of these",
		},
	);
	ctx.rescueChoices.push({
		id: qid,
		kind: "auxiliary",
		piece: piece.id,
		floor: 0.55,
	});
	if (!NL_ZIJN_FORMS.has(w)) return;
	for (const vt of verbTargets) {
		const sqid = `a_state_${piece.id}_${vt.id}`;
		if (!(sqid in ctx.questions)) {
			ctx.questions[sqid] = choice(
				`In \`sentence\`, ${pieceRef(piece)} stands with the participle ${pieceRef(vt)}. Does the clause report an event or describe a state?`,
				VERB_STATE_CRITERIA,
			);
		}
		const pqid = `a_paux_${piece.id}_${vt.id}`;
		if (!(pqid in ctx.questions)) {
			ctx.questions[pqid] = choice(
				`In \`sentence\`, ${pieceRef(vt)} is the participle of a verb. In the sense it has here, which auxiliary does that verb take in its perfect, in an active clause?`,
				NL_PERFECT_AUX_CRITERIA,
			);
		}
	}
}

function rescueNlSplitAdverbsFrom(
	ctx: NlRescueContext,
	left: EnginePiece,
	lw: string,
	startIdx: number,
): void {
	if (!dutchSplitAdverbParts.heads.has(lw)) return;
	const { pieces } = ctx.sentence;
	for (let j = startIdx + 1; j < pieces.length; j++) {
		const right = pieces[j];
		if (!right) continue;
		const rw = nlWord(right);
		if (
			right.id - left.id > 10 ||
			!sameProposerClause(ctx.prePass.clauseOf, left, right) ||
			!dutchSplitAdverbParts.tails.has(rw) ||
			ctx.primaryByRole.pairKeys.has(pairKey(left.id, right.id))
		) {
			continue;
		}
		const qid = `rs_pair_split_${left.id}_${right.id}`;
		ctx.questions[qid] = noul(
			`In \`sentence\`, do ${pieceRef(left)} and ${pieceRef(right)} together form one split Dutch pronominal adverb (${lw}${rw}, e.g. er … aan = eraan, er … mee = ermee, waar … op = waarop)?`,
		);
		ctx.rescuePairs.push({
			id: qid,
			kind: "split-adverb",
			members: [left.id, right.id],
			name: `${lw}${rw}`,
			floor: 0.5,
		});
	}
}

function rescueNlCorrelatorsFrom(
	ctx: NlRescueContext,
	left: EnginePiece,
	lw: string,
	startIdx: number,
): void {
	const { pieces } = ctx.sentence;
	for (const [first, second] of NL_CORRELATOR_PAIRS) {
		if (lw !== first) continue;
		for (let j = startIdx + 1; j < pieces.length; j++) {
			const right = pieces[j];
			if (
				!right ||
				nlWord(right) !== second ||
				right.id - left.id > 16 ||
				right.span !== left.span ||
				ctx.primaryByRole.pairKeys.has(pairKey(left.id, right.id))
			) {
				continue;
			}
			const qid = `rs_pair_corr_${left.id}_${right.id}`;
			ctx.questions[qid] = noul(
				`In \`sentence\`, do ${pieceRef(left)} and ${pieceRef(right)} together form the fixed Dutch correlative conjunction "${first} … ${second}"?`,
			);
			ctx.rescuePairs.push({
				id: qid,
				kind: "correlator",
				members: [left.id, right.id],
				name: `${first} … ${second}`,
				floor: 0.5,
			});
		}
	}
}

function rescueNlStructuralPairs(ctx: NlRescueContext): void {
	const { pieces } = ctx.sentence;
	for (let i = 0; i < pieces.length; i++) {
		const left = pieces[i];
		if (!left) continue;
		const lw = nlWord(left);
		const next = pieces[i + 1];
		if (
			lw === "zonder" &&
			next &&
			nlWord(next) === "dat" &&
			!ctx.primaryByRole.pairKeys.has(pairKey(left.id, next.id))
		) {
			const qid = `rs_pair_corr_${left.id}_${next.id}`;
			ctx.questions[qid] = noul(
				`In \`sentence\`, do ${pieceRef(left)} and ${pieceRef(next)} together form the fixed Dutch subordinator "zonder dat"?`,
			);
			ctx.rescuePairs.push({
				id: qid,
				kind: "correlator",
				members: [left.id, next.id],
				name: "zonder dat",
				floor: 0.5,
			});
		}
		rescueNlSplitAdverbsFrom(ctx, left, lw, i);
		rescueNlCorrelatorsFrom(ctx, left, lw, i);
	}
}

/** Populates clause-scoped Dutch rescue questions for articles, verbal satellites, and structural pairs. */
export function addDutchRescueQuestions(ctx: NlRescueContext): void {
	for (const piece of ctx.sentence.pieces) {
		if (ctx.prePass.forcedLockedPieces.has(piece.id)) continue;
		rescueNlArticle(ctx, piece);
		rescueNlExpletive(ctx, piece);
		rescueNlReflexive(ctx, piece);
		rescueNlParticle(ctx, piece);
		rescueNlPrep(ctx, piece);
		rescueNlAuxiliary(ctx, piece);
	}
	rescueNlStructuralPairs(ctx);
}
