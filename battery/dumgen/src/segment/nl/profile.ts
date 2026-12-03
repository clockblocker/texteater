/**
 * Declarative Dutch `LanguageSegmentationProfile<"nl">` for the unified
 * `segment.inUnits` engine (Dumgen ADR 0010). Supplies Dutch closed-class
 * inventories, deterministic forced units (`'s morgens`, `zo'n`), hard
 * exclusions (`om … te`, bare `te`, modals, non-participial `zijn`),
 * clause-scoped symmetric rescue, and DET/PRON closed-class identity.
 */
import {
	dutchFiniteAuxiliaries,
	dutchReflexiveForms,
	dutchSeparableParticles,
} from "dumcorpus/inventories";
import { choice, noul } from "../ask.js";
import { NL_PERFECT_AUX_CRITERIA, pieceRef } from "../engine/criteria.js";
import type {
	DeterministicRouteExtras,
	ForcedClosedResult,
	LanguageSegmentationProfile,
	RouteScope,
} from "../engine/profile.js";
import {
	buildEngineSentence,
	type EnginePiece,
	type EngineRoute,
	type EngineSentence,
	type ForcedClosedUnit,
	isPureNumber,
	isPureSymbol,
} from "../engine/types.js";
import { groupKey, pairKey } from "../partition.js";
import type { ProposalRelation, VerbSubkind } from "../proposer.js";
import type { ClosedClassIdentity } from "../segmented-sentence.js";
import {
	dutchClosedIdentityOf,
	dutchClosedRealizationsFor,
} from "./closed-class.js";
import {
	dutchFrozenSAdverbNouns,
	findAdjacentDutchFusion,
	normalizeDutchApostrophe,
} from "./normalize.js";
import {
	ALLOWED_TWO_WORD_NEG_NL,
	BINOMIAL_WORDS_NL,
	isClauseCoreferentNl,
	isNlAuthoredParticle,
	NL_ARTICLES,
	NL_GOV_PREPS,
	NL_HEBBEN_FORMS,
	NL_KRIJGEN_FORMS,
	NL_LATEN_FORMS,
	NL_MODAL_FORMS,
	NL_MODAL_INFINITIVES,
	NL_PARTICIPLE_SHAPE,
	NL_ZIJN_FORMS,
	NL_ZULLEN_FORMS,
	nlWord,
} from "./profile-lexicon.js";
import { addDutchRescueQuestions } from "./profile-rescue.js";
import {
	type DutchRouteKey,
	dutchAllRoutes,
	dutchRouteCriteria,
	dutchRouteForKey,
	dutchSingletonRoutes,
	isDutchRouteKey,
} from "./routes.js";

const NL_LEXEME_MULTI_ROUTES: readonly DutchRouteKey[] =
	dutchSingletonRoutes.filter(
		(k) => k.startsWith("Lexeme/") && k !== "Lexeme/PART",
	);
const NL_LOCUTION_ONLY_ROUTES: readonly DutchRouteKey[] = dutchAllRoutes.filter(
	(k) => k.startsWith("Locution/"),
);

function forcedDutchUnits(sentence: EngineSentence): ForcedClosedResult {
	const { pieces } = sentence;
	const units: ForcedClosedUnit[] = [];
	const forbidPairs: string[] = [];
	const forcedArticles: number[] = [];

	// 1. Frozen `'s <time>` (`'s morgens`, `'s avonds`, `'s nachts`)
	for (let i = 0; i < pieces.length - 1; i++) {
		const p0 = pieces[i];
		const p1 = pieces[i + 1];
		if (
			p0 &&
			p1 &&
			nlWord(p0) === "'s" &&
			dutchFrozenSAdverbNouns.has(nlWord(p1))
		) {
			units.push({
				members: [p0.id, p1.id],
				family: "Locution",
				fixedRoute: "Locution/ADV",
				lockAll: true,
				source: "nl-frozen-s",
			});
		}
	}

	// 2. Fused `zo'n` -> `zo` stays ADV, `'n` is forced article of following noun
	for (const piece of pieces) {
		const fusion = findAdjacentDutchFusion(
			sentence.segments,
			piece.segment,
		);
		if (
			fusion &&
			fusion.spelling.toLowerCase().replace(/[’‘´`]/gu, "'") === "zo'n" &&
			fusion.component === 0
		) {
			const other = pieces.find((p) => p.segment === fusion.otherIndex);
			if (other) {
				forbidPairs.push(pairKey(piece.id, other.id));
				forcedArticles.push(other.id);
			}
		}
	}

	return { units, forbidPairs, forcedArticles };
}

function isDutchModalComplexAllowed(
	depWord: string,
	headWord: string,
): boolean {
	if (NL_MODAL_FORMS.has(depWord) && !NL_MODAL_FORMS.has(headWord)) {
		return false;
	}
	if (NL_MODAL_FORMS.has(headWord)) {
		return (
			(NL_HEBBEN_FORMS.has(depWord) || NL_ZULLEN_FORMS.has(depWord)) &&
			NL_MODAL_INFINITIVES.has(headWord)
		);
	}
	return true;
}

function isDutchOmTePair(
	sentence: EngineSentence,
	members: readonly number[],
): boolean {
	if (members.length !== 2) return false;
	const m0 = members[0];
	const m1 = members[1];
	const p0 = m0 !== undefined ? sentence.pieces[m0 - 1] : undefined;
	const p1 = m1 !== undefined ? sentence.pieces[m1 - 1] : undefined;
	return Boolean(p0 && p1 && nlWord(p0) === "om" && nlWord(p1) === "te");
}

function vetoDutchVerbalComplex(
	dp: EnginePiece | undefined,
	hp: EnginePiece | undefined,
): boolean {
	if (!dp || !hp) return true;
	const dw = nlWord(dp);
	const hw = nlWord(hp);
	if (dw === "te" || hw === "te") return true;
	if (!isDutchModalComplexAllowed(dw, hw)) return true;
	return (
		NL_ZIJN_FORMS.has(dw) &&
		hw !== "geweest" &&
		hw !== "geworden" &&
		!NL_PARTICIPLE_SHAPE.test(hw)
	);
}

function vetoDutchAtomic(params: {
	readonly sentence: EngineSentence;
	readonly clauseOf: ReadonlyMap<number, number>;
	readonly relation: ProposalRelation;
	readonly members: readonly number[];
	readonly head: number | null;
	readonly dependent: number | null;
}): boolean {
	const { sentence, clauseOf, relation, members, head, dependent } = params;
	if (
		(relation === "correlator" || relation === "locution") &&
		isDutchOmTePair(sentence, members)
	) {
		return true;
	}
	const dp = dependent !== null ? sentence.pieces[dependent - 1] : undefined;
	const hp = head !== null ? sentence.pieces[head - 1] : undefined;
	if (relation === "article-head") {
		return (
			!dp ||
			!hp ||
			head === null ||
			dependent === null ||
			head <= dependent ||
			!NL_ARTICLES.has(nlWord(dp))
		);
	}
	if (relation === "verbal-complex") return vetoDutchVerbalComplex(dp, hp);
	if (relation === "lexical-reflexive") {
		return (
			!dp ||
			head === null ||
			!dutchReflexiveForms.forms.has(nlWord(dp)) ||
			!isClauseCoreferentNl(sentence, clauseOf, dp)
		);
	}
	if (relation === "expletive") {
		if (!dp || head === null) return true;
		const dw = nlWord(dp);
		return dw !== "het" && dw !== "'t";
	}
	return false;
}

function inferDutchVerbSubkind(
	dep: EnginePiece,
	head: EnginePiece,
	provided: VerbSubkind | null,
): VerbSubkind {
	const depW = nlWord(dep);
	const headW = nlWord(head);
	if (NL_LATEN_FORMS.has(depW)) return "causative-lassen";
	if (NL_KRIJGEN_FORMS.has(depW) && NL_PARTICIPLE_SHAPE.test(headW)) {
		return "recipient-passive";
	}
	if (
		(NL_ZIJN_FORMS.has(depW) || NL_HEBBEN_FORMS.has(depW)) &&
		NL_PARTICIPLE_SHAPE.test(headW)
	) {
		return "state-ambiguous";
	}
	if (dutchFiniteAuxiliaries.has(depW)) {
		return provided === "passive" ? "passive" : "auxiliary";
	}
	if (dutchSeparableParticles.has(depW)) return "separable-particle";
	return provided ?? "auxiliary";
}

function nlStoredIdentity(
	piece: EnginePiece,
	finalRoute: string,
): ClosedClassIdentity | undefined {
	const kind =
		finalRoute === "Lexeme/DET"
			? "DET"
			: finalRoute === "Lexeme/PRON"
				? "PRON"
				: undefined;
	if (!kind) return undefined;
	const reals = dutchClosedRealizationsFor(piece.surface ?? piece.text, kind);
	const unique = new Map<string, ClosedClassIdentity>();
	for (const { member } of reals) {
		const id = dutchClosedIdentityOf(member.lemma);
		if (id) unique.set(JSON.stringify(id), id);
	}
	return unique.size === 1 ? [...unique.values()][0] : undefined;
}

function nlRouteKeys(scope: RouteScope): readonly DutchRouteKey[] {
	if (scope === "singleton") return dutchSingletonRoutes;
	if (scope === "locution-only") return NL_LOCUTION_ONLY_ROUTES;
	if (scope === "lexeme-multi") return NL_LEXEME_MULTI_ROUTES;
	return dutchAllRoutes;
}

function nlDeterministicRoute(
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
		const piece = id !== undefined ? sentence.pieces[id - 1] : undefined;
		if (!piece) return undefined;
		if (isPureSymbol(piece.text)) return "Lexeme/SYM";
		if (isPureNumber(piece.text)) return "Lexeme/NUM";
		const w = nlWord(piece);
		if (w === "niet") return "Lexeme/PART";
		if (NL_MODAL_FORMS.has(w)) return "Lexeme/VERB";
		return undefined;
	}
	if (family === "Lexeme") {
		if (extras.verbComplexGroups?.has(key)) return "Lexeme/VERB";
		if (
			extras.namePieceSets?.some(
				(set) =>
					group.filter((id) => set.has(id)).length >= 2 &&
					group.every((id) => {
						if (set.has(id)) return true;
						const p = sentence.pieces[id - 1];
						return p !== undefined && NL_ARTICLES.has(nlWord(p));
					}),
			)
		) {
			return "Lexeme/PROPN";
		}
	}
	return undefined;
}

/** Declarative Dutch profile for the unified `segment.inUnits` engine. */
export const dutchProfile: LanguageSegmentationProfile<"nl"> = {
	language: "nl",
	buildSentence: (segments) =>
		buildEngineSentence(segments, normalizeDutchApostrophe),
	lowerWord: nlWord,

	routeKeys: nlRouteKeys,
	routeCriteria: (keys) => dutchRouteCriteria(keys.filter(isDutchRouteKey)),
	isValidRouteKey: isDutchRouteKey,
	routeObject: (key): EngineRoute<"nl"> | "Unresolved" =>
		isDutchRouteKey(key) ? dutchRouteForKey(key) : "Unresolved",
	deterministicRoute: nlDeterministicRoute,

	isArticle: (piece) => NL_ARTICLES.has(nlWord(piece)),
	isDetLike: (piece) =>
		NL_ARTICLES.has(nlWord(piece)) ||
		dutchClosedRealizationsFor(piece.surface ?? piece.text, "DET").length >
			0,
	isNounLike: () => true,
	isAdposition: (piece) => NL_GOV_PREPS.has(nlWord(piece)),
	isNegation: (piece) => nlWord(piece) === "niet",
	isInfinitiveMarkerPair: (first, second) =>
		nlWord(first) === "te" && /en$/u.test(nlWord(second)),
	isReflexive: (piece) => dutchReflexiveForms.forms.has(nlWord(piece)),
	isExpletive: (piece) => {
		const w = nlWord(piece);
		return w === "het" || w === "'t";
	},
	isGovernablePrep: (_sentence, piece) => NL_GOV_PREPS.has(nlWord(piece)),
	isSeinLike: (piece) => NL_ZIJN_FORMS.has(nlWord(piece)),
	isHabenLike: (piece) => NL_HEBBEN_FORMS.has(nlWord(piece)),
	isChainParticiple: (piece) => {
		const w = nlWord(piece);
		return w === "geweest" || w === "geworden";
	},
	isLassenLike: (piece) => NL_LATEN_FORMS.has(nlWord(piece)),
	isRecipientAux: (piece) => NL_KRIJGEN_FORMS.has(nlWord(piece)),
	isCoreferentReflexive: isClauseCoreferentNl,

	forcedClosedUnits: (sentence) => forcedDutchUnits(sentence),
	enforceSameSpan: false,
	isValidNegativeCorrelator: (words) =>
		words.includes("alleen") && words.includes("maar"),
	allowedTwoWordNegativeLocutionWords: ALLOWED_TWO_WORD_NEG_NL,
	shouldSwapVerbalHeadDep: (dep, head) =>
		!dutchSeparableParticles.has(nlWord(dep)) &&
		dutchFiniteAuxiliaries.has(nlWord(head)) &&
		!dutchFiniteAuxiliaries.has(nlWord(dep)),
	vetoAtomic: vetoDutchAtomic,
	inferVerbSubkind: inferDutchVerbSubkind,
	isNonMainVerbSatellite: (piece) => {
		const w = nlWord(piece);
		return (
			dutchFiniteAuxiliaries.has(w) ||
			dutchReflexiveForms.forms.has(w) ||
			w === "het" ||
			w === "'t" ||
			NL_GOV_PREPS.has(w) ||
			dutchSeparableParticles.has(w) ||
			w === "te" ||
			w === "niet"
		);
	},

	perfectAuxCriteria: NL_PERFECT_AUX_CRITERIA,
	activePerfectHabenKey: "hebben",
	lassenVerbLabel: "laten",
	isStateAmbiguous: (dep, head, subkind) => {
		if (subkind === "state-ambiguous") return true;
		const dw = nlWord(dep);
		return (
			(NL_ZIJN_FORMS.has(dw) || NL_HEBBEN_FORMS.has(dw)) &&
			NL_PARTICIPLE_SHAPE.test(nlWord(head))
		);
	},
	isParticlePrepClash: (_sentence, dep, subkind) =>
		(subkind === "separable-particle" || subkind === "phrasal-particle") &&
		NL_GOV_PREPS.has(nlWord(dep)),
	needsArticleCheck: (origin) => origin === "borderline",
	articleCheckPrompt: (dep, head) =>
		`In \`sentence\`, is ${pieceRef(dep)} the article of the noun phrase headed by ${pieceRef(head)}, rather than a relative/demonstrative pronoun or the article of a different noun?`,
	phraseSnippet: (sentence, prep) => {
		const ids = [prep.id];
		for (const next of sentence.pieces.slice(prep.id, prep.id + 5)) {
			if (next.clause !== prep.clause) break;
			ids.push(next.id);
			if (/^\p{N}/u.test(next.text) || ids.length >= 4) return ids;
		}
		return ids.length > 1 ? ids : [prep.id];
	},
	canBeLiteralIdiomVerb: (piece) => {
		const pw = nlWord(piece);
		return (
			!NL_ARTICLES.has(pw) &&
			!NL_GOV_PREPS.has(pw) &&
			!dutchReflexiveForms.forms.has(pw) &&
			pw !== "te" &&
			pw !== "niet"
		);
	},
	canBeLiteralIdiomNoun: (piece, id, prepId, headId) =>
		id !== prepId && id !== headId && !NL_ARTICLES.has(nlWord(piece)),

	addRescueQuestions: addDutchRescueQuestions,

	structuralUnitRoute: (_sentence, kind, _members, name) => {
		if (kind === "correlator") {
			return {
				route:
					name === "zonder dat" ? "Locution/SCONJ" : "Locution/CCONJ",
				isLocution: true,
				lockAll: true,
			};
		}
		if (kind === "split-adverb") {
			return { route: "Lexeme/ADV", isLocution: false, lockAll: true };
		}
		if (kind === "circumposition") {
			return { route: "Locution/ADP", isLocution: true, lockAll: false };
		}
		return { isLocution: false, lockAll: false };
	},
	repairStrandedFusedArticles: ({
		sentence,
		prePass,
		groupOf,
		isOpen,
		edges,
	}) => {
		for (const artId of prePass.forcedArticles) {
			if (!isOpen(artId)) continue;
			const grp = groupOf.get(artId);
			if (grp && grp.length > 1) continue;
			const artPiece = sentence.pieces[artId - 1];
			if (!artPiece) continue;
			const candNoun = sentence.pieces
				.slice(artId, artId + 5)
				.find(
					(p) =>
						p.clause === artPiece.clause &&
						isOpen(p.id) &&
						!NL_ARTICLES.has(nlWord(p)),
				);
			if (candNoun) edges.push([artId, candNoun.id]);
		}
	},
	binomialWords: BINOMIAL_WORDS_NL,
	contiguousWordIsLexeme: false,
	mergeAdjacentInterjections: false,

	createPlanState: () => undefined,
	mergePlanStates: () => undefined,
	singletonRoutes: {
		addQuestions: ({ piece, questions }) => {
			const { id } = piece;
			const w = nlWord(piece);
			const reals = dutchClosedRealizationsFor(
				piece.surface ?? piece.text,
			);
			const kinds = new Set(reals.map((r) => r.member.lemma.kind));
			if (kinds.has("DET") && kinds.has("PRON")) {
				questions[`tm_${id}`] = noul(
					`In \`sentence\`, does ${pieceRef(piece)} directly modify a noun that follows it (haar werk, jullie boek, deze man), rather than standing on its own as a pronoun (ik bel haar, jullie komen)?`,
				);
			}
			const particleHint = isNlAuthoredParticle(w)
				? " Note: Dutch `niet` (negation), infinitival `te` (`op te bellen`), and modal/discourse particles (`maar`, `eens`, `even`, `toch`, `wel`, `hoor`, `nou`, `gewoon`, `eigenlijk`, `immers`, `al`, `pas`, `nog`, `soms`, `dan`, `vast`) route to `Lexeme/PART` (whereas degree `te groot` is `Lexeme/ADV` and `te koop` is `Lexeme/ADP`)."
				: "";
			const rId = `r_${id}`;
			if (!(rId in questions)) {
				questions[rId] = choice(
					`In \`sentence\`, the Dutch word ${pieceRef(piece)} is a unit on its own. Which route does it take?${particleHint}`,
					dutchRouteCriteria(dutchSingletonRoutes),
				);
			}
		},
		resolveRoute: ({ piece, answers }) => {
			const { id } = piece;
			const rAns = answers[`r_${id}`];
			let current =
				rAns?.type === "choice" && isDutchRouteKey(rAns.choice)
					? rAns.choice
					: "Unresolved";
			const tmAns = answers[`tm_${id}`];
			if (
				tmAns?.type === "noul" &&
				tmAns.noul !== 0.5 &&
				(current === "Lexeme/DET" || current === "Lexeme/PRON")
			) {
				current = tmAns.noul >= 0.5 ? "Lexeme/DET" : "Lexeme/PRON";
			}
			return current;
		},
		identityOf: ({ piece, routeKey }) => nlStoredIdentity(piece, routeKey),
	},
};
