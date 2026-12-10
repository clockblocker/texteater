/**
 * Speculative route planning and primary-role indexing for Step 2b
 * (`audit-rescue-route`) of the unified `segment.inUnits` engine.
 */
import type * as Dumling from "dumling/types";
import { groupKey, pairKey, partitionOf } from "../partition.js";
import type {
	LanguageSegmentationProfile,
	PrePassRoleSets,
} from "./profile.js";
import {
	type AuditQuestionKind,
	addAllIds,
	addEdgesFromFirst,
	type EngineSentence,
	type NormalizedCandidate,
	type PrePassResult,
	type QuestionMap,
	type RescueChoiceSpec,
	type RescuePairSpec,
	type SpeculativeRouteSpec,
	STRUCTURAL_RELATIONS,
} from "./types.js";

export type AuditPlanChecks = {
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
};

type MutableRoleSets = {
	readonly article: Set<number>;
	readonly reflexive: Set<number>;
	readonly expletive: Set<number>;
	readonly particle: Set<number>;
	readonly prep: Set<number>;
	readonly aux: Set<number>;
	readonly inAny: Set<number>;
	readonly pairKeys: Set<string>;
};

function recordCandidatePrimaryRole(
	cand: NormalizedCandidate,
	roles: MutableRoleSets,
): void {
	for (const id of cand.members) roles.inAny.add(id);
	if (cand.members.length === 2) {
		const [a, b] = cand.members;
		if (a !== undefined && b !== undefined)
			roles.pairKeys.add(pairKey(a, b));
	}
	if (cand.dependent === null) return;
	const dep = cand.dependent;
	if (cand.relation === "article-head") roles.article.add(dep);
	else if (cand.relation === "lexical-reflexive") roles.reflexive.add(dep);
	else if (cand.relation === "expletive") roles.expletive.add(dep);
	else if (cand.relation === "governed-prep") roles.prep.add(dep);
	else if (cand.relation === "verbal-complex") {
		const isParticle =
			cand.verbSubkind === "separable-particle" ||
			cand.verbSubkind === "phrasal-particle";
		(isParticle ? roles.particle : roles.aux).add(dep);
	}
}

export function collectPrimaryRoleSets(
	prePass: PrePassResult,
): PrePassRoleSets {
	const roles: MutableRoleSets = {
		article: new Set(),
		reflexive: new Set(),
		expletive: new Set(),
		particle: new Set(),
		prep: new Set(),
		aux: new Set(),
		inAny: new Set(),
		pairKeys: new Set(),
	};
	for (const u of prePass.forcedUnits) {
		for (const id of u.members) {
			roles.inAny.add(id);
			if (u.verbalRole === "aux") roles.aux.add(id);
			if (u.verbalRole === "particle") roles.particle.add(id);
		}
	}
	for (const cand of prePass.candidates) {
		if (cand.origin === "primary") {
			recordCandidatePrimaryRole(cand, roles);
		}
	}
	return roles;
}

type QueueSpecGroupFn = (
	group: readonly number[],
	family: "Lexeme" | "Locution",
	narrowedKeys?: readonly string[],
) => void;

const SPEC_LOCUTION_RELATIONS = new Set<string>([
	"locution",
	"correlator",
	"circumposition",
]);
const SPEC_VERB_RELATIONS = new Set<string>([
	"verbal-complex",
	"lexical-reflexive",
	"expletive",
]);

function buildSpeculativePartition(params: {
	readonly allIds: readonly number[];
	readonly forcedUnits: PrePassResult["forcedUnits"];
	readonly cands: readonly NormalizedCandidate[];
	readonly queueSpecGroup: QueueSpecGroupFn;
}): void {
	const { allIds, forcedUnits, cands, queueSpecGroup } = params;
	const edges: [number, number][] = [];
	const locPieces = new Set<number>();
	const verbPieces = new Set<number>();
	const artPieces = new Set<number>();
	const govPieces = new Set<number>();

	for (const u of forcedUnits) {
		addEdgesFromFirst(edges, u.members);
		if (u.family === "Locution") addAllIds(locPieces, u.members);
	}
	for (const c of cands) {
		addEdgesFromFirst(edges, c.members);
		if (SPEC_LOCUTION_RELATIONS.has(c.relation)) {
			addAllIds(locPieces, c.members);
		} else if (SPEC_VERB_RELATIONS.has(c.relation)) {
			addAllIds(verbPieces, c.members);
		} else if (c.relation === "article-head") {
			addAllIds(artPieces, c.members);
		} else if (c.relation === "governed-prep") {
			addAllIds(govPieces, c.members);
		}
	}

	for (const group of partitionOf(allIds, edges)) {
		if (group.length < 2) continue;
		if (group.some((id) => locPieces.has(id))) {
			queueSpecGroup(group, "Locution");
		} else if (group.some((id) => verbPieces.has(id))) {
			// Routed deterministically as Lexeme/VERB at assembly time.
		} else if (
			group.length === 2 &&
			group.every((id) => artPieces.has(id))
		) {
			queueSpecGroup(group, "Lexeme", [
				"Lexeme/NOUN",
				"Lexeme/PROPN",
				"Lexeme/ADJ",
			]);
		} else if (group.some((id) => govPieces.has(id))) {
			queueSpecGroup(group, "Lexeme", [
				"Lexeme/VERB",
				"Lexeme/ADJ",
				"Lexeme/NOUN",
				"Lexeme/INTJ",
			]);
		} else {
			queueSpecGroup(group, "Lexeme");
		}
	}
}

function makeQueueSpecGroup<L extends Dumling.Language, P>(
	profile: LanguageSegmentationProfile<L, P>,
	sentence: EngineSentence,
	fixedPreview: ReadonlyMap<string, string>,
	askedRouteGroups: Map<string, SpeculativeRouteSpec>,
): QueueSpecGroupFn {
	return (group, family, narrowedKeys) => {
		const sorted = [...new Set(group)].sort((a, b) => a - b);
		if (sorted.length === 0) return;
		if (
			profile.deterministicRoute(
				sentence,
				sorted,
				family,
				fixedPreview,
			) !== undefined
		) {
			return;
		}
		const key = groupKey(sorted);
		const existing = askedRouteGroups.get(key);
		if (!existing) {
			askedRouteGroups.set(key, {
				group: sorted,
				family,
				...(narrowedKeys ? { narrowedKeys } : {}),
			});
		} else if (existing.family !== family && sorted.length > 1) {
			askedRouteGroups.set(key, {
				group: sorted,
				family: existing.family,
				narrowedKeys: profile.routeKeys("all"),
			});
		}
	};
}

function queuePrimarySpecAlternatives(params: {
	readonly allIds: readonly number[];
	readonly forcedUnits: PrePassResult["forcedUnits"];
	readonly primaryCands: readonly NormalizedCandidate[];
	readonly audit: AuditPlanChecks;
	readonly queueSpecGroup: QueueSpecGroupFn;
}): void {
	const { allIds, forcedUnits, primaryCands, audit, queueSpecGroup } = params;
	for (const c of primaryCands) {
		if (
			audit.auditQuestionOf.has(c.key) ||
			audit.locutionMemberChecks.has(c.key) ||
			audit.locutionLiteralChecks.has(c.key)
		) {
			buildSpeculativePartition({
				allIds,
				forcedUnits,
				cands: primaryCands.filter((other) => other.key !== c.key),
				queueSpecGroup,
			});
		}
		if (
			c.relation === "locution" &&
			c.subMembers &&
			c.subMembers.length >= 3
		) {
			for (const chunk of c.subMembers) {
				const rem = c.members.filter((id) => !chunk.includes(id));
				if (rem.length >= 2) queueSpecGroup(rem, "Locution");
				if (chunk.length >= 2) queueSpecGroup(chunk, "Lexeme");
			}
		}
	}
}

function isParticleSubkind(
	subkind: NormalizedCandidate["verbSubkind"],
): boolean {
	return subkind === "separable-particle" || subkind === "phrasal-particle";
}

function choiceTargetIds(
	questions: QuestionMap | undefined,
	qid: string,
): number[] {
	const q = questions?.[qid];
	if (q?.type !== "choice") return [];
	const ids: number[] = [];
	for (const key of Object.keys(q.criteria)) {
		if (!key.startsWith("p")) continue;
		const id = Number(key.slice(1));
		if (Number.isInteger(id)) ids.push(id);
	}
	return ids;
}

function bumpCount(map: Map<number, number>, id: number): void {
	map.set(id, (map.get(id) ?? 0) + 1);
}

type ContentionCounts = {
	readonly artDep: Map<number, number>;
	readonly artHead: Map<number, number>;
	readonly auxDep: Map<number, number>;
	readonly particleHead: Map<number, number>;
	readonly anyArticle: Set<number>;
};

function collectEarlierStagePieces(
	prePass: PrePassResult,
	rescuePairs: readonly RescuePairSpec[],
	guaranteed: Set<number>,
): Set<number> {
	const sayingIds = new Set<number>();
	const earlierClaimed = new Set<number>();
	for (const c of prePass.candidates) {
		if (c.relation === "saying") {
			addAllIds(sayingIds, c.members);
			addAllIds(earlierClaimed, c.members);
		} else if (STRUCTURAL_RELATIONS.has(c.relation)) {
			addAllIds(earlierClaimed, c.members);
		}
	}
	for (const rp of rescuePairs) {
		if (rp.kind !== "prefix-article") addAllIds(earlierClaimed, rp.members);
	}
	for (const u of prePass.forcedUnits) {
		addAllIds(earlierClaimed, u.members);
		if (u.members.length >= 2 && !u.members.some((id) => sayingIds.has(id)))
			addAllIds(guaranteed, u.members);
	}
	return earlierClaimed;
}

function collectCandidateContention(
	candidates: readonly NormalizedCandidate[],
	counts: ContentionCounts,
): void {
	for (const c of candidates) {
		if (c.dependent === null || c.head === null) continue;
		if (c.relation === "article-head") {
			bumpCount(counts.artDep, c.dependent);
			bumpCount(counts.artHead, c.head);
			counts.anyArticle.add(c.dependent);
			counts.anyArticle.add(c.head);
		} else if (c.relation === "verbal-complex") {
			if (isParticleSubkind(c.verbSubkind)) {
				bumpCount(counts.particleHead, c.head);
			} else {
				bumpCount(counts.auxDep, c.dependent);
			}
		}
	}
}

function collectRescueContention(
	rescueChoices: readonly RescueChoiceSpec[],
	rescuePairs: readonly RescuePairSpec[],
	questions: QuestionMap | undefined,
	counts: ContentionCounts,
): void {
	for (const rp of rescuePairs) {
		if (rp.kind !== "prefix-article") continue;
		const [art, noun] = rp.members;
		if (art !== undefined) {
			bumpCount(counts.artDep, art);
			counts.anyArticle.add(art);
		}
		if (noun !== undefined) {
			bumpCount(counts.artHead, noun);
			counts.anyArticle.add(noun);
		}
	}
	for (const rc of rescueChoices) {
		const targets = choiceTargetIds(questions, rc.id);
		if (rc.kind === "article") {
			bumpCount(counts.artDep, rc.piece);
			counts.anyArticle.add(rc.piece);
			for (const t of targets) {
				bumpCount(counts.artHead, t);
				counts.anyArticle.add(t);
			}
		} else if (rc.kind === "auxiliary") {
			bumpCount(counts.auxDep, rc.piece);
		} else if (rc.kind === "particle") {
			for (const t of targets) bumpCount(counts.particleHead, t);
		}
	}
}

function isGuaranteedPrimaryMerge(
	c: NormalizedCandidate,
	audit: AuditPlanChecks,
	earlierClaimed: ReadonlySet<number>,
	counts: ContentionCounts,
): boolean {
	if (
		c.origin !== "primary" ||
		c.dependent === null ||
		c.head === null ||
		audit.auditQuestionOf.has(c.key)
	) {
		return false;
	}
	const { dependent: dep, head } = c;
	if (earlierClaimed.has(dep) || earlierClaimed.has(head)) return false;
	if (c.relation === "article-head") {
		return counts.artDep.get(dep) === 1 && counts.artHead.get(head) === 1;
	}
	if (c.relation === "verbal-complex") {
		if (counts.anyArticle.has(dep) || counts.anyArticle.has(head)) {
			return false;
		}
		return isParticleSubkind(c.verbSubkind)
			? counts.particleHead.get(head) === 1
			: counts.auxDep.get(dep) === 1;
	}
	return false;
}

/**
 * Pieces that Step 3 assembly is statically guaranteed to merge into a
 * multi-piece unit regardless of jev answers, so speculative singleton
 * questions (`r_<id>`, `id_<id>`, `ta_<id>`) would never be read.
 */
function guaranteedNonSingletonPieces(params: {
	readonly prePass: PrePassResult;
	readonly audit: AuditPlanChecks;
	readonly rescueChoices: readonly RescueChoiceSpec[];
	readonly rescuePairs: readonly RescuePairSpec[];
	readonly questions?: QuestionMap;
}): Set<number> {
	const { prePass, audit, rescueChoices, rescuePairs, questions } = params;
	const guaranteed = new Set<number>();
	const earlierClaimed = collectEarlierStagePieces(
		prePass,
		rescuePairs,
		guaranteed,
	);
	const counts: ContentionCounts = {
		artDep: new Map(),
		artHead: new Map(),
		auxDep: new Map(),
		particleHead: new Map(),
		anyArticle: new Set(),
	};
	collectCandidateContention(prePass.candidates, counts);
	collectRescueContention(rescueChoices, rescuePairs, questions, counts);
	for (const c of prePass.candidates) {
		if (
			isGuaranteedPrimaryMerge(c, audit, earlierClaimed, counts) &&
			c.dependent !== null &&
			c.head !== null
		) {
			guaranteed.add(c.dependent);
			guaranteed.add(c.head);
		}
	}
	return guaranteed;
}

export function queueSpeculativeRoutes<L extends Dumling.Language, P>(params: {
	readonly profile: LanguageSegmentationProfile<L, P>;
	readonly sentence: EngineSentence;
	readonly prePass: PrePassResult;
	readonly audit: AuditPlanChecks;
	readonly rescueChoices?: readonly RescueChoiceSpec[];
	readonly rescuePairs: readonly RescuePairSpec[];
	readonly questions?: QuestionMap;
	readonly askedRouteGroups: Map<string, SpeculativeRouteSpec>;
}): void {
	const {
		profile,
		sentence,
		prePass,
		audit,
		rescueChoices = [],
		rescuePairs,
		questions,
		askedRouteGroups,
	} = params;
	const fixedPreview = new Map<string, string>();
	for (const u of prePass.forcedUnits) {
		if (u.fixedRoute) fixedPreview.set(groupKey(u.members), u.fixedRoute);
	}
	const queueSpecGroup = makeQueueSpecGroup(
		profile,
		sentence,
		fixedPreview,
		askedRouteGroups,
	);

	const skipSingletons = guaranteedNonSingletonPieces({
		prePass,
		audit,
		rescueChoices,
		rescuePairs,
		...(questions ? { questions } : {}),
	});
	for (const piece of sentence.pieces) {
		if (!skipSingletons.has(piece.id)) {
			queueSpecGroup([piece.id], "Lexeme");
		}
	}
	for (const u of prePass.forcedUnits) {
		if (!u.fixedRoute && u.members.length >= 2) {
			queueSpecGroup(u.members, u.family, u.narrowedRouteKeys);
		}
	}

	const allIds = sentence.pieces.map((p) => p.id);
	const primaryCands = prePass.candidates.filter(
		(c) => c.origin === "primary" && c.relation !== "saying",
	);
	buildSpeculativePartition({
		allIds,
		forcedUnits: prePass.forcedUnits,
		cands: primaryCands,
		queueSpecGroup,
	});
	queuePrimarySpecAlternatives({
		allIds,
		forcedUnits: prePass.forcedUnits,
		primaryCands,
		audit,
		queueSpecGroup,
	});

	for (const b of prePass.candidates) {
		if (b.origin === "borderline" && b.relation !== "saying") {
			buildSpeculativePartition({
				allIds,
				forcedUnits: prePass.forcedUnits,
				cands: [...primaryCands, b],
				queueSpecGroup,
			});
		}
	}
	for (const rp of rescuePairs) {
		if (rp.kind === "prefix-article") {
			queueSpecGroup(rp.members, "Lexeme", [
				"Lexeme/NOUN",
				"Lexeme/ADJ",
				"Lexeme/PROPN",
			]);
		} else if (rp.kind === "locution-pair") {
			queueSpecGroup(rp.members, "Locution");
		}
	}
}
