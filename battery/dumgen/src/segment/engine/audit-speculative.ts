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
	type RescuePairSpec,
	type SpeculativeRouteSpec,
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
				"Lexeme/PRON",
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

export function queueSpeculativeRoutes<L extends Dumling.Language, P>(params: {
	readonly profile: LanguageSegmentationProfile<L, P>;
	readonly sentence: EngineSentence;
	readonly prePass: PrePassResult;
	readonly audit: AuditPlanChecks;
	readonly rescuePairs: readonly RescuePairSpec[];
	readonly askedRouteGroups: Map<string, SpeculativeRouteSpec>;
}): void {
	const { profile, sentence, prePass, audit, rescuePairs, askedRouteGroups } =
		params;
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

	for (const piece of sentence.pieces) queueSpecGroup([piece.id], "Lexeme");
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
