/**
 * Locution eviction, binomial absorption, narrowed routing, adjacent INTJ
 * merging, and final unit materialization for Step 3 of `segment.inUnits`.
 */
import type * as Dumling from "dumling/types";
import type { Answers } from "../ask.js";
import { argmax, groupKey, partitionOf, pieceGroupMap } from "../partition.js";
import {
	type AssemblyState,
	choiceProbs,
	noulVal,
	sumShares,
} from "./assemble-state.js";
import { addRouteQuestionForGroup } from "./audit-plan.js";
import type {
	DeterministicRouteExtras,
	LanguageSegmentationProfile,
} from "./profile.js";
import {
	addAllIds,
	addEdgesFromFirst,
	type EngineSentence,
	type EngineUnit,
	type NormalizedCandidate,
	type PrePassResult,
	type QuestionMap,
	type Step2bPlan,
} from "./types.js";

function preserveEvictedArticleNoun<L extends Dumling.Language, P>(
	profile: LanguageSegmentationProfile<L, P>,
	sentence: EngineSentence,
	chunk: readonly number[],
	articleOfNoun: Map<number, number>,
	edges: [number, number][],
): void {
	if (chunk.length < 2) return;
	const artIdx = chunk.findLastIndex((id) => {
		const piece = sentence.pieces[id - 1];
		return piece !== undefined && profile.isArticle(piece);
	});
	const artId = artIdx >= 0 ? chunk[artIdx] : undefined;
	const headId = chunk[chunk.length - 1];
	const headPiece =
		headId !== undefined ? sentence.pieces[headId - 1] : undefined;
	if (
		artId !== undefined &&
		headId !== undefined &&
		headId > artId &&
		headPiece !== undefined &&
		profile.isNounLike(headPiece) &&
		!articleOfNoun.has(headId)
	) {
		edges.push([artId, headId]);
		articleOfNoun.set(headId, artId);
	}
}

function evaluateLocutionChecks<L extends Dumling.Language, P>(params: {
	readonly profile: LanguageSegmentationProfile<L, P>;
	readonly sentence: EngineSentence;
	readonly cand: NormalizedCandidate;
	readonly checks: readonly {
		readonly qid: string;
		readonly chunk: readonly number[];
	}[];
	readonly answers: Answers;
	readonly articleOfNoun: Map<number, number>;
	readonly edges: [number, number][];
}): number[] | undefined {
	const { profile, sentence, cand, checks, answers, articleOfNoun, edges } =
		params;
	const evicted = new Set<number>();
	let allNonFixed = true;
	const survivingChunks: (readonly number[])[] = [];
	for (const chk of checks) {
		const probs = choiceProbs(answers, chk.qid);
		const free = probs?.free ?? 0;
		const fixed = probs?.fixed ?? 0;
		const litNone = sumShares(probs, "literal", "none");
		if (free >= 0.5 || (free + litNone >= 0.65 && free > fixed)) {
			addAllIds(evicted, chk.chunk);
			preserveEvictedArticleNoun(
				profile,
				sentence,
				chk.chunk,
				articleOfNoun,
				edges,
			);
			continue;
		}
		if (cand.origin === "borderline" && fixed < 0.6) {
			addAllIds(evicted, chk.chunk);
			continue;
		}
		if (!(litNone >= 0.6 && fixed < 0.4)) allNonFixed = false;
		survivingChunks.push(chk.chunk);
	}
	if (survivingChunks.length < 2 || allNonFixed) return undefined;
	return cand.members.filter((id) => !evicted.has(id));
}

export function assembleLocutions<L extends Dumling.Language, P>(params: {
	readonly profile: LanguageSegmentationProfile<L, P>;
	readonly sentence: EngineSentence;
	readonly prePass: PrePassResult;
	readonly plan: Step2bPlan<P>;
	readonly answers: Answers;
	readonly siblings: ReadonlyMap<number, readonly number[]>;
	readonly articleOfNoun: Map<number, number>;
	readonly st: AssemblyState;
}): void {
	const {
		profile,
		sentence,
		prePass,
		plan,
		answers,
		siblings,
		articleOfNoun,
		st,
	} = params;

	for (const cand of prePass.candidates) {
		if (cand.relation !== "locution") continue;
		if (cand.members.some((id) => !st.isOpen(id))) continue;

		const litQid = plan.locutionLiteralChecks.get(cand.key);
		if (
			litQid &&
			sumShares(choiceProbs(answers, litQid), "literal", "none") >= 0.5
		) {
			continue;
		}
		const noulInfo = plan.auditQuestionOf.get(cand.key);
		if (
			noulInfo?.kind === "noul" &&
			(noulVal(answers, noulInfo.qid) ?? 0) < 0.5
		) {
			continue;
		}

		const checks = plan.locutionMemberChecks.get(cand.key);
		const keptMembers =
			checks && checks.length >= 2
				? evaluateLocutionChecks({
						profile,
						sentence,
						cand,
						checks,
						answers,
						articleOfNoun,
						edges: st.edges,
					})
				: [...cand.members];
		if (!keptMembers || keptMembers.length < 2) continue;

		addEdgesFromFirst(st.edges, keptMembers);
		addAllIds(st.locutionPieces, keptMembers);
		profile.absorbLocutionNeighbors?.({
			sentence,
			keptMembers,
			siblings,
			articleOfNoun,
			isOpen: st.isOpen,
			edges: st.edges,
			locutionPieces: st.locutionPieces,
		});
	}
}

export function absorbBinomials<L extends Dumling.Language, P>(
	profile: LanguageSegmentationProfile<L, P>,
	sentence: EngineSentence,
	partition: readonly (readonly number[])[],
	familyOf: (group: readonly number[]) => "Lexeme" | "Locution" | "Saying",
	st: AssemblyState,
): readonly (readonly number[])[] {
	const binomialWords = profile.binomialWords;
	if (!binomialWords || binomialWords.size === 0) return partition;
	const grpOf = pieceGroupMap(partition);
	const beside = (aSeg: number, bSeg: number) =>
		sentence.segments
			.slice(aSeg + 1, bSeg)
			.every((seg) => seg.kind === "Whitespace");
	let added = false;
	for (const piece of sentence.pieces) {
		if (
			!binomialWords.has(profile.lowerWord(piece)) ||
			!st.isOpen(piece.id)
		) {
			continue;
		}
		const left = sentence.pieces[piece.id - 2];
		const right = sentence.pieces[piece.id];
		if (!left || !right) continue;
		const lg = grpOf.get(left.id);
		if (
			lg &&
			lg === grpOf.get(right.id) &&
			lg !== grpOf.get(piece.id) &&
			familyOf(lg) === "Locution" &&
			beside(left.segment, piece.segment) &&
			beside(piece.segment, right.segment)
		) {
			st.edges.push([left.id, piece.id]);
			st.locutionPieces.add(piece.id);
			added = true;
		}
	}
	return added
		? partitionOf(
				sentence.pieces.map((p) => p.id),
				st.edges,
			)
		: partition;
}

function isContiguousWordGroup(
	sentence: EngineSentence,
	group: readonly number[],
): boolean {
	const segs = group
		.map((id) => sentence.pieces[id - 1]?.segment ?? 0)
		.sort((a, b) => a - b);
	const firstSeg = segs[0];
	const lastSeg = segs[segs.length - 1];
	if (firstSeg === undefined || lastSeg === undefined) return false;
	return sentence.segments
		.slice(firstSeg, lastSeg + 1)
		.every((s) => s.kind !== "Whitespace" && s.kind !== "Punctuation");
}

export function makeFamilyOf<L extends Dumling.Language, P>(
	profile: LanguageSegmentationProfile<L, P>,
	sentence: EngineSentence,
	st: AssemblyState,
): (group: readonly number[]) => "Lexeme" | "Locution" | "Saying" {
	return (group) => {
		if (group.length === 1) return "Lexeme";
		if (group.some((id) => st.sayingPieces.has(id))) return "Saying";
		if (
			profile.contiguousWordIsLexeme &&
			isContiguousWordGroup(sentence, group)
		) {
			return "Lexeme";
		}
		return group.some((id) => st.locutionPieces.has(id))
			? "Locution"
			: "Lexeme";
	};
}

export function buildExtraRoutePlan<L extends Dumling.Language, P>(params: {
	readonly profile: LanguageSegmentationProfile<L, P>;
	readonly sentence: EngineSentence;
	readonly partition: readonly (readonly number[])[];
	readonly familyOf: (
		group: readonly number[],
	) => "Lexeme" | "Locution" | "Saying";
	readonly plan: Step2bPlan<P>;
	readonly answers: Answers;
	readonly st: AssemblyState;
	readonly routeExtras: DeterministicRouteExtras;
}): { readonly extraQuestions: QuestionMap; readonly extraPlanState: P } {
	const {
		profile,
		sentence,
		partition,
		familyOf,
		plan,
		answers,
		st,
		routeExtras,
	} = params;
	const extraQuestions: QuestionMap = {};
	const extraPlanState = profile.createPlanState(sentence);
	for (const group of partition) {
		const fam = familyOf(group);
		if (
			profile.deterministicRoute(
				sentence,
				group,
				fam,
				st.fixedRoutes,
				routeExtras,
			) !== undefined
		) {
			continue;
		}
		if (plan.askedRouteGroups.has(groupKey(group))) {
			if (group.length === 1) continue;
			const rAns = answers[`r_${group.join("_")}`];
			if (
				rAns?.type === "choice" &&
				Object.keys(rAns.probabilities).some((k) =>
					k.startsWith(`${fam}/`),
				)
			) {
				continue;
			}
		}
		addRouteQuestionForGroup({
			profile,
			sentence,
			spec: {
				group,
				family: fam === "Locution" ? "Locution" : "Lexeme",
			},
			questions: extraQuestions,
			planState: extraPlanState,
		});
	}
	return { extraQuestions, extraPlanState };
}

export function makeRouteResolver<L extends Dumling.Language, P>(params: {
	readonly profile: LanguageSegmentationProfile<L, P>;
	readonly sentence: EngineSentence;
	readonly familyOf: (
		group: readonly number[],
	) => "Lexeme" | "Locution" | "Saying";
	readonly st: AssemblyState;
	readonly routeExtras: DeterministicRouteExtras;
	readonly mergedAnswers: Answers;
	readonly mergedPlanState: P;
}): (group: readonly number[]) => string {
	const {
		profile,
		sentence,
		familyOf,
		st,
		routeExtras,
		mergedAnswers,
		mergedPlanState,
	} = params;
	return (group) => {
		const fam = familyOf(group);
		const det = profile.deterministicRoute(
			sentence,
			group,
			fam,
			st.fixedRoutes,
			routeExtras,
		);
		if (det !== undefined) return det;

		if (group.length === 1) {
			const id = group[0];
			const piece =
				id !== undefined ? sentence.pieces[id - 1] : undefined;
			if (!piece) return "Unresolved";
			return profile.singletonRoutes.resolveRoute({
				sentence,
				piece,
				answers: mergedAnswers,
				planState: mergedPlanState,
			});
		}

		const rAns = mergedAnswers[`r_${group.join("_")}`];
		if (rAns?.type !== "choice") return "Unresolved";

		const override = profile.overrideMultiPieceRoute?.({
			sentence,
			group,
			family: fam,
			verbComplexPieces: st.verbComplexPieces,
			probabilities: rAns.probabilities,
		});
		if (override !== undefined) return override;

		const allowed = new Set(
			profile.routeKeys(
				fam === "Locution" ? "locution-only" : "lexeme-multi",
			),
		);
		const restricted = Object.fromEntries(
			Object.entries(rAns.probabilities).filter(([k]) => allowed.has(k)),
		);
		const best = argmax(restricted);
		if (best && profile.isValidRouteKey(best.key)) return best.key;
		return profile.isValidRouteKey(rAns.choice)
			? rAns.choice
			: "Unresolved";
	};
}

export function mergeAdjacentInterjections<
	L extends Dumling.Language,
	P,
>(params: {
	readonly profile: LanguageSegmentationProfile<L, P>;
	readonly sentence: EngineSentence;
	readonly allIds: readonly number[];
	readonly partition: readonly (readonly number[])[];
	readonly routeForGroup: (group: readonly number[]) => string;
}): {
	readonly finalPartition: readonly (readonly number[])[];
	readonly mergedIntjKeys: Set<string>;
} {
	const { profile, sentence, allIds, partition, routeForGroup } = params;
	const mergedIntjKeys = new Set<string>();
	if (!profile.mergeAdjacentInterjections) {
		return { finalPartition: partition, mergedIntjKeys };
	}

	const routeCache = new Map<string, string>();
	const cachedRoute = (g: readonly number[]) => {
		const k = groupKey(g);
		const cached = routeCache.get(k);
		if (cached !== undefined) return cached;
		const r = routeForGroup(g);
		routeCache.set(k, r);
		return r;
	};
	const grpOf = pieceGroupMap(partition);
	const intjLinks: [number, number][] = [];
	for (const piece of sentence.pieces.slice(1)) {
		const prev = sentence.pieces[piece.id - 2];
		if (!prev) continue;
		const gPrev = grpOf.get(prev.id);
		const gCur = grpOf.get(piece.id);
		if (!gPrev || !gCur || gPrev.length !== 1 || gCur.length !== 1) {
			continue;
		}
		const between = sentence.segments.slice(
			prev.segment + 1,
			piece.segment,
		);
		if (
			between.length > 0 &&
			between.every((s) => s.kind === "Whitespace") &&
			cachedRoute(gPrev) === "Lexeme/INTJ" &&
			cachedRoute(gCur) === "Lexeme/INTJ" &&
			!(profile.keepAdjacentInterjectionsApart?.(prev, piece) ?? false)
		) {
			intjLinks.push([prev.id, piece.id]);
		}
	}
	if (intjLinks.length === 0) {
		return { finalPartition: partition, mergedIntjKeys };
	}

	const finalPartition = partitionOf(allIds, [
		...partition.flatMap((g) => {
			const head = g[0];
			return head === undefined
				? []
				: g.slice(1).map((id) => [head, id] as const);
		}),
		...intjLinks,
	]);
	for (const g of finalPartition) {
		if (intjLinks.some(([a]) => g.includes(a))) {
			mergedIntjKeys.add(groupKey(g));
		}
	}
	return { finalPartition, mergedIntjKeys };
}

export function buildFinalEngineUnits<L extends Dumling.Language, P>(params: {
	readonly profile: LanguageSegmentationProfile<L, P>;
	readonly sentence: EngineSentence;
	readonly finalPartition: readonly (readonly number[])[];
	readonly mergedIntjKeys: ReadonlySet<string>;
	readonly routeForGroup: (group: readonly number[]) => string;
	readonly mergedAnswers: Answers;
	readonly mergedPlanState: P;
}): EngineUnit<L>[] {
	const {
		profile,
		sentence,
		finalPartition,
		mergedIntjKeys,
		routeForGroup,
		mergedAnswers,
		mergedPlanState,
	} = params;
	const units: EngineUnit<L>[] = finalPartition.map((group) => {
		const routeKey = mergedIntjKeys.has(groupKey(group))
			? "Locution/INTJ"
			: routeForGroup(group);
		const route = profile.routeObject(routeKey);
		const segments = group
			.map((id) => sentence.pieces[id - 1]?.segment ?? 0)
			.sort((a, b) => a - b);
		const onlyId = group.length === 1 ? group[0] : undefined;
		const onlyPiece =
			onlyId !== undefined ? sentence.pieces[onlyId - 1] : undefined;
		const identity = onlyPiece
			? profile.singletonRoutes.identityOf({
					sentence,
					piece: onlyPiece,
					answers: mergedAnswers,
					routeKey,
					planState: mergedPlanState,
				})
			: undefined;
		return {
			segments,
			route,
			...(identity ? { identity } : {}),
		};
	});
	units.sort((a, b) => (a.segments[0] ?? 0) - (b.segments[0] ?? 0));
	return units;
}
