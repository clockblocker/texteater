/**
 * Step 2a of the unified `segment.inUnits` engine: deterministic hard-rule
 * pre-pass (zero model calls). Builds syntactic clause assignments, forced
 * closed units, expands saying endpoints & locution subMembers, decomposes
 * 3+-piece verbal complexes into atomic satellites, trims circumpositions to
 * their two anchors, and vetoes hard exclusions via the language profile.
 */
import type * as Dumling from "dumling/types";
import { groupKey, pairKey, partitionOf } from "../partition.js";
import type {
	ClauseSpan,
	ProposalItem,
	ProposalRelation,
	SyntacticProposal,
	VerbSubkind,
} from "../proposer.js";
import type { LanguageSegmentationProfile } from "./profile.js";
import {
	type CandidateOrigin,
	computeBracketClauses,
	type EngineSentence,
	fusedSiblingsOf,
	type NormalizedCandidate,
	type PrePassResult,
} from "./types.js";

function computeProposerClauses(
	sentence: EngineSentence,
	clauses: readonly ClauseSpan[],
): Map<number, number> {
	const map = new Map<number, number>(
		sentence.pieces.map((p) => [p.id, p.clause]),
	);
	if (clauses.length === 0) return map;
	const sorted = [...clauses].sort(
		(a, b) => b.end - b.start - (a.end - a.start) || a.start - b.start,
	);
	sorted.forEach((span, idx) => {
		const cid = 1000 + idx;
		for (let id = span.start; id <= span.end; id++) {
			if (id >= 1 && id <= sentence.pieces.length) {
				map.set(id, cid);
			}
		}
	});
	return map;
}

function inferSubMembers<L extends Dumling.Language, P>(
	profile: LanguageSegmentationProfile<L, P>,
	sentence: EngineSentence,
	members: readonly number[],
): number[][] {
	const siblings = fusedSiblingsOf(sentence);
	const memberSet = new Set(members);
	const edges: [number, number][] = [];
	for (const id of members) {
		for (const sib of siblings.get(id) ?? []) {
			if (memberSet.has(sib)) edges.push([id, sib]);
		}
	}
	for (let i = 0; i < members.length - 1; i++) {
		const a = members[i];
		const b = members[i + 1];
		if (a === undefined || b === undefined || b !== a + 1) continue;
		const pa = sentence.pieces[a - 1];
		const pb = sentence.pieces[b - 1];
		if (!pa || !pb) continue;
		if (
			profile.isArticle(pa) ||
			(profile.isInfinitiveMarkerPair?.(pa, pb) ?? false)
		) {
			edges.push([a, b]);
		}
	}
	const parts = partitionOf(members, edges).map((g) => [...g]);
	return parts.length >= 2 ? parts : members.map((id) => [id]);
}

function coalesceAdjacentSubChunks<L extends Dumling.Language, P>(
	profile: LanguageSegmentationProfile<L, P>,
	sentence: EngineSentence,
	chunks: number[][],
): number[][] {
	const merged: number[][] = [];
	for (let i = 0; i < chunks.length; i++) {
		const cur = chunks[i];
		const next = chunks[i + 1];
		if (cur?.length === 1 && next?.length === 1) {
			const a = cur[0];
			const b = next[0];
			if (a !== undefined && b !== undefined && b === a + 1) {
				const pa = sentence.pieces[a - 1];
				const pb = sentence.pieces[b - 1];
				if (
					pa &&
					pb &&
					((profile.isDetLike(pa) && profile.isNounLike(pb)) ||
						(profile.isInfinitiveMarkerPair?.(pa, pb) ?? false))
				) {
					merged.push([a, b]);
					i++;
					continue;
				}
			}
		}
		if (cur) merged.push(cur);
	}
	return merged;
}

function normalizeSubMembers<L extends Dumling.Language, P>(
	profile: LanguageSegmentationProfile<L, P>,
	sentence: EngineSentence,
	members: readonly number[],
	rawSub: readonly (readonly number[])[] | null,
): number[][] {
	if (!rawSub || rawSub.length < 2) {
		return inferSubMembers(profile, sentence, members);
	}
	const memberSet = new Set(members);
	const cleaned: number[][] = [];
	const covered = new Set<number>();
	for (const chunk of rawSub) {
		const filtered = [
			...new Set(
				chunk.filter((id) => memberSet.has(id) && !covered.has(id)),
			),
		].sort((a, b) => a - b);
		if (filtered.length > 0) {
			cleaned.push(filtered);
			for (const id of filtered) covered.add(id);
		}
	}
	for (const id of members) {
		if (!covered.has(id)) cleaned.push([id]);
	}
	cleaned.sort((a, b) => (a[0] ?? 0) - (b[0] ?? 0));
	const coalesced = coalesceAdjacentSubChunks(profile, sentence, cleaned);
	if (coalesced.length >= 2) return coalesced;
	return cleaned.length >= 2
		? cleaned
		: inferSubMembers(profile, sentence, members);
}

function isHeadFirstBinaryRelation<L extends Dumling.Language, P>(
	profile: LanguageSegmentationProfile<L, P>,
	sentence: EngineSentence,
	relation: ProposalRelation,
	m0: number,
	m1: number,
): boolean {
	if (relation === "possessive-clitic") return true;
	if (relation === "article-head") return false;
	const p0 = sentence.pieces[m0 - 1];
	const p1 = sentence.pieces[m1 - 1];
	if (!p0 || !p1) return false;
	if (relation === "governed-prep") {
		return (
			(profile.isGovernablePrep?.(sentence, p1) ?? false) &&
			!(profile.isGovernablePrep?.(sentence, p0) ?? false)
		);
	}
	if (relation === "lexical-reflexive") {
		return profile.isReflexive?.(p1) ?? false;
	}
	if (relation === "expletive") return profile.isExpletive?.(p1) ?? false;
	return false;
}

function resolveBinaryHeadDep<L extends Dumling.Language, P>(
	profile: LanguageSegmentationProfile<L, P>,
	sentence: EngineSentence,
	relation: ProposalRelation,
	members: readonly number[],
	rawHead: number | null,
	rawDep: number | null,
): { head: number | null; dep: number | null } {
	const head = rawHead !== null && members.includes(rawHead) ? rawHead : null;
	const dep =
		rawDep !== null && members.includes(rawDep) && rawDep !== head
			? rawDep
			: null;
	if (members.length !== 2) return { head, dep };
	const [m0, m1] = members;
	if (m0 === undefined || m1 === undefined) return { head, dep };
	if (head === null && dep !== null) {
		return { head: dep === m0 ? m1 : m0, dep };
	}
	if (dep === null && head !== null) {
		return { head, dep: head === m0 ? m1 : m0 };
	}
	if (head !== null && dep !== null) return { head, dep };
	return isHeadFirstBinaryRelation(profile, sentence, relation, m0, m1)
		? { head: m0, dep: m1 }
		: { dep: m0, head: m1 };
}

function expandSayingEndpoints(
	sentence: EngineSentence,
	validMembers: readonly number[],
): readonly number[] {
	if (validMembers.length !== 2) return validMembers;
	const start = validMembers[0];
	const end = validMembers[1];
	if (start === undefined || end === undefined || end - start <= 1) {
		return validMembers;
	}
	const startSpan = sentence.pieces[start - 1]?.span;
	const endSpan = sentence.pieces[end - 1]?.span;
	const expanded: number[] = [];
	for (let id = start; id <= end; id++) {
		if (
			startSpan === endSpan &&
			startSpan !== undefined &&
			sentence.pieces[id - 1]?.span !== startSpan
		) {
			continue;
		}
		expanded.push(id);
	}
	return expanded.length >= 2 ? expanded : validMembers;
}

function unionLocutionSubMembers(
	rawProposal: SyntacticProposal,
	validMembers: readonly number[],
	subMembers: readonly (readonly number[])[],
	maxId: number,
): readonly number[] {
	const claimedBySeparateNp = new Set<number>();
	for (const other of rawProposal.proposals) {
		if (other.relation !== "article-head" && other.relation !== "name") {
			continue;
		}
		for (const id of other.members) {
			if (!validMembers.includes(id)) claimedBySeparateNp.add(id);
		}
	}
	const minM = validMembers[0];
	const maxM = validMembers[validMembers.length - 1];
	if (minM === undefined || maxM === undefined) return validMembers;
	const merged = new Set(validMembers);
	for (const chunk of subMembers) {
		for (const id of chunk) {
			if (
				id >= minM &&
				id <= maxM &&
				id >= 1 &&
				id <= maxId &&
				!claimedBySeparateNp.has(id)
			) {
				merged.add(id);
			}
		}
	}
	return [...merged].sort((a, b) => a - b);
}

function pickMainVerb<L extends Dumling.Language, P>(
	profile: LanguageSegmentationProfile<L, P>,
	sentence: EngineSentence,
	ids: readonly number[],
): number {
	for (let i = ids.length - 1; i >= 0; i--) {
		const id = ids[i];
		if (id === undefined) continue;
		const piece = sentence.pieces[id - 1];
		if (piece && !(profile.isNonMainVerbSatellite?.(piece) ?? false)) {
			return id;
		}
	}
	return ids[ids.length - 1] ?? ids[0] ?? 1;
}

type AtomicContext<L extends Dumling.Language, P> = {
	readonly profile: LanguageSegmentationProfile<L, P>;
	readonly sentence: EngineSentence;
	readonly clauseOf: ReadonlyMap<number, number>;
	readonly forcedUnits: readonly PrePassResult["forcedUnits"][number][];
	readonly forcedLockedPieces: ReadonlySet<number>;
	readonly forbidPairs: ReadonlySet<string>;
	readonly addCandidate: (cand: NormalizedCandidate) => void;
};

function isBlockedByLocksOrSpan<L extends Dumling.Language, P>(
	ctx: AtomicContext<L, P>,
	relation: ProposalRelation,
	members: readonly number[],
): boolean {
	if (
		relation !== "saying" &&
		members.some((id) => ctx.forcedLockedPieces.has(id))
	) {
		const key = groupKey(members);
		const exactForced = ctx.forcedUnits.some(
			(u) => groupKey(u.members) === key,
		);
		if (!exactForced) return true;
	}
	if (members.length === 2) {
		const [a, b] = members;
		if (
			a !== undefined &&
			b !== undefined &&
			ctx.forbidPairs.has(pairKey(a, b))
		) {
			return true;
		}
	}
	if (
		ctx.profile.enforceSameSpan &&
		relation !== "saying" &&
		relation !== "correlator"
	) {
		const firstSpan = ctx.sentence.pieces[(members[0] ?? 1) - 1]?.span;
		if (
			members.some(
				(id) => ctx.sentence.pieces[id - 1]?.span !== firstSpan,
			)
		) {
			return true;
		}
	}
	return false;
}

function handleNegationCheck<L extends Dumling.Language, P>(
	ctx: AtomicContext<L, P>,
	relation: ProposalRelation,
	members: readonly number[],
): "allow" | "drop" | { readonly retry: readonly number[] } {
	const isNeg = (id: number) => {
		const piece = ctx.sentence.pieces[id - 1];
		return (
			piece !== undefined && (ctx.profile.isNegation?.(piece) ?? false)
		);
	};
	if (!members.some(isNeg)) return "allow";
	if (relation === "saying") return "allow";
	if (relation === "correlator") {
		const words = members
			.map((id) => ctx.sentence.pieces[id - 1])
			.filter((p): p is NonNullable<typeof p> => p !== undefined)
			.map((p) => ctx.profile.lowerWord(p));
		if (ctx.profile.isValidNegativeCorrelator?.(words) ?? false) {
			return "allow";
		}
		const stripped = members.filter((id) => !isNeg(id));
		return stripped.length >= 2 ? { retry: stripped } : "drop";
	}
	if (relation === "locution") {
		if (members.length !== 2) return "allow";
		const words = members
			.map((id) => ctx.sentence.pieces[id - 1])
			.filter((p): p is NonNullable<typeof p> => p !== undefined)
			.map((p) => ctx.profile.lowerWord(p));
		const allowed = ctx.profile.allowedTwoWordNegativeLocutionWords;
		return allowed && words.some((w) => allowed.has(w)) ? "allow" : "drop";
	}
	return "drop";
}

function processVerbalComplexCandidate<L extends Dumling.Language, P>(
	ctx: AtomicContext<L, P>,
	origin: CandidateOrigin,
	members: readonly number[],
	initialHead: number | null,
	initialDep: number | null,
	rawSubkind: VerbSubkind | null,
): void {
	if (members.length !== 2 || initialDep === null || initialHead === null) {
		return;
	}
	let dep = initialDep;
	let head = initialHead;
	let dp = ctx.sentence.pieces[dep - 1];
	let hp = ctx.sentence.pieces[head - 1];
	if (!dp || !hp) return;
	if (ctx.profile.shouldSwapVerbalHeadDep?.(dp, hp) ?? false) {
		[dep, head] = [head, dep];
		[dp, hp] = [hp, dp];
	}
	const sorted = [dep, head].sort((a, b) => a - b);
	if (
		ctx.profile.vetoAtomic({
			sentence: ctx.sentence,
			clauseOf: ctx.clauseOf,
			relation: "verbal-complex",
			members: sorted,
			head,
			dependent: dep,
		})
	) {
		return;
	}
	ctx.addCandidate({
		key: `verbal-complex:${pairKey(dep, head)}`,
		origin,
		relation: "verbal-complex",
		members: sorted,
		head,
		dependent: dep,
		verbSubkind: ctx.profile.inferVerbSubkind(dp, hp, rawSubkind),
		subMembers: null,
	});
}

function processAtomicCandidate<L extends Dumling.Language, P>(
	ctx: AtomicContext<L, P>,
	origin: CandidateOrigin,
	relation: ProposalRelation,
	rawMembers: readonly number[],
	rawHead: number | null,
	rawDep: number | null,
	rawSubkind: VerbSubkind | null,
	rawSubMembers: readonly (readonly number[])[] | null,
): void {
	const maxId = ctx.sentence.pieces.length;
	const members = [
		...new Set(rawMembers.filter((id) => id >= 1 && id <= maxId)),
	].sort((a, b) => a - b);
	if (members.length < 2) return;
	if (isBlockedByLocksOrSpan(ctx, relation, members)) return;

	const negVerdict = handleNegationCheck(ctx, relation, members);
	if (negVerdict === "drop") return;
	if (negVerdict !== "allow") {
		processAtomicCandidate(
			ctx,
			origin,
			relation,
			negVerdict.retry,
			null,
			null,
			null,
			null,
		);
		return;
	}

	const { head, dep } = resolveBinaryHeadDep(
		ctx.profile,
		ctx.sentence,
		relation,
		members,
		rawHead,
		rawDep,
	);

	if (relation === "verbal-complex") {
		processVerbalComplexCandidate(
			ctx,
			origin,
			members,
			head,
			dep,
			rawSubkind,
		);
		return;
	}

	if (
		ctx.profile.vetoAtomic({
			sentence: ctx.sentence,
			clauseOf: ctx.clauseOf,
			relation,
			members,
			head,
			dependent: dep,
		})
	) {
		return;
	}

	if (relation === "correlator" && ctx.profile.trimCorrelator) {
		const trimmed = ctx.profile.trimCorrelator(ctx.sentence, members);
		if (trimmed.length < 2) return;
		ctx.addCandidate({
			key: `correlator:${groupKey(trimmed)}`,
			origin,
			relation,
			members: trimmed,
			head: null,
			dependent: null,
			verbSubkind: null,
			subMembers: null,
		});
		return;
	}

	if (relation === "circumposition" && members.length > 2) {
		const first = members[0];
		const last = members[members.length - 1];
		if (first === undefined || last === undefined) return;
		const anchors = [first, last];
		ctx.addCandidate({
			key: `circumposition:${groupKey(anchors)}`,
			origin,
			relation,
			members: anchors,
			head: null,
			dependent: null,
			verbSubkind: null,
			subMembers: null,
		});
		return;
	}

	if (relation === "locution") {
		const kept = ctx.profile.filterLocutionMembers
			? ctx.profile.filterLocutionMembers(
					ctx.sentence,
					ctx.clauseOf,
					members,
				)
			: [...members];
		if (kept.length < 2) return;
		const subMembers = normalizeSubMembers(
			ctx.profile,
			ctx.sentence,
			kept,
			rawSubMembers,
		);
		ctx.addCandidate({
			key: `locution:${groupKey(kept)}`,
			origin,
			relation: "locution",
			members: kept,
			head,
			dependent: null,
			verbSubkind: null,
			subMembers,
		});
		return;
	}

	ctx.addCandidate({
		key: `${relation}:${groupKey(members)}`,
		origin,
		relation,
		members,
		head,
		dependent: dep,
		verbSubkind: rawSubkind,
		subMembers: null,
	});
}

function decomposeVerbalBundle<L extends Dumling.Language, P>(
	ctx: AtomicContext<L, P>,
	origin: CandidateOrigin,
	item: ProposalItem,
	validMembers: readonly number[],
): void {
	const mainHead =
		item.head !== null && validMembers.includes(item.head)
			? item.head
			: pickMainVerb(ctx.profile, ctx.sentence, validMembers);
	for (const id of validMembers) {
		if (id === mainHead) continue;
		const piece = ctx.sentence.pieces[id - 1];
		if (!piece) continue;
		if (ctx.profile.isReflexive?.(piece) ?? false) {
			processAtomicCandidate(
				ctx,
				origin,
				"lexical-reflexive",
				[id, mainHead],
				mainHead,
				id,
				null,
				null,
			);
		} else if (ctx.profile.isExpletive?.(piece) ?? false) {
			processAtomicCandidate(
				ctx,
				origin,
				"expletive",
				[id, mainHead],
				mainHead,
				id,
				null,
				null,
			);
		} else if (
			ctx.profile.isGovernablePrep?.(ctx.sentence, piece) ??
			false
		) {
			processAtomicCandidate(
				ctx,
				origin,
				"governed-prep",
				[id, mainHead],
				mainHead,
				id,
				null,
				null,
			);
		} else {
			processAtomicCandidate(
				ctx,
				origin,
				"verbal-complex",
				[id, mainHead],
				mainHead,
				id,
				item.verbSubkind,
				null,
			);
		}
	}
}

/** Runs Step 2a deterministic pre-pass over `rawProposal` using `profile`. */
export function runHardRulePrePass<L extends Dumling.Language, P = undefined>(
	profile: LanguageSegmentationProfile<L, P>,
	sentence: EngineSentence,
	rawProposal: SyntacticProposal,
): PrePassResult {
	const maxId = sentence.pieces.length;
	const clauseOf = computeProposerClauses(sentence, rawProposal.clauses);
	const bracketClauseOf = computeBracketClauses(sentence);

	const forced = profile.forcedClosedUnits?.(sentence, bracketClauseOf) ?? {
		units: [],
	};
	const forcedLockedPieces = new Set<number>();
	for (const unit of forced.units) {
		if (unit.lockAll) {
			for (const id of unit.members) forcedLockedPieces.add(id);
		}
	}
	const forbidPairs = new Set<string>(forced.forbidPairs ?? []);
	const forcedArticles = new Set<number>(forced.forcedArticles ?? []);

	const candidateMap = new Map<string, NormalizedCandidate>();
	const addCandidate = (cand: NormalizedCandidate) => {
		const existing = candidateMap.get(cand.key);
		if (
			!existing ||
			(existing.origin === "borderline" && cand.origin === "primary")
		) {
			candidateMap.set(cand.key, cand);
		}
	};

	const ctx: AtomicContext<L, P> = {
		profile,
		sentence,
		clauseOf,
		forcedUnits: forced.units,
		forcedLockedPieces,
		forbidPairs,
		addCandidate,
	};

	const rawItems: {
		readonly origin: CandidateOrigin;
		readonly item: ProposalItem;
	}[] = [
		...rawProposal.proposals.map((item) => ({
			origin: "primary" as const,
			item,
		})),
		...rawProposal.borderline.map((b) => ({
			origin: "borderline" as const,
			item: { ...b, verbSubkind: null },
		})),
	];

	for (const { origin, item } of rawItems) {
		const validMembers = [
			...new Set(item.members.filter((id) => id >= 1 && id <= maxId)),
		].sort((a, b) => a - b);
		if (validMembers.length < 2) continue;

		if (item.relation === "verbal-complex" && validMembers.length > 2) {
			decomposeVerbalBundle(ctx, origin, item, validMembers);
			continue;
		}

		let finalMembers: readonly number[] = validMembers;
		if (item.relation === "saying") {
			finalMembers = expandSayingEndpoints(sentence, validMembers);
		} else if (item.relation === "locution" && item.subMembers) {
			finalMembers = unionLocutionSubMembers(
				rawProposal,
				validMembers,
				item.subMembers,
				maxId,
			);
		} else if (
			item.relation === "correlator" &&
			profile.expandCorrelatorMembers
		) {
			finalMembers = profile.expandCorrelatorMembers(
				sentence,
				validMembers,
			);
		}

		processAtomicCandidate(
			ctx,
			origin,
			item.relation,
			finalMembers,
			item.head,
			item.dependent,
			item.verbSubkind,
			item.subMembers,
		);
	}

	return {
		clauseOf,
		bracketClauseOf,
		forcedUnits: forced.units,
		forcedLockedPieces,
		forbidPairs,
		forcedArticles,
		candidates: [...candidateMap.values()],
	};
}
