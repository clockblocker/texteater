/**
 * Step 3 of the unified `segment.inUnits` engine: deterministic contract
 * assembly, rule-verified recall-rescue micro-audit (`audit-rescued`, rare),
 * total disjoint Union-Find partitioning, binomial/fused integrity, narrowed
 * routing (+ rare `route-extra`), closed-class identity, and adjacent INTJ
 * merge. Late optional calls (`audit-rescued`, `route-extra`) degrade cleanly
 * via `DegradedStages` rather than failing the sentence.
 */
import type * as Dumling from "dumling/types";
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import type { Answers, Ask } from "../ask.js";
import {
	argmaxBesideNone,
	groupKey,
	partitionOf,
	pieceGroupMap,
} from "../partition.js";
import type { Degraded } from "../stage-graph.js";
import {
	absorbBinomials,
	assembleLocutions,
	buildExtraRoutePlan,
	buildFinalEngineUnits,
	makeFamilyOf,
	makeRouteResolver,
	mergeAdjacentInterjections,
} from "./assemble-route.js";
import {
	type AssemblyState,
	choiceProbs,
	createAssemblyState,
	noulVal,
	sumShares,
} from "./assemble-state.js";
import {
	collectVerbalAndPendingRescues,
	finalizeVerbalAndGovLinks,
} from "./assemble-verbal.js";
import { wordingOfIds } from "./criteria.js";
import type {
	DeterministicRouteExtras,
	LanguageSegmentationProfile,
} from "./profile.js";
import {
	addAllIds,
	addEdgesFromFirst,
	type EngineSentence,
	type EngineUnitsResult,
	fusedSiblingsOf,
	type PrePassResult,
	STRUCTURAL_RELATIONS,
	type Step2bPlan,
} from "./types.js";

function acceptSayingUnits<P>(
	prePass: PrePassResult,
	plan: Step2bPlan<P>,
	answers: Answers,
	st: AssemblyState,
): void {
	const sayingCandidates = prePass.candidates
		.filter((c) => c.relation === "saying")
		.map((c) => {
			const info = plan.auditQuestionOf.get(c.key);
			const probs = info ? choiceProbs(answers, info.qid) : undefined;
			const wf = sumShares(probs, "whole", "fragment");
			const plus = probs?.plus ?? 0;
			return { cand: c, accepted: wf >= 0.7 && wf > plus, score: wf };
		})
		.filter((s) => s.accepted)
		.sort(
			(a, b) =>
				b.score - a.score ||
				a.cand.members.length - b.cand.members.length,
		);

	for (const { cand } of sayingCandidates) {
		if (cand.members.some((id) => st.sayingPieces.has(id))) continue;
		if (cand.members[0] === undefined) continue;
		addAllIds(st.sayingPieces, cand.members);
		addEdgesFromFirst(st.edges, cand.members);
	}
}

function acceptForcedUnits(prePass: PrePassResult, st: AssemblyState): void {
	for (const u of prePass.forcedUnits) {
		if (u.members.some((id) => st.sayingPieces.has(id))) continue;
		if (u.members[0] === undefined) continue;
		addEdgesFromFirst(st.edges, u.members);
		if (u.lockAll) addAllIds(st.hardLocked, u.members);
		if (u.family === "Locution") addAllIds(st.locutionPieces, u.members);
		if (u.verbalRole !== undefined) {
			addAllIds(st.verbComplexPieces, u.members);
		}
		if (u.fixedRoute) st.fixedRoutes.set(groupKey(u.members), u.fixedRoute);
	}
}

function acceptStructuralUnit<L extends Dumling.Language, P>(
	profile: LanguageSegmentationProfile<L, P>,
	sentence: EngineSentence,
	st: AssemblyState,
	members: readonly number[],
	kind: string,
	name: string,
): void {
	const sorted = [...new Set(members)].sort((a, b) => a - b);
	if (sorted.length < 2 || !sorted.every(st.isOpen)) return;
	const ids =
		kind === "correlator" && profile.expandCorrelatorMembers
			? profile.expandCorrelatorMembers(sentence, sorted, st.isOpen)
			: sorted;
	if (ids[0] === undefined) return;
	addEdgesFromFirst(st.edges, ids);
	if (kind === "name") {
		st.namePieceSets.push(new Set(ids));
		return;
	}
	const info = profile.structuralUnitRoute(sentence, kind, ids, name);
	if (info.lockAll) addAllIds(st.hardLocked, ids);
	if (info.isLocution) addAllIds(st.locutionPieces, ids);
	if (info.route) st.fixedRoutes.set(groupKey(ids), info.route);
	if (info.forcedPronounId !== undefined) {
		st.forcedPronounIds.add(info.forcedPronounId);
	}
}

function acceptSayingsAndForced<L extends Dumling.Language, P>(
	profile: LanguageSegmentationProfile<L, P>,
	sentence: EngineSentence,
	prePass: PrePassResult,
	plan: Step2bPlan<P>,
	answers: Answers,
	st: AssemblyState,
): void {
	acceptSayingUnits(prePass, plan, answers, st);
	acceptForcedUnits(prePass, st);

	for (const cand of prePass.candidates) {
		if (!STRUCTURAL_RELATIONS.has(cand.relation)) continue;
		const info = plan.auditQuestionOf.get(cand.key);
		const prob = info ? noulVal(answers, info.qid) : undefined;
		if (prob !== undefined && prob < 0.5) continue;
		if (prob === undefined && cand.origin === "borderline") continue;
		const name =
			cand.relation === "spelled-apart" &&
			profile.canonicalSpelledApartName
				? profile.canonicalSpelledApartName(sentence, cand.members)
				: wordingOfIds(sentence, cand.members);
		acceptStructuralUnit(
			profile,
			sentence,
			st,
			cand.members,
			cand.relation,
			name,
		);
	}

	for (const rp of plan.rescuePairs) {
		if (rp.kind === "prefix-article") continue;
		if ((noulVal(answers, rp.id) ?? 0) >= rp.floor) {
			acceptStructuralUnit(
				profile,
				sentence,
				st,
				rp.members,
				rp.kind,
				rp.name,
			);
		}
	}

	if (!profile.strandedSplitAdverbs) return;
	for (const item of profile.strandedSplitAdverbs(
		sentence,
		prePass.bracketClauseOf,
		st.isOpen,
	)) {
		acceptStructuralUnit(
			profile,
			sentence,
			st,
			item.members,
			"split-adverb",
			item.name,
		);
	}
}

type ArticleLink = {
	readonly art: number;
	readonly noun: number;
	readonly score: number;
};

function collectProposedArticleCandidates<P>(
	prePass: PrePassResult,
	plan: Step2bPlan<P>,
	answers: Answers,
	st: AssemblyState,
	out: ArticleLink[],
): void {
	for (const cand of prePass.candidates) {
		if (
			cand.relation !== "article-head" ||
			cand.dependent === null ||
			cand.head === null ||
			!st.isOpen(cand.dependent) ||
			!st.isOpen(cand.head)
		) {
			continue;
		}
		const info = plan.auditQuestionOf.get(cand.key);
		if (info) {
			const prob = noulVal(answers, info.qid) ?? 0;
			if (prob >= 0.5) {
				out.push({ art: cand.dependent, noun: cand.head, score: prob });
			}
		} else if (cand.origin === "primary") {
			out.push({ art: cand.dependent, noun: cand.head, score: 0.95 });
		}
	}
}

function collectRescuedArticleCandidates<P>(
	plan: Step2bPlan<P>,
	answers: Answers,
	st: AssemblyState,
	out: ArticleLink[],
): void {
	for (const rc of plan.rescueChoices) {
		if (rc.kind !== "article" || !st.isOpen(rc.piece)) continue;
		const probs = choiceProbs(answers, rc.id);
		if (!probs) continue;
		const top = argmaxBesideNone(probs);
		if (!top || top.share <= (probs.none ?? 0) || top.share < rc.floor) {
			continue;
		}
		const host = Number(top.key.slice(1));
		if (!Number.isInteger(host) || !st.isOpen(host)) continue;
		out.push({ art: rc.piece, noun: host, score: top.share });
	}

	for (const rp of plan.rescuePairs) {
		if (rp.kind !== "prefix-article") continue;
		const prob = noulVal(answers, rp.id) ?? 0;
		const [art, noun] = rp.members;
		if (
			prob >= rp.floor &&
			art !== undefined &&
			noun !== undefined &&
			st.isOpen(art) &&
			st.isOpen(noun)
		) {
			out.push({ art, noun, score: prob });
		}
	}
}

function assembleArticles<P>(
	prePass: PrePassResult,
	plan: Step2bPlan<P>,
	answers: Answers,
	st: AssemblyState,
): {
	readonly articleOfNoun: Map<number, number>;
	readonly displacedArticles: Set<number>;
} {
	const articleCandidates: ArticleLink[] = [];
	collectProposedArticleCandidates(
		prePass,
		plan,
		answers,
		st,
		articleCandidates,
	);
	collectRescuedArticleCandidates(plan, answers, st, articleCandidates);

	const bestByArt = new Map<number, ArticleLink>();
	for (const link of articleCandidates) {
		const prev = bestByArt.get(link.art);
		if (
			!prev ||
			link.score > prev.score ||
			(link.score === prev.score &&
				link.noun - link.art < prev.noun - prev.art)
		) {
			bestByArt.set(link.art, link);
		}
	}
	const bestByNoun = new Map<number, ArticleLink>();
	for (const link of bestByArt.values()) {
		const prev = bestByNoun.get(link.noun);
		if (!prev || link.art > prev.art) bestByNoun.set(link.noun, link);
	}
	const keptArticles = new Set<number>();
	const articleOfNoun = new Map<number, number>();
	for (const link of bestByNoun.values()) {
		st.edges.push([link.art, link.noun]);
		keptArticles.add(link.art);
		articleOfNoun.set(link.noun, link.art);
	}
	const displacedArticles = new Set<number>(
		[...bestByArt.values()]
			.filter((link) => !keptArticles.has(link.art))
			.map((link) => link.art),
	);
	return { articleOfNoun, displacedArticles };
}

/** Runs Step 3 assembly, optional rule-verified rescue & `route-extra`, and builds final units. */
export const assembleAndRoute = Effect.fnUntraced(function* <
	L extends Dumling.Language,
	PlanState = undefined,
>(params: {
	readonly profile: LanguageSegmentationProfile<L, PlanState>;
	readonly sentence: EngineSentence;
	readonly prePass: PrePassResult;
	readonly plan: Step2bPlan<PlanState>;
	readonly answers: Answers;
	readonly ask: Ask;
	readonly degraded: Degraded[];
}): Effect.fn.Return<EngineUnitsResult<L>> {
	const { profile, sentence, prePass, plan, answers, ask, degraded } = params;
	const allIds = sentence.pieces.map((p) => p.id);
	const siblings = fusedSiblingsOf(sentence);
	const st = createAssemblyState();

	acceptSayingsAndForced(profile, sentence, prePass, plan, answers, st);
	const { articleOfNoun, displacedArticles } = assembleArticles(
		prePass,
		plan,
		answers,
		st,
	);
	const { particleLinks, auxLinks, reflLinks, pending } =
		collectVerbalAndPendingRescues(
			profile,
			sentence,
			prePass,
			plan,
			answers,
			st,
		);

	let rescueAuditAnswers: Answers = {};
	if (Object.keys(pending.questions).length > 0) {
		const res = yield* Effect.result(
			ask({
				stage: "audit-rescued",
				state: plan.state,
				questions: pending.questions,
			}),
		);
		if (Result.isSuccess(res)) {
			rescueAuditAnswers = res.success;
		} else {
			degraded.push({ stage: "audit-rescued", failure: res.failure });
		}
	}

	finalizeVerbalAndGovLinks({
		profile,
		sentence,
		prePass,
		plan,
		answers,
		rescueAuditAnswers,
		particleLinks,
		auxLinks,
		reflLinks,
		pending,
		st,
	});
	assembleLocutions({
		profile,
		sentence,
		prePass,
		plan,
		answers,
		siblings,
		articleOfNoun,
		st,
	});

	if (profile.repairStrandedFusedArticles) {
		profile.repairStrandedFusedArticles({
			sentence,
			prePass,
			groupOf: pieceGroupMap(partitionOf(allIds, st.edges)),
			siblings,
			articleOfNoun,
			isOpen: st.isOpen,
			edges: st.edges,
			locutionPieces: st.locutionPieces,
		});
	}

	const familyOf = makeFamilyOf(profile, sentence, st);
	const partition = absorbBinomials(
		profile,
		sentence,
		partitionOf(allIds, st.edges),
		familyOf,
		st,
	);
	const verbComplexGroups = new Set<string>(
		partition
			.filter(
				(g) =>
					g.length > 1 &&
					familyOf(g) === "Lexeme" &&
					g.some((id) => st.verbComplexPieces.has(id)),
			)
			.map(groupKey),
	);
	const routeExtras: DeterministicRouteExtras = {
		verbComplexGroups,
		namePieceSets: st.namePieceSets,
		displacedArticles,
		forcedPronounIds: st.forcedPronounIds,
	};

	const { extraQuestions, extraPlanState } = buildExtraRoutePlan({
		profile,
		sentence,
		partition,
		familyOf,
		plan,
		answers,
		st,
		routeExtras,
	});
	let mergedAnswers: Answers = answers;
	if (Object.keys(extraQuestions).length > 0) {
		const res = yield* Effect.result(
			ask({
				stage: "route-extra",
				state: plan.state,
				questions: extraQuestions,
			}),
		);
		if (Result.isSuccess(res)) {
			mergedAnswers = { ...answers, ...res.success };
		} else {
			degraded.push({ stage: "route-extra", failure: res.failure });
		}
	}

	const mergedPlanState = profile.mergePlanStates(
		plan.profilePlanState,
		extraPlanState,
	);
	const routeForGroup = makeRouteResolver({
		profile,
		sentence,
		familyOf,
		st,
		routeExtras,
		mergedAnswers,
		mergedPlanState,
	});
	const { finalPartition, mergedIntjKeys } = mergeAdjacentInterjections({
		profile,
		sentence,
		allIds,
		partition,
		routeForGroup,
	});
	const units = buildFinalEngineUnits({
		profile,
		sentence,
		finalPartition,
		mergedIntjKeys,
		routeForGroup,
		mergedAnswers,
		mergedPlanState,
	});
	return { units, degraded };
});
