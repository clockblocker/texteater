/**
 * German route-key selection, deterministic/structural routes, and singleton
 * identity/clash questions for `germanProfile`.
 */
import { type Answers, choice, noul } from "../ask.js";
import { pieceRef } from "../engine/criteria.js";
import type {
	DeterministicRouteExtras,
	RouteScope,
} from "../engine/profile.js";
import {
	type EnginePiece,
	type EngineSentence,
	isPureNumber,
	isPureSymbol,
	type QuestionMap,
} from "../engine/types.js";
import { groupKey } from "../partition.js";
import type { ClosedClassIdentity } from "../segmented-sentence.js";
import { isAbbreviationPiece, isArticle } from "./candidates.js";
import {
	closedClassQuestion,
	closedClassRoute,
	hasFixedRoute,
} from "./closed-class.js";
import type { GermanInventory, IdentityCandidate } from "./inventory.js";
import { fusedPrepositions } from "./phrase.js";
import {
	DE_ADJACENT_COORDINATORS,
	DE_ADJACENT_SUBORDINATORS,
	DE_ADVERBIAL_CORRELATORS,
	DE_COORDINATING_CORRELATORS,
	DE_DASS_CONJUNCTIONS,
	DE_SUBORDINATING_CORRELATORS,
	DE_ZU_INFINITIVES,
	modalForms,
	quantityBisschen,
	standaloneAfterWasFuer,
} from "./profile-lexicon.js";
import {
	allRoutes,
	isRouteKey,
	type RouteKey,
	routeCriteria,
	singletonRoutes,
} from "./routes.js";

const ATTRIBUTIVE_FLOOR = 0.3;

const DE_LEXEME_MULTI_ROUTES: readonly RouteKey[] = singletonRoutes.filter(
	(k) =>
		k.startsWith("Lexeme/") && k !== "Lexeme/PART" && k !== "Lexeme/PRON",
);
const DE_LOCUTION_ONLY_ROUTES: readonly RouteKey[] = allRoutes.filter((k) =>
	k.startsWith("Locution/"),
);

export type DePlanState = {
	readonly identityCandidates: Map<number, readonly IdentityCandidate[]>;
	readonly closedQuestionIds: Set<number>;
	readonly abbreviationIds: Set<number>;
	readonly fusedPreps: ReadonlySet<number>;
};

function deAttributiveTest(word: string): string {
	const inflected = word.endsWith("e") ? `${word}n` : `${word}e`;
	return `Is "${inflected}", the word "${word}" with an inflection ending, a German adjective form that stands before a noun (laut: der laute Ruf; schnell: die schnellen Hunde; lange: die langen Tage)? Answer no when "${inflected}" is no German word, or no adjective form, even if a related adjective is spelled otherwise.`;
}

export function deRouteKeys(scope: RouteScope): readonly RouteKey[] {
	if (scope === "singleton") return singletonRoutes;
	if (scope === "locution-only") return DE_LOCUTION_ONLY_ROUTES;
	if (scope === "lexeme-multi") return DE_LEXEME_MULTI_ROUTES;
	return allRoutes;
}

function deCorrelatorRoute(
	sentence: EngineSentence,
	members: readonly number[],
	name: string,
): string | undefined {
	const spelled = name.replaceAll("daß", "dass").toLowerCase();
	const m0 = members[0];
	const m1 = members[1];
	const adjacent =
		members.length === 2 &&
		m0 !== undefined &&
		m1 !== undefined &&
		sentence.segments
			.slice(
				(sentence.pieces[m0 - 1]?.segment ?? 0) + 1,
				sentence.pieces[m1 - 1]?.segment ?? 0,
			)
			.every((seg) => seg.kind === "Whitespace");
	if (adjacent && (spelled === "so dass" || spelled === "so … dass")) {
		return "Lexeme/SCONJ";
	}
	if (adjacent && DE_ADJACENT_SUBORDINATORS.has(spelled)) {
		return "Locution/SCONJ";
	}
	if (adjacent && DE_ADJACENT_COORDINATORS.has(spelled)) {
		return "Locution/CCONJ";
	}
	if (
		DE_DASS_CONJUNCTIONS.has(spelled) ||
		DE_ZU_INFINITIVES.has(spelled) ||
		DE_SUBORDINATING_CORRELATORS.has(spelled)
	) {
		return "Locution/SCONJ";
	}
	if (DE_COORDINATING_CORRELATORS.has(spelled)) return "Locution/CCONJ";
	if (DE_ADVERBIAL_CORRELATORS.has(spelled)) return "Locution/ADV";
	return undefined;
}

export function deStoredIdentity(
	candidates: readonly IdentityCandidate[],
	pickedChoice: string,
	probs: Readonly<Record<string, number>>,
	finalRoute: string,
): ClosedClassIdentity | undefined {
	const kind =
		finalRoute === "Lexeme/DET"
			? "DET"
			: finalRoute === "Lexeme/PRON"
				? "PRON"
				: undefined;
	if (!kind) return undefined;
	const direct = pickedChoice.startsWith("c")
		? candidates[Number(pickedChoice.slice(1))]
		: undefined;
	const best =
		direct?.kind === kind
			? direct
			: candidates
					.map((entry, idx) => ({
						entry,
						share: probs[`c${idx}`] ?? 0,
					}))
					.filter(({ entry }) => entry.kind === kind)
					.reduce<
						{ entry: IdentityCandidate; share: number } | undefined
					>(
						(acc, next) =>
							acc && acc.share >= next.share ? acc : next,
						undefined,
					)?.entry;
	if (!best) return undefined;
	return {
		kind: best.kind,
		canonicalForm: best.canonicalForm,
		pronType: best.pronType,
		...(best.poss ? { poss: "Yes" as const } : {}),
	};
}

function deSingletonDeterministicRoute(
	inventory: GermanInventory,
	sentence: EngineSentence,
	id: number,
	extras: DeterministicRouteExtras,
): string | undefined {
	const piece = sentence.pieces[id - 1];
	if (!piece) return undefined;
	if (isPureSymbol(piece.text)) return "Lexeme/SYM";
	if (isPureNumber(piece.text)) return "Lexeme/NUM";
	if (fusedPrepositions(sentence).has(id)) return "Lexeme/ADP";
	if (hasFixedRoute(piece, sentence)) {
		return closedClassRoute(piece, undefined, sentence);
	}
	if (quantityBisschen.has(piece.word)) return "Lexeme/PRON";
	if (modalForms.has(piece.word.toLowerCase())) return "Lexeme/VERB";
	if (extras.forcedPronounIds?.has(id)) return "Lexeme/PRON";
	if (
		extras.displacedArticles?.has(id) &&
		inventory.identityCandidates(piece.word).some((c) => c.kind === "PRON")
	) {
		return "Lexeme/PRON";
	}
	return undefined;
}

function isGermanNameGroup(
	sentence: EngineSentence,
	group: readonly number[],
	namePieceSets: readonly ReadonlySet<number>[] | undefined,
): boolean {
	if (!namePieceSets) return false;
	return namePieceSets.some(
		(set) =>
			group.filter((id) => set.has(id)).length >= 2 &&
			group.every((id) => {
				if (set.has(id)) return true;
				const piece = sentence.pieces[id - 1];
				return piece !== undefined && isArticle(piece);
			}),
	);
}

export function deDeterministicRoute(
	inventory: GermanInventory,
	sentence: EngineSentence,
	group: readonly number[],
	family: "Lexeme" | "Locution" | "Saying",
	fixedRoutes: ReadonlyMap<string, string>,
	extras: DeterministicRouteExtras = {},
): string | undefined {
	if (family === "Saying") return "Saying/Saying";
	const key = groupKey(group);
	const explicit = fixedRoutes.get(key);
	if (explicit) return explicit;
	if (group.length === 1) {
		const id = group[0];
		return id === undefined
			? undefined
			: deSingletonDeterministicRoute(inventory, sentence, id, extras);
	}
	if (family !== "Lexeme") return undefined;
	if (extras.verbComplexGroups?.has(key)) return "Lexeme/VERB";
	if (isGermanNameGroup(sentence, group, extras.namePieceSets)) {
		return "Lexeme/PROPN";
	}
	return undefined;
}

export function deStructuralRoute(
	sentence: EngineSentence,
	kind: string,
	members: readonly number[],
	name: string,
): {
	readonly route?: string;
	readonly isLocution: boolean;
	readonly lockAll: boolean;
	readonly forcedPronounId?: number;
} {
	if (kind === "correlator") {
		const route = deCorrelatorRoute(sentence, members, name);
		return {
			...(route ? { route } : {}),
			isLocution: route === undefined || route.startsWith("Locution/"),
			lockAll: true,
		};
	}
	if (kind === "split-adverb") {
		return { route: "Lexeme/ADV", isLocution: false, lockAll: true };
	}
	if (kind === "spelled-apart") {
		const m0 = members[0];
		const m1 = members[1];
		const isAdj =
			members.length === 2 &&
			m0 !== undefined &&
			m1 !== undefined &&
			sentence.segments
				.slice(
					(sentence.pieces[m0 - 1]?.segment ?? 0) + 1,
					sentence.pieces[m1 - 1]?.segment ?? 0,
				)
				.every((s) => s.kind === "Whitespace");
		return isAdj
			? { route: "Lexeme/ADP", isLocution: false, lockAll: true }
			: { route: "Locution/ADP", isLocution: true, lockAll: true };
	}
	if (kind === "was-fuer") {
		const fuer = members[members.length - 1];
		const next = fuer !== undefined ? sentence.pieces[fuer] : undefined;
		const forcedPronounId =
			next &&
			fuer !== undefined &&
			next.clause === sentence.pieces[fuer - 1]?.clause &&
			standaloneAfterWasFuer.has(next.word.toLowerCase())
				? next.id
				: undefined;
		return {
			route: "Locution/DET",
			isLocution: true,
			lockAll: true,
			...(forcedPronounId !== undefined ? { forcedPronounId } : {}),
		};
	}
	if (kind === "circumposition") {
		const isZuInf = DE_ZU_INFINITIVES.has(name.toLowerCase());
		return isZuInf
			? { route: "Locution/SCONJ", isLocution: true, lockAll: true }
			: { route: "Locution/ADP", isLocution: true, lockAll: false };
	}
	return { isLocution: false, lockAll: false };
}

export function addDeSingletonQuestions(
	inventory: GermanInventory,
	sentence: EngineSentence,
	piece: EnginePiece,
	questions: QuestionMap,
	state: DePlanState,
): void {
	const { id } = piece;
	if (!state.fusedPreps.has(id)) {
		const cc = closedClassQuestion(piece, sentence);
		if (cc) {
			state.closedQuestionIds.add(id);
			questions[`cc_${id}`] = choice(
				cc.instructions(pieceRef(piece)),
				cc.criteria,
			);
			return;
		}
	}
	if (isAbbreviationPiece(piece)) {
		state.abbreviationIds.add(id);
		questions[`ra_${id}`] = choice(
			`In \`sentence\`, the word ${pieceRef(piece)} is a unit on its own. Which route does it take? An abbreviation takes the route of what it stands for (z.B. = zum Beispiel, a Locution ADV).`,
			deRouteCriteriaStrings(allRoutes),
		);
		return;
	}
	const idCands = inventory.identityCandidates(piece.word);
	if (idCands.length > 0) {
		state.identityCandidates.set(id, idCands);
		questions[`id_${id}`] = choice(
			`In \`sentence\`, which word is ${pieceRef(piece)}?`,
			{
				...Object.fromEntries(
					idCands.map((c, idx) => [`c${idx}`, c.description]),
				),
				Other: "None of these: a different word or use",
			},
		);
		const kinds = new Set(idCands.map((c) => c.kind));
		if (kinds.has("DET") && kinds.has("PRON") && !isArticle(piece)) {
			questions[`tm_${id}`] = noul(
				`In \`sentence\`, does ${pieceRef(piece)} directly modify a noun that follows it (dieser Mann, jeglicher Zweifel), rather than standing for a whole noun phrase on its own?`,
			);
		}
	} else if (/^\p{Ll}/u.test(piece.text)) {
		questions[`ta_${id}`] = noul(
			deAttributiveTest(piece.word.toLowerCase()),
		);
	}
	const rId = `r_${id}`;
	if (!(rId in questions)) {
		questions[rId] = choice(
			`In \`sentence\`, the word ${pieceRef(piece)} is a unit on its own. Which route does it take?`,
			deRouteCriteriaStrings(singletonRoutes),
		);
	}
}

function routeFromDeIdentity(
	piece: EnginePiece,
	idCands: readonly IdentityCandidate[] | undefined,
	idAns: Answers[string] | undefined,
): string | undefined {
	if (!idCands || idAns?.type !== "choice" || idAns.choice === "Other") {
		return undefined;
	}
	const picked = idCands[Number(idAns.choice.slice(1))];
	if (!picked) return undefined;
	// A German article standing alone as a 1-piece unit was not joined to any
	// noun by `article-head`; when its spelling also realizes an authored PRON
	// (der/die/das/den/dem/eine/…), route it as PRON rather than bare DET Art.
	if (
		isArticle(piece) &&
		picked.kind === "DET" &&
		picked.pronType === "Art" &&
		idCands.some((c) => c.kind === "PRON")
	) {
		return "Lexeme/PRON";
	}
	return `Lexeme/${picked.kind}`;
}

export function resolveDeSingletonRoute(
	sentence: EngineSentence,
	piece: EnginePiece,
	answers: Answers,
	state: DePlanState,
): string {
	const { id } = piece;
	if (state.closedQuestionIds.has(id)) {
		const ans = answers[`cc_${id}`];
		if (ans?.type === "choice") {
			const r = closedClassRoute(piece, ans.choice, sentence);
			if (r) return r;
		}
	}
	if (state.abbreviationIds.has(id)) {
		const ans = answers[`ra_${id}`];
		if (ans?.type === "choice" && isRouteKey(ans.choice)) return ans.choice;
	}
	const rAns = answers[`r_${id}`];
	let current =
		rAns?.type === "choice" && isRouteKey(rAns.choice)
			? rAns.choice
			: "Unresolved";
	current =
		routeFromDeIdentity(
			piece,
			state.identityCandidates.get(id),
			answers[`id_${id}`],
		) ?? current;
	const taAns = answers[`ta_${id}`];
	if (
		taAns?.type === "noul" &&
		current === "Lexeme/ADV" &&
		taAns.noul >= ATTRIBUTIVE_FLOOR
	) {
		current = "Lexeme/ADJ";
	}
	const tmAns = answers[`tm_${id}`];
	if (
		!isArticle(piece) &&
		tmAns?.type === "noul" &&
		tmAns.noul !== 0.5 &&
		(current === "Lexeme/DET" || current === "Lexeme/PRON")
	) {
		current = tmAns.noul >= 0.5 ? "Lexeme/DET" : "Lexeme/PRON";
	}
	return current;
}

export function deRouteCriteriaStrings(
	keys: readonly string[],
): Record<string, string> {
	const valid = keys.filter(isRouteKey);
	const raw = routeCriteria(valid, true);
	return Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, v ?? k]));
}
