/**
 * The Dutch unit stage (`segment.inUnits` for `nl`, nl/ADR-0001..0010):
 * 1. Groups `ResolvableText` segments into biggest units via one batched jev
 *    call (`nl-group`) covering articles (`de`, `het`, `'t`, `een`, `'n`),
 *    subject-expletive `het`/`'t` (including inverted `Regent het?`),
 *    auxiliaries (`hebben`, `zijn`, `worden`, `zullen`, `krijgen`, `laten`),
 *    separable verb particles (`bel … op`, `op te bellen`), lexical reflexives
 *    (`zich`, `me`, `je`, `ons`), governed prepositions (`wachten op`), split
 *    pronominal adverbs (`er … aan`), and frozen `'s` adverbials (`'s morgens`).
 * 2. Routes every unit in one batched jev call (`nl-route`), raising
 *    `InvalidModelOutput` on any out-of-vocabulary route key.
 */
import type { Question } from "@typesafe-ai/sdk";
import {
	dutchCorePrepositions,
	dutchFiniteAuxiliaries,
	dutchModalVerbs,
	dutchParticleMember,
	dutchReflexiveForms,
	dutchSeparableParticles,
	dutchSplitAdverbParts,
} from "dumcorpus/inventories";
import * as Effect from "effect/Effect";
import { InvalidModelOutput } from "../../errors.js";
import type { SentenceSegmentation } from "../../language-module.js";
import { type Ask, type AskFailure, choice, choiceOf } from "../ask.js";
import type {
	ClosedClassIdentity,
	Segment,
	Unit,
} from "../segmented-sentence.js";
import type { Degraded } from "../stage-graph.js";
import {
	dutchClosedIdentityOf,
	dutchClosedRealizationsFor,
} from "./closed-class.js";
import { dutchFrozenSAdverbNouns, dutchWordOf } from "./normalize.js";
import {
	type DutchRouteKey,
	dutchAllRoutes,
	dutchRouteCriteria,
	dutchRouteForKey,
	dutchSingletonRoutes,
	isDutchRouteKey,
} from "./routes.js";

/** Articles including gold-segment clitic spellings `'t` and `'n` (nl/ADR-0010). */
const articles = new Set(["de", "het", "'t", "een", "'n"]);

const modals = new Set(
	[...dutchModalVerbs].flatMap((verb) => {
		if (verb === "kunnen")
			return ["kunnen", "kan", "kunt", "kon", "konden"];
		if (verb === "moeten") return ["moeten", "moet", "moest", "moesten"];
		if (verb === "mogen") return ["mogen", "mag", "mocht", "mochten"];
		if (verb === "willen")
			return [
				"willen",
				"wil",
				"wilt",
				"wilde",
				"wilden",
				"wou",
				"wouden",
			];
		if (verb === "hoeven")
			return ["hoeven", "hoef", "hoeft", "hoefde", "hoefden"];
		return [verb];
	}),
);

function tokenLabel(segments: readonly Segment[], index: number): string {
	const seg = segments[index];
	if (!seg) return `#${index}`;
	return seg.surface && seg.surface !== seg.text
		? `${index}:${seg.text} (=${seg.surface})`
		: `${index}:${seg.text}`;
}

function makeUnionFind(indices: readonly number[]) {
	const parent = new Map<number, number>(indices.map((i) => [i, i]));
	const find = (x: number): number => {
		const p = parent.get(x);
		if (p === undefined || p === x) return x;
		const root = find(p);
		parent.set(x, root);
		return root;
	};
	const union = (a: number, b: number) => {
		const ra = find(a);
		const rb = find(b);
		if (ra !== rb) parent.set(rb, ra);
	};
	return { find, union };
}

type GroupQuestionSpec = {
	readonly id: string;
	readonly source: number;
	readonly targets: ReadonlyMap<string, number>;
	readonly question: Question;
};

function findFrozenSLinks(
	segments: readonly Segment[],
	resolvable: readonly number[],
	claimed: Set<number>,
): (readonly [number, number])[] {
	const links: (readonly [number, number])[] = [];
	for (let i = 0; i < resolvable.length - 1; i++) {
		const cur = resolvable[i];
		const next = resolvable[i + 1];
		if (cur === undefined || next === undefined) continue;
		const curSeg = segments[cur];
		const nextSeg = segments[next];
		if (
			curSeg &&
			nextSeg &&
			dutchWordOf(curSeg) === "'s" &&
			dutchFrozenSAdverbNouns.has(dutchWordOf(nextSeg))
		) {
			links.push([cur, next]);
			claimed.add(cur);
			claimed.add(next);
		}
	}
	return links;
}

function buildTargetChoiceSpec(
	idx: number,
	candidateIndices: readonly number[],
	questionText: string,
	describeTarget: (targetIdx: number) => string,
	noneLabel: string,
): GroupQuestionSpec | undefined {
	if (candidateIndices.length === 0) return undefined;
	const targets = new Map<string, number>();
	const criteria: Record<string, string> = {};
	for (const t of candidateIndices) {
		const key = `t${t}`;
		targets.set(key, t);
		criteria[key] = describeTarget(t);
	}
	criteria.None = noneLabel;
	return {
		id: `grp-${idx}`,
		source: idx,
		targets,
		question: choice(questionText, criteria),
	};
}

function buildTokenGroupSpec(
	segments: readonly Segment[],
	resolvable: readonly number[],
	claimed: ReadonlySet<number>,
	pos: number,
	idx: number,
	w: string,
): GroupQuestionSpec | undefined {
	if (w === "te" || w === "niet") return undefined;
	const nonFunctionTargets = () =>
		resolvable.filter((t) => {
			if (t === idx || claimed.has(t)) return false;
			const seg = segments[t];
			if (!seg) return false;
			const tw = dutchWordOf(seg);
			return tw !== "te" && tw !== "niet" && !articles.has(tw);
		});

	if (articles.has(w)) {
		const isHet = w === "het" || w === "'t";
		// Offer both preceding and following targets for `het`/`'t` so inverted weather
		// expletives (`Regent het?`) and superlative `het` (`het beste`) can group.
		const candidates = isHet
			? nonFunctionTargets()
			: resolvable.slice(pos + 1, pos + 6).filter((t) => !claimed.has(t));
		return buildTargetChoiceSpec(
			idx,
			candidates,
			`In this Dutch sentence, which word does ${tokenLabel(segments, idx)} belong to? Pick the HEAD noun/proper noun (NEVER an intervening adjective, even a superlative like 'het beste boek' → pick 'boek', or 'het oude huis' → pick 'huis'); for impersonal 'het' pick its verb (including inverted 'Regent het?'); ONLY pick a superlative adjective/adverb when NO noun follows ('dat is het beste', 'hij loopt het snelst').`,
			(t) =>
				isHet
					? `Belongs to ${tokenLabel(segments, t)} (as article of this noun, subject expletive of this impersonal/weather verb, or predicative superlative with no following noun)`
					: `Article of noun/proper noun ${tokenLabel(segments, t)}`,
			isHet
				? "Standalone pronoun `het` (not an article, not subject expletive, and not superlative `het`)"
				: "Standalone word (not an article of any following noun)",
		);
	}
	if (dutchFiniteAuxiliaries.has(w)) {
		return buildTargetChoiceSpec(
			idx,
			nonFunctionTargets(),
			`In this Dutch sentence, does auxiliary ${tokenLabel(segments, idx)} form a compound tense, passive, conditional, or causative with a main verb (participle or infinitive)? Pick the main verb, or None if it is a standalone main verb/copula.`,
			(t) =>
				`Auxiliary serving main verb ${tokenLabel(segments, t)} (perfect, passive, future/conditional zou, or causative)`,
			"Standalone main verb or copula (not an auxiliary of another verb)",
		);
	}
	if (dutchReflexiveForms.forms.has(w)) {
		return buildTargetChoiceSpec(
			idx,
			nonFunctionTargets(),
			`In this Dutch sentence, is ${tokenLabel(segments, idx)} a lexical reflexive pronoun belonging to a verb (like 'zich herinneren'), or an ordinary standalone pronoun?`,
			(t) =>
				`Lexical reflexive pronoun bound to verb ${tokenLabel(segments, t)} (e.g. zich herinneren, zich schamen)`,
			"Ordinary standalone personal or non-lexical pronoun (not part of a reflexive verb)",
		);
	}
	const isTail = dutchSplitAdverbParts.tails.has(w);
	if (
		dutchSeparableParticles.has(w) ||
		dutchCorePrepositions.has(w) ||
		isTail
	) {
		return buildTargetChoiceSpec(
			idx,
			nonFunctionTargets(),
			`In this Dutch sentence, does ${tokenLabel(segments, idx)} join another word as (a) a separable verb particle (like 'bel … op', 'op te bellen'), (b) a lexically governed valency preposition (like 'wachten op'), or (c) the second half of a split pronominal adverb ('er … aan')? Answer None for free prepositions (including passive 'door').`,
			(t) => {
				const tSeg = segments[t];
				const tWord = tSeg ? dutchWordOf(tSeg) : "";
				return isTail && dutchSplitAdverbParts.heads.has(tWord)
					? `Postpositional half of split pronominal adverb with ${tokenLabel(segments, t)} (e.g. er … aan, waar … op)`
					: `Separable prefix OR lexically governed valency preposition of ${tokenLabel(segments, t)} (e.g. bel … op, op … bellen, wachten op, trots op — NOT passive agent 'door' and NOT a free locative/temporal preposition)`;
			},
			"Free preposition/adverb (including passive agent 'door', free time/place prepositions, or standalone adverb)",
		);
	}
	return undefined;
}

function buildGroupingQuestions(
	segments: readonly Segment[],
	resolvable: readonly number[],
): {
	readonly deterministicLinks: readonly (readonly [number, number])[];
	readonly specs: readonly GroupQuestionSpec[];
} {
	const claimed = new Set<number>();
	const deterministicLinks = findFrozenSLinks(segments, resolvable, claimed);
	const specs: GroupQuestionSpec[] = [];
	for (const [pos, idx] of resolvable.entries()) {
		if (claimed.has(idx)) continue;
		const seg = segments[idx];
		if (!seg) continue;
		const spec = buildTokenGroupSpec(
			segments,
			resolvable,
			claimed,
			pos,
			idx,
			dutchWordOf(seg),
		);
		if (spec) specs.push(spec);
	}
	return { deterministicLinks, specs };
}

function unitText(
	segments: readonly Segment[],
	indices: readonly number[],
): string {
	return indices.map((i) => segments[i]?.text ?? "").join(" ");
}

function resolveIdentityFor(segments: readonly Segment[], unit: Unit): Unit {
	if (
		unit.route === "Unresolved" ||
		unit.route.family !== "Lexeme" ||
		(unit.route.kind !== "DET" && unit.route.kind !== "PRON") ||
		unit.segments.length !== 1
	)
		return unit;
	const seg = segments[unit.segments[0] ?? -1];
	if (!seg) return unit;
	const realizations = dutchClosedRealizationsFor(
		seg.surface ?? seg.text,
		unit.route.kind,
	);
	const identities = new Map<string, ClosedClassIdentity>();
	for (const { member } of realizations) {
		const id = dutchClosedIdentityOf(member.lemma);
		if (id) identities.set(JSON.stringify(id), id);
	}
	const only =
		identities.size === 1 ? [...identities.values()][0] : undefined;
	return only ? { ...unit, identity: only } : unit;
}

/** Deterministic route fast paths for unambiguous Dutch units. */
function fastRouteFor(
	segments: readonly Segment[],
	indices: readonly number[],
): DutchRouteKey | undefined {
	if (indices.length === 2) {
		const s0 = segments[indices[0] ?? -1];
		const s1 = segments[indices[1] ?? -1];
		if (
			s0 &&
			s1 &&
			dutchWordOf(s0) === "'s" &&
			dutchFrozenSAdverbNouns.has(dutchWordOf(s1))
		)
			return "Locution/ADV";
		return undefined;
	}
	if (indices.length !== 1) return undefined;
	const seg = segments[indices[0] ?? -1];
	if (!seg) return undefined;
	const w = dutchWordOf(seg);
	if (modals.has(w)) return "Lexeme/VERB";
	if (/^[%‰‱§&@#°†‡*※٪﹪％¶⁂\p{Sm}\p{Sc}]+$/u.test(seg.text))
		return "Lexeme/SYM";
	if (/^\p{N}+(?:[,.]\p{N}+)*$/u.test(seg.text)) return "Lexeme/NUM";
	return undefined;
}

function isAuthoredParticleWord(word: string): boolean {
	return (
		dutchParticleMember({
			canonicalForm: word,
			coreFeatures: { partType: "Mod", polarity: null },
		}) !== undefined ||
		dutchParticleMember({
			canonicalForm: word,
			coreFeatures: { partType: "Inf", polarity: null },
		}) !== undefined ||
		dutchParticleMember({
			canonicalForm: word,
			coreFeatures: { partType: null, polarity: "Neg" },
		}) !== undefined
	);
}

function buildRoutePlan(
	text: string,
	segments: readonly Segment[],
	groups: readonly number[][],
): {
	readonly fastRoutes: ReadonlyMap<number, DutchRouteKey>;
	readonly routeQuestions: Record<string, Question>;
} {
	const routeQuestions: Record<string, Question> = {};
	const fastRoutes = new Map<number, DutchRouteKey>();
	for (const [gIdx, indices] of groups.entries()) {
		const fast = fastRouteFor(segments, indices);
		if (fast) {
			fastRoutes.set(gIdx, fast);
			continue;
		}
		const keys: readonly DutchRouteKey[] =
			indices.length === 1 ? dutchSingletonRoutes : dutchAllRoutes;
		const onlySeg =
			indices.length === 1 ? segments[indices[0] ?? 0] : undefined;
		const particleHint =
			onlySeg && isAuthoredParticleWord(dutchWordOf(onlySeg))
				? " Note: Dutch `niet` (negation), infinitival `te` (`op te bellen`), and modal/discourse particles (`maar`, `eens`, `even`, `toch`, `wel`, `hoor`, `nou`, `gewoon`, `eigenlijk`, `immers`, `al`, `pas`, `nog`, `soms`, `dan`, `vast`) route to `Lexeme/PART` (whereas degree `te groot` is `Lexeme/ADV` and `te koop` is `Lexeme/ADP`)."
				: "";
		routeQuestions[`route-${gIdx}`] = choice(
			`In Dutch sentence ${JSON.stringify(text)}, what is the syntactic route of unit ${JSON.stringify(unitText(segments, indices))} (token indices ${JSON.stringify(indices)})?${particleHint}`,
			dutchRouteCriteria(keys),
		);
	}
	return { fastRoutes, routeQuestions };
}

function collectGroups(
	resolvable: readonly number[],
	uf: ReturnType<typeof makeUnionFind>,
): number[][] {
	const byRoot = new Map<number, number[]>();
	for (const idx of resolvable) {
		const root = uf.find(idx);
		const group = byRoot.get(root);
		if (group) group.push(idx);
		else byRoot.set(root, [idx]);
	}
	return [...byRoot.values()].sort((a, b) => (a[0] ?? 0) - (b[0] ?? 0));
}

/** Dutch unit stage: groups ResolvableText segments into biggest units and routes each to a Dutch Route. */
export const segmentDutchUnits = (
	segmentation: SentenceSegmentation,
	ask: Ask,
): Effect.Effect<
	{ readonly units: readonly Unit[]; readonly degraded: readonly Degraded[] },
	AskFailure
> =>
	Effect.gen(function* () {
		const { text, segments } = segmentation;
		const resolvable = segments.flatMap((seg, idx) =>
			seg.kind === "ResolvableText" ? [idx] : [],
		);
		if (resolvable.length === 0) return { units: [], degraded: [] };

		const uf = makeUnionFind(resolvable);
		const { deterministicLinks, specs } = buildGroupingQuestions(
			segments,
			resolvable,
		);
		for (const [a, b] of deterministicLinks) uf.union(a, b);

		if (specs.length > 0) {
			const answers = yield* ask({
				stage: "nl-group",
				state: {
					sentence: text,
					tokens: resolvable.map((i) => tokenLabel(segments, i)),
				},
				questions: Object.fromEntries(
					specs.map((spec) => [spec.id, spec.question]),
				),
			});
			for (const spec of specs) {
				const ans = choiceOf(answers, spec.id);
				const target = spec.targets.get(ans.choice);
				if (target !== undefined && ans.confidence >= 0.6) {
					uf.union(spec.source, target);
				}
			}
		}

		const groups = collectGroups(resolvable, uf);
		const { fastRoutes, routeQuestions } = buildRoutePlan(
			text,
			segments,
			groups,
		);

		const routeAnswers =
			Object.keys(routeQuestions).length > 0
				? yield* ask({
						stage: "nl-route",
						state: {
							sentence: text,
							units: groups.map((indices, gIdx) => ({
								id: `u${gIdx}`,
								indices,
								text: unitText(segments, indices),
							})),
						},
						questions: routeQuestions,
					})
				: {};

		const units: Unit[] = [];
		for (const [gIdx, indices] of groups.entries()) {
			const fast = fastRoutes.get(gIdx);
			if (fast) {
				units.push(
					resolveIdentityFor(segments, {
						segments: indices,
						route: dutchRouteForKey(fast),
					}),
				);
				continue;
			}
			const ans = choiceOf(routeAnswers, `route-${gIdx}`);
			if (!isDutchRouteKey(ans.choice)) {
				return yield* new InvalidModelOutput({
					stage: "nl-route",
					message: `Unexpected Dutch route choice ${JSON.stringify(ans.choice)}`,
				});
			}
			units.push(
				resolveIdentityFor(segments, {
					segments: indices,
					route: dutchRouteForKey(ans.choice),
				}),
			);
		}

		return { units, degraded: [] };
	});
