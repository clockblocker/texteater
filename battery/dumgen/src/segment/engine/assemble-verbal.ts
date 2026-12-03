/**
 * Verbal-complex, lexical-reflexive, expletive, and governed-preposition link
 * collection and finalization for Step 3 of the unified `segment.inUnits` engine.
 */
import type * as Dumling from "dumling/types";
import type { Answers } from "../ask.js";
import { argmaxBesideNone, pairKey } from "../partition.js";
import {
	type AssemblyState,
	choiceProbs,
	noulVal,
	sumShares,
} from "./assemble-state.js";
import {
	expletiveAuditQuestion,
	governedPrepAuditQuestion,
	reflexiveAuditQuestion,
} from "./criteria.js";
import type { LanguageSegmentationProfile } from "./profile.js";
import type {
	EngineSentence,
	NormalizedCandidate,
	PrePassResult,
	QuestionMap,
	RescueChoiceSpec,
	Step2bPlan,
} from "./types.js";

export type PendingRescues = {
	readonly refl: {
		readonly piece: number;
		readonly host: number;
		readonly qid: string;
	}[];
	readonly expl: {
		readonly piece: number;
		readonly host: number;
		readonly qid: string;
	}[];
	readonly prep: {
		readonly prep: number;
		readonly host: number;
		readonly lemma: string;
		readonly qid: string;
	}[];
	readonly questions: QuestionMap;
};

export type ParticleLink = {
	readonly part: number;
	readonly verb: number;
	readonly score: number;
};

export type AuxLink = {
	readonly aux: number;
	readonly main: number;
	readonly score: number;
};

export type ReflLink = {
	readonly refl: number;
	readonly verb: number;
	readonly score: number;
};

type VerbalCollectContext<L extends Dumling.Language, P> = {
	readonly profile: LanguageSegmentationProfile<L, P>;
	readonly sentence: EngineSentence;
	readonly prePass: PrePassResult;
	readonly plan: Step2bPlan<P>;
	readonly answers: Answers;
	readonly st: AssemblyState;
	readonly particleLinks: ParticleLink[];
	readonly auxLinks: AuxLink[];
	readonly reflLinks: ReflLink[];
};

function isParticleSubkind(
	subkind: NormalizedCandidate["verbSubkind"],
): boolean {
	return subkind === "separable-particle" || subkind === "phrasal-particle";
}

function hasCoreferentReflInClause<L extends Dumling.Language, P>(
	profile: LanguageSegmentationProfile<L, P>,
	sentence: EngineSentence,
	clauseOf: ReadonlyMap<number, number>,
	pieceId: number,
): boolean {
	if (!profile.isReflexive || !profile.isCoreferentReflexive) return false;
	const isRefl = profile.isReflexive;
	const isCoref = profile.isCoreferentReflexive;
	const cid = clauseOf.get(pieceId) ?? sentence.pieces[pieceId - 1]?.clause;
	return sentence.pieces.some(
		(other) =>
			(clauseOf.get(other.id) ?? other.clause) === cid &&
			isRefl(other) &&
			isCoref(sentence, clauseOf, other),
	);
}

function pushVerbComplexLink<L extends Dumling.Language, P>(
	ctx: VerbalCollectContext<L, P>,
	cand: NormalizedCandidate,
	dep: number,
	head: number,
	score: number,
): void {
	if (isParticleSubkind(cand.verbSubkind)) {
		ctx.particleLinks.push({ part: dep, verb: head, score });
	} else {
		ctx.auxLinks.push({ aux: dep, main: head, score });
	}
}

function applyStateVerbalAudit<L extends Dumling.Language, P>(
	ctx: VerbalCollectContext<L, P>,
	cand: NormalizedCandidate,
	dep: number,
	head: number,
	probs: Readonly<Record<string, number>> | undefined,
	auxQid: string | undefined,
): void {
	const dp = ctx.sentence.pieces[dep - 1];
	const isHaben =
		dp !== undefined && (ctx.profile.isHabenLike?.(dp) ?? false);
	if (
		isHaben &&
		hasCoreferentReflInClause(
			ctx.profile,
			ctx.sentence,
			ctx.prePass.clauseOf,
			dep,
		)
	) {
		ctx.auxLinks.push({ aux: dep, main: head, score: 0.95 });
		return;
	}
	if (sumShares(probs, "state") >= 0.5) return;
	if (auxQid && ctx.profile.activePerfectHabenKey) {
		const auxProbs = choiceProbs(ctx.answers, auxQid);
		if ((auxProbs?.[ctx.profile.activePerfectHabenKey] ?? 0) >= 0.5) {
			return;
		}
	}
	const perfScore = sumShares(probs, "perfect", ...(isHaben ? ["open"] : []));
	if (
		perfScore >= 0.5 ||
		(cand.origin === "primary" &&
			perfScore >= sumShares(probs, "state") &&
			sumShares(probs, "other") < 0.5)
	) {
		ctx.auxLinks.push({
			aux: dep,
			main: head,
			score: Math.max(perfScore, 0.5),
		});
	}
}

function applyAuditedVerbalComplex<L extends Dumling.Language, P>(
	ctx: VerbalCollectContext<L, P>,
	cand: NormalizedCandidate,
	dep: number,
	head: number,
): void {
	const info = ctx.plan.auditQuestionOf.get(cand.key);
	if (!info) {
		if (cand.origin === "primary") {
			pushVerbComplexLink(ctx, cand, dep, head, 0.9);
		}
		return;
	}
	const probs = choiceProbs(ctx.answers, info.qid);
	if (info.kind === "state") {
		applyStateVerbalAudit(ctx, cand, dep, head, probs, info.auxQid);
		return;
	}
	if (info.kind === "lassen") {
		if (sumShares(probs, "causative") >= 0.5) {
			ctx.auxLinks.push({
				aux: dep,
				main: head,
				score: sumShares(probs, "causative"),
			});
			return;
		}
		if (sumShares(probs, "modal") >= 0.5) {
			const refl = ctx.profile.nearestClauseModalPassiveRefl?.(
				ctx.sentence,
				ctx.prePass.clauseOf,
				dep,
				ctx.st.isOpen,
			);
			if (refl !== undefined) {
				ctx.st.edges.push([dep, refl]);
				ctx.st.verbComplexPieces.add(dep);
				ctx.st.verbComplexPieces.add(refl);
			}
		}
		return;
	}
	if (info.kind === "recipient") {
		if (sumShares(probs, "recipient") >= 0.5) {
			ctx.auxLinks.push({
				aux: dep,
				main: head,
				score: sumShares(probs, "recipient"),
			});
		}
		return;
	}
	if (info.kind === "particle-prep") {
		if (sumShares(probs, "place", "adjunct", "elsewhere") >= 0.5) return;
		const keep = sumShares(probs, "particle", "governed", "fixed");
		if (cand.origin === "primary" || keep >= 0.5) {
			ctx.particleLinks.push({ part: dep, verb: head, score: keep });
		}
		return;
	}
	if (info.kind === "noul") {
		const prob = noulVal(ctx.answers, info.qid) ?? 0;
		if (prob >= 0.5) pushVerbComplexLink(ctx, cand, dep, head, prob);
	}
}

function applyReflOrExpletiveCandidate<L extends Dumling.Language, P>(
	ctx: VerbalCollectContext<L, P>,
	cand: NormalizedCandidate,
	dep: number,
	head: number,
): void {
	const info = ctx.plan.auditQuestionOf.get(cand.key);
	const probs = info ? choiceProbs(ctx.answers, info.qid) : undefined;
	const keep =
		cand.relation === "lexical-reflexive"
			? sumShares(probs, "lexical")
			: sumShares(probs, "selected");
	const reject =
		cand.relation === "lexical-reflexive"
			? sumShares(probs, "free", "dative", "reciprocal")
			: sumShares(
					probs,
					"positional",
					"anticipatory",
					"referential",
					"object",
				);
	if (
		keep >= 0.5 ||
		(cand.origin === "primary" && reject < 0.5 && keep > reject)
	) {
		if (cand.relation === "lexical-reflexive") {
			ctx.reflLinks.push({ refl: dep, verb: head, score: keep });
		} else {
			ctx.st.edges.push([dep, head]);
			ctx.st.verbComplexPieces.add(dep);
			ctx.st.verbComplexPieces.add(head);
		}
	}
}

function applyVerbalRescueChoice<L extends Dumling.Language, P>(
	ctx: VerbalCollectContext<L, P>,
	rc: RescueChoiceSpec,
	pending: PendingRescues,
): void {
	if (rc.kind === "article" || !ctx.st.isOpen(rc.piece)) return;
	const probs = choiceProbs(ctx.answers, rc.id);
	if (!probs) return;
	const top = argmaxBesideNone(probs);
	if (!top || top.share <= (probs.none ?? 0) || top.share < rc.floor) return;
	const host = Number(top.key.slice(1));
	if (!Number.isInteger(host) || !ctx.st.isOpen(host)) return;
	const dp = ctx.sentence.pieces[rc.piece - 1];
	const hp = ctx.sentence.pieces[host - 1];
	if (!dp || !hp) return;

	if (rc.kind === "auxiliary") {
		const stateProbs = choiceProbs(
			ctx.answers,
			`a_state_${rc.piece}_${host}`,
		);
		if (stateProbs && sumShares(stateProbs, "state") >= 0.5) return;
		const pauxProbs = choiceProbs(
			ctx.answers,
			`a_paux_${rc.piece}_${host}`,
		);
		if (
			pauxProbs &&
			ctx.profile.activePerfectHabenKey &&
			(pauxProbs[ctx.profile.activePerfectHabenKey] ?? 0) >= 0.5
		) {
			return;
		}
		ctx.auxLinks.push({ aux: rc.piece, main: host, score: top.share });
		return;
	}
	if (rc.kind === "particle") {
		ctx.particleLinks.push({
			part: rc.piece,
			verb: host,
			score: top.share,
		});
		return;
	}
	if (rc.kind === "reflexive") {
		const qid = `ra_refl_${rc.piece}_${host}`;
		pending.questions[qid] = reflexiveAuditQuestion(dp, hp);
		pending.refl.push({ piece: rc.piece, host, qid });
		return;
	}
	if (rc.kind === "expletive") {
		const qid = `ra_expl_${rc.piece}_${host}`;
		pending.questions[qid] = expletiveAuditQuestion(dp, hp);
		pending.expl.push({ piece: rc.piece, host, qid });
		return;
	}
	if (rc.kind === "preposition") {
		const qid = `ra_gov_${rc.piece}_${host}`;
		pending.questions[qid] = governedPrepAuditQuestion(
			ctx.sentence,
			dp,
			hp,
			ctx.profile.phraseSnippet(ctx.sentence, dp),
		);
		pending.prep.push({
			prep: rc.piece,
			host,
			lemma: dp.surface.toLowerCase(),
			qid,
		});
	}
}

export function collectVerbalAndPendingRescues<L extends Dumling.Language, P>(
	profile: LanguageSegmentationProfile<L, P>,
	sentence: EngineSentence,
	prePass: PrePassResult,
	plan: Step2bPlan<P>,
	answers: Answers,
	st: AssemblyState,
): {
	readonly particleLinks: ParticleLink[];
	readonly auxLinks: AuxLink[];
	readonly reflLinks: ReflLink[];
	readonly pending: PendingRescues;
} {
	const particleLinks: ParticleLink[] = [];
	const auxLinks: AuxLink[] = [];
	const reflLinks: ReflLink[] = [];
	const ctx: VerbalCollectContext<L, P> = {
		profile,
		sentence,
		prePass,
		plan,
		answers,
		st,
		particleLinks,
		auxLinks,
		reflLinks,
	};

	for (const cand of prePass.candidates) {
		if (cand.dependent === null || cand.head === null) continue;
		const dep = cand.dependent;
		const head = cand.head;
		if (!st.isOpen(dep) || !st.isOpen(head)) continue;
		if (cand.relation === "verbal-complex") {
			applyAuditedVerbalComplex(ctx, cand, dep, head);
		} else if (
			cand.relation === "lexical-reflexive" ||
			cand.relation === "expletive"
		) {
			applyReflOrExpletiveCandidate(ctx, cand, dep, head);
		}
	}

	const pending: PendingRescues = {
		refl: [],
		expl: [],
		prep: [],
		questions: {},
	};
	for (const rc of plan.rescueChoices) {
		applyVerbalRescueChoice(ctx, rc, pending);
	}
	return { particleLinks, auxLinks, reflLinks, pending };
}

function applyPendingReflAndExpl(
	pending: PendingRescues,
	rescueAuditAnswers: Answers,
	reflLinks: ReflLink[],
	st: AssemblyState,
): void {
	for (const r of pending.refl) {
		const probs = choiceProbs(rescueAuditAnswers, r.qid);
		const lex = sumShares(probs, "lexical");
		const nonLex = sumShares(
			probs,
			"free",
			"dative",
			"reciprocal",
			"other",
		);
		if (lex >= 0.5 && lex > nonLex) {
			reflLinks.push({ refl: r.piece, verb: r.host, score: lex });
		}
	}
	for (const r of pending.expl) {
		const probs = choiceProbs(rescueAuditAnswers, r.qid);
		const sel = sumShares(probs, "selected");
		const nonSel = sumShares(
			probs,
			"positional",
			"anticipatory",
			"referential",
			"object",
			"other",
		);
		if (sel >= 0.75 && sel > nonSel) {
			st.edges.push([r.piece, r.host]);
			st.verbComplexPieces.add(r.piece);
			st.verbComplexPieces.add(r.host);
		}
	}
}

const PROXIMITY_SCORE_BAND = 0.25;

function beatsByProximityThenScore(
	nextScore: number,
	nextDist: number,
	prevScore: number,
	prevDist: number,
): boolean {
	if (Math.abs(nextScore - prevScore) <= PROXIMITY_SCORE_BAND) {
		return (
			nextDist < prevDist ||
			(nextDist === prevDist && nextScore > prevScore)
		);
	}
	return nextScore > prevScore;
}

function resolveBestAuxAndParticleLinks<L extends Dumling.Language, P>(
	profile: LanguageSegmentationProfile<L, P>,
	sentence: EngineSentence,
	auxLinks: readonly AuxLink[],
	particleLinks: readonly ParticleLink[],
	reflLinks: readonly ReflLink[],
	st: AssemblyState,
): void {
	const bestMainByAux = new Map<number, AuxLink>();
	for (const link of auxLinks) {
		const mainPiece = sentence.pieces[link.main - 1];
		if (mainPiece && (profile.isChainParticiple?.(mainPiece) ?? false)) {
			st.edges.push([link.aux, link.main]);
			st.verbComplexPieces.add(link.aux);
			st.verbComplexPieces.add(link.main);
			continue;
		}
		const prev = bestMainByAux.get(link.aux);
		if (
			!prev ||
			beatsByProximityThenScore(
				link.score,
				Math.abs(link.main - link.aux),
				prev.score,
				Math.abs(prev.main - prev.aux),
			)
		) {
			bestMainByAux.set(link.aux, link);
		}
	}
	for (const link of bestMainByAux.values()) {
		st.edges.push([link.aux, link.main]);
		st.verbComplexPieces.add(link.aux);
		st.verbComplexPieces.add(link.main);
	}

	const bestPartByVerb = new Map<number, ParticleLink>();
	for (const link of particleLinks) {
		const prev = bestPartByVerb.get(link.verb);
		if (
			!prev ||
			beatsByProximityThenScore(
				link.score,
				Math.abs(link.part - link.verb),
				prev.score,
				Math.abs(prev.part - prev.verb),
			)
		) {
			bestPartByVerb.set(link.verb, link);
		}
	}
	for (const link of bestPartByVerb.values()) {
		st.edges.push([link.part, link.verb]);
		st.verbComplexPieces.add(link.part);
		st.verbComplexPieces.add(link.verb);
	}

	const bestReflByVerb = new Map<number, ReflLink>();
	for (const link of reflLinks) {
		const prev = bestReflByVerb.get(link.verb);
		if (
			!prev ||
			beatsByProximityThenScore(
				link.score,
				Math.abs(link.refl - link.verb),
				prev.score,
				Math.abs(prev.refl - prev.verb),
			)
		) {
			bestReflByVerb.set(link.verb, link);
		}
	}
	for (const link of bestReflByVerb.values()) {
		st.edges.push([link.refl, link.verb]);
		st.verbComplexPieces.add(link.refl);
		st.verbComplexPieces.add(link.verb);
	}
}

function settleGovPrepDuels<P>(
	plan: Step2bPlan<P>,
	answers: Answers,
): {
	readonly duelSettled: Set<string>;
	readonly duelWinners: Set<string>;
} {
	const duelSettled = new Set<string>();
	const duelWinners = new Set<string>();
	for (const duel of plan.duels) {
		const probs = choiceProbs(answers, duel.id);
		if (!probs) continue;
		const top = argmaxBesideNone(probs);
		if (top && top.share >= 0.5) {
			for (const rid of duel.rivals) {
				duelSettled.add(pairKey(rid, duel.host));
			}
			const winnerId = Number(top.key.slice(1));
			if (Number.isInteger(winnerId)) {
				duelWinners.add(pairKey(winnerId, duel.host));
			}
		} else if ((probs.none ?? 0) >= 0.5) {
			for (const rid of duel.rivals) {
				duelSettled.add(pairKey(rid, duel.host));
			}
		}
	}
	return { duelSettled, duelWinners };
}

type GovPrepLink = {
	readonly prep: number;
	readonly host: number;
	readonly lemma: string;
	readonly score: number;
};

function collectProposedGovLinks<P>(params: {
	readonly sentence: EngineSentence;
	readonly prePass: PrePassResult;
	readonly plan: Step2bPlan<P>;
	readonly answers: Answers;
	readonly duelSettled: ReadonlySet<string>;
	readonly duelWinners: ReadonlySet<string>;
	readonly st: AssemblyState;
	readonly out: GovPrepLink[];
}): void {
	const {
		sentence,
		prePass,
		plan,
		answers,
		duelSettled,
		duelWinners,
		st,
		out,
	} = params;
	for (const cand of prePass.candidates) {
		if (
			cand.relation !== "governed-prep" ||
			cand.dependent === null ||
			cand.head === null
		) {
			continue;
		}
		const prep = cand.dependent;
		const host = cand.head;
		if (!st.isOpen(prep) || !st.isOpen(host)) continue;
		const pk = pairKey(prep, host);
		if (duelSettled.has(pk) && !duelWinners.has(pk)) continue;
		const info = plan.auditQuestionOf.get(cand.key);
		const probs = info ? choiceProbs(answers, info.qid) : undefined;
		if (sumShares(probs, "place", "adjunct", "elsewhere") >= 0.5) continue;
		const gov = sumShares(probs, "governed", "fixed");
		const prepPiece = sentence.pieces[prep - 1];
		if (
			prepPiece &&
			(cand.origin === "primary" || gov >= 0.5 || duelWinners.has(pk))
		) {
			out.push({
				prep,
				host,
				lemma: prepPiece.surface.toLowerCase(),
				score: gov,
			});
		}
	}
}

function finalizeGovPrepLinks<P>(params: {
	readonly sentence: EngineSentence;
	readonly prePass: PrePassResult;
	readonly plan: Step2bPlan<P>;
	readonly answers: Answers;
	readonly rescueAuditAnswers: Answers;
	readonly pending: PendingRescues;
	readonly st: AssemblyState;
}): void {
	const {
		sentence,
		prePass,
		plan,
		answers,
		rescueAuditAnswers,
		pending,
		st,
	} = params;
	const { duelSettled, duelWinners } = settleGovPrepDuels(plan, answers);
	const govAccepted: GovPrepLink[] = [];
	collectProposedGovLinks({
		sentence,
		prePass,
		plan,
		answers,
		duelSettled,
		duelWinners,
		st,
		out: govAccepted,
	});

	for (const r of pending.prep) {
		const probs = choiceProbs(rescueAuditAnswers, r.qid);
		const free = sumShares(
			probs,
			"place",
			"adjunct",
			"elsewhere",
			"particle",
		);
		const gov = sumShares(probs, "governed", "fixed");
		if (gov >= 0.75 && free < 0.25) {
			govAccepted.push({
				prep: r.prep,
				host: r.host,
				lemma: r.lemma,
				score: gov,
			});
		}
	}

	const bestByPrep = new Map<number, GovPrepLink>();
	for (const link of govAccepted) {
		const prev = bestByPrep.get(link.prep);
		if (
			!prev ||
			link.score > prev.score ||
			(link.score === prev.score &&
				Math.abs(link.host - link.prep) <
					Math.abs(prev.host - prev.prep))
		) {
			bestByPrep.set(link.prep, link);
		}
	}
	const bestByHostLemma = new Map<string, GovPrepLink>();
	for (const link of bestByPrep.values()) {
		const key = `${link.host}:${link.lemma}`;
		const prev = bestByHostLemma.get(key);
		if (!prev || link.score > prev.score) bestByHostLemma.set(key, link);
	}
	for (const link of bestByHostLemma.values()) {
		st.edges.push([link.prep, link.host]);
	}
}

export function finalizeVerbalAndGovLinks<
	L extends Dumling.Language,
	P,
>(params: {
	readonly profile: LanguageSegmentationProfile<L, P>;
	readonly sentence: EngineSentence;
	readonly prePass: PrePassResult;
	readonly plan: Step2bPlan<P>;
	readonly answers: Answers;
	readonly rescueAuditAnswers: Answers;
	readonly particleLinks: readonly ParticleLink[];
	readonly auxLinks: readonly AuxLink[];
	readonly reflLinks: ReflLink[];
	readonly pending: PendingRescues;
	readonly st: AssemblyState;
}): void {
	applyPendingReflAndExpl(
		params.pending,
		params.rescueAuditAnswers,
		params.reflLinks,
		params.st,
	);
	resolveBestAuxAndParticleLinks(
		params.profile,
		params.sentence,
		params.auxLinks,
		params.particleLinks,
		params.reflLinks,
		params.st,
	);
	finalizeGovPrepLinks(params);
}
