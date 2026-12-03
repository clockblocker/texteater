/**
 * Declarative German `LanguageSegmentationProfile<"de">` for the unified
 * `segment.inUnits` engine (Dumgen ADR 0010). Composes German closed-class
 * inventories (`profile-lexicon.ts`), hard exclusions (`profile-veto.ts`),
 * routing (`profile-routes.ts`), and symmetric recall rescue (`profile-rescue.ts`).
 */
import {
	DE_PERFECT_AUX_CRITERIA,
	pieceRef,
	wordingOfIds,
} from "../engine/criteria.js";
import type { LanguageSegmentationProfile } from "../engine/profile.js";
import type { EnginePiece, EngineRoute } from "../engine/types.js";
import {
	expletiveForms,
	foldedText,
	isArticle,
	nounLike,
	particleForms,
	reflexiveForms,
	splitAdverbForm,
} from "./candidates.js";
import { authoredInventory, type GermanInventory } from "./inventory.js";
import { fusedPrepositions, opensPhrase } from "./phrase.js";
import {
	answerBeforeFormula,
	DE_CLOSED_VERB_FORMS,
	DE_GOV_PREPS,
	DE_HABEN_FORMS,
	DE_LASSEN_FORMS,
	DE_PARTICIPLE_SHAPE,
	DE_RECIPIENT_AUX_FORMS,
	DE_SEIN_FORMS,
	DE_SEPARABLE_PREFIXES,
	DE_SPELLED_APART_MAP,
	DE_WERDEN_FORMS,
	deHeadAfterArticle,
	isGermanClauseCoreferent,
	isGermanFusedArticle,
	objectPronounSubject,
	seinParticiples,
	strandedTails,
} from "./profile-lexicon.js";
import { addGermanRescueQuestions } from "./profile-rescue.js";
import {
	addDeSingletonQuestions,
	type DePlanState,
	deDeterministicRoute,
	deRouteCriteriaStrings,
	deRouteKeys,
	deStoredIdentity,
	deStructuralRoute,
	resolveDeSingletonRoute,
} from "./profile-routes.js";
import {
	expandGermanCorrelator,
	forcedGermanUnits,
	inferGermanVerbSubkind,
	PERSONAL_PRONOUNS_DE,
	trimGermanCorrelator,
	vetoGermanAtomic,
} from "./profile-veto.js";
import { isRouteKey, routeForKey } from "./routes.js";
import { sentenceOf } from "./sentence.js";

const ALLOWED_TWO_WORD_NEG_DE = new Set([
	"wahr",
	"einmal",
	"zuletzt",
	"destoweniger",
]);
const BINOMIAL_WORDS_DE = new Set(["und", "oder"]);

function linkOpenLocutionSiblings(
	anchorId: number,
	targetId: number,
	siblings: ReadonlyMap<number, readonly number[]>,
	isOpen: (id: number) => boolean,
	edges: [number, number][],
	locutionPieces: Set<number>,
): void {
	for (const sib of siblings.get(targetId) ?? []) {
		if (isOpen(sib)) {
			edges.push([anchorId, sib]);
			locutionPieces.add(sib);
		}
	}
}

function absorbGermanLocutionNeighbors(
	inventory: GermanInventory,
	params: Parameters<
		NonNullable<
			LanguageSegmentationProfile<"de">["absorbLocutionNeighbors"]
		>
	>[0],
): void {
	const {
		sentence,
		keptMembers,
		siblings,
		articleOfNoun,
		isOpen,
		edges,
		locutionPieces,
	} = params;
	const { pieces } = sentence;
	for (const id of keptMembers) {
		linkOpenLocutionSiblings(
			id,
			id,
			siblings,
			isOpen,
			edges,
			locutionPieces,
		);
		const piece = pieces[id - 1];
		if (!piece || !nounLike(piece)) continue;
		const start = Math.min(articleOfNoun.get(id) ?? id, id);
		const before = pieces[start - 2];
		if (
			!before ||
			before.clause !== piece.clause ||
			!inventory.isAdposition(before.surface) ||
			!isOpen(before.id)
		) {
			continue;
		}
		edges.push([id, before.id]);
		locutionPieces.add(before.id);
		linkOpenLocutionSiblings(
			id,
			before.id,
			siblings,
			isOpen,
			edges,
			locutionPieces,
		);
	}
}

function repairOneStrandedFusedArticle(
	piece: EnginePiece,
	params: Parameters<
		NonNullable<
			LanguageSegmentationProfile<"de">["repairStrandedFusedArticles"]
		>
	>[0],
): void {
	const {
		sentence,
		groupOf,
		siblings,
		articleOfNoun,
		isOpen,
		edges,
		locutionPieces,
	} = params;
	const grp = groupOf.get(piece.id);
	if (grp && grp.length > 1) return;
	const head = deHeadAfterArticle(sentence, piece);
	if (head && isOpen(head.id) && !articleOfNoun.has(head.id)) {
		edges.push([piece.id, head.id]);
		articleOfNoun.set(head.id, piece.id);
		return;
	}
	const sibs = siblings.get(piece.id) ?? [];
	const first = sibs[0];
	if (sibs.length <= 1 || first === undefined || !sibs.every(isOpen)) return;
	for (const sib of sibs.slice(1)) edges.push([first, sib]);
	for (const sib of sibs) locutionPieces.add(sib);
}

function repairGermanStrandedFusedArticles(
	params: Parameters<
		NonNullable<
			LanguageSegmentationProfile<"de">["repairStrandedFusedArticles"]
		>
	>[0],
): void {
	for (const piece of params.sentence.pieces) {
		if (!isGermanFusedArticle(piece) || !params.isOpen(piece.id)) continue;
		repairOneStrandedFusedArticle(piece, params);
	}
}

/** Builds the declarative German profile parameterized by `inventory`. */
export function germanProfile(
	inventory: GermanInventory = authoredInventory,
): LanguageSegmentationProfile<"de", DePlanState> {
	return {
		language: "de",
		buildSentence: (segments) => sentenceOf({ segments }),
		lowerWord: (piece) => piece.word.toLowerCase(),

		routeKeys: deRouteKeys,
		routeCriteria: deRouteCriteriaStrings,
		isValidRouteKey: isRouteKey,
		routeObject: (key): EngineRoute<"de"> | "Unresolved" =>
			isRouteKey(key) ? routeForKey(key) : "Unresolved",
		deterministicRoute: (sentence, group, family, fixedRoutes, extras) =>
			deDeterministicRoute(
				inventory,
				sentence,
				group,
				family,
				fixedRoutes,
				extras,
			),

		isArticle,
		isDetLike: (piece) =>
			isArticle(piece) ||
			inventory
				.identityCandidates(piece.word)
				.some((c) => c.kind === "DET"),
		isNounLike: nounLike,
		isAdposition: (piece) => inventory.isAdposition(piece.surface),
		isNegation: (piece) => piece.word.toLowerCase() === "nicht",
		isInfinitiveMarkerPair: (first, second) =>
			first.word.toLowerCase() === "zu" &&
			/n$/u.test(second.word.toLowerCase()),
		isReflexive: (piece) => reflexiveForms.has(foldedText(piece)),
		isExpletive: (piece) => expletiveForms.has(foldedText(piece)),
		isGovernablePrep: (sentence, piece) =>
			DE_GOV_PREPS.has(piece.surface.toLowerCase()) &&
			opensPhrase(sentence, inventory, piece),
		isSeinLike: (piece) => DE_SEIN_FORMS.has(piece.word.toLowerCase()),
		isHabenLike: (piece) => DE_HABEN_FORMS.has(piece.word.toLowerCase()),
		isChainParticiple: (piece) =>
			seinParticiples.has(piece.word.toLowerCase()),
		isLassenLike: (piece) => DE_LASSEN_FORMS.has(piece.word.toLowerCase()),
		isRecipientAux: (piece) =>
			DE_RECIPIENT_AUX_FORMS.has(piece.word.toLowerCase()),
		isCoreferentReflexive: isGermanClauseCoreferent,

		forcedClosedUnits: forcedGermanUnits,
		enforceSameSpan: true,
		isValidNegativeCorrelator: (words) =>
			words.includes("nur") && words.includes("sondern"),
		allowedTwoWordNegativeLocutionWords: ALLOWED_TWO_WORD_NEG_DE,
		shouldSwapVerbalHeadDep: (dep, head) => {
			const dw = dep.word.toLowerCase();
			const hw = head.word.toLowerCase();
			return (
				!particleForms.has(dw) &&
				(DE_SEIN_FORMS.has(hw) ||
					DE_HABEN_FORMS.has(hw) ||
					DE_WERDEN_FORMS.has(hw) ||
					DE_LASSEN_FORMS.has(hw) ||
					DE_RECIPIENT_AUX_FORMS.has(hw)) &&
				!DE_SEIN_FORMS.has(dw) &&
				!DE_HABEN_FORMS.has(dw) &&
				!DE_WERDEN_FORMS.has(dw) &&
				!seinParticiples.has(hw)
			);
		},
		vetoAtomic: (params) => vetoGermanAtomic(params),
		filterLocutionMembers: (sentence, clauseOf, members) =>
			members.filter((id) => {
				const piece = sentence.pieces[id - 1];
				if (!piece) return false;
				return objectPronounSubject.has(foldedText(piece))
					? isGermanClauseCoreferent(sentence, clauseOf, piece)
					: true;
			}),
		inferVerbSubkind: inferGermanVerbSubkind,
		isNonMainVerbSatellite: (piece) => {
			const w = piece.word.toLowerCase();
			return (
				DE_SEIN_FORMS.has(w) ||
				DE_HABEN_FORMS.has(w) ||
				DE_WERDEN_FORMS.has(w) ||
				reflexiveForms.has(foldedText(piece)) ||
				expletiveForms.has(foldedText(piece)) ||
				DE_GOV_PREPS.has(w) ||
				particleForms.has(w) ||
				w === "zu" ||
				w === "nicht"
			);
		},
		trimCorrelator: trimGermanCorrelator,
		expandCorrelatorMembers: expandGermanCorrelator,

		perfectAuxCriteria: DE_PERFECT_AUX_CRITERIA,
		activePerfectHabenKey: "haben",
		lassenVerbLabel: "lassen",
		isStateAmbiguous: (dep, head, subkind) => {
			if (subkind === "state-ambiguous") return true;
			const dw = dep.word.toLowerCase();
			const hw = head.word.toLowerCase();
			return (
				(DE_SEIN_FORMS.has(dw) || DE_HABEN_FORMS.has(dw)) &&
				!seinParticiples.has(dw) &&
				DE_PARTICIPLE_SHAPE.test(hw) &&
				!DE_CLOSED_VERB_FORMS.has(hw)
			);
		},
		isParticlePrepClash: (sentence, dep, subkind) =>
			(subkind === "separable-particle" ||
				subkind === "phrasal-particle") &&
			inventory.isAdposition(dep.surface) &&
			dep.fusedWord === undefined &&
			opensPhrase(sentence, inventory, dep),
		needsArticleCheck: (origin, dep, head) =>
			origin === "borderline" ||
			(!isGermanFusedArticle(dep) &&
				(head.id - dep.id > 4 || !nounLike(head))),
		articleCheckPrompt: (dep, head) =>
			`In \`sentence\`, is ${pieceRef(dep)} the article of the noun phrase headed by ${pieceRef(head)}, rather than a relative/demonstrative pronoun or the article of a different noun?`,
		phraseSnippet: (sentence, prep) => {
			const ids = [prep.id];
			for (const next of sentence.pieces.slice(prep.id, prep.id + 5)) {
				if (next.clause !== prep.clause) break;
				ids.push(next.id);
				if (
					nounLike(next) ||
					/^\p{N}/u.test(next.text) ||
					PERSONAL_PRONOUNS_DE.has(next.word.toLowerCase())
				) {
					return ids;
				}
			}
			return ids.length > 1 ? ids : [prep.id];
		},
		canBeLiteralIdiomVerb: (piece) => {
			const pw = piece.word.toLowerCase();
			return (
				/^\p{Ll}/u.test(piece.text) &&
				!nounLike(piece) &&
				!isArticle(piece) &&
				!inventory.isAdposition(piece.surface) &&
				!reflexiveForms.has(foldedText(piece)) &&
				pw !== "zu" &&
				pw !== "nicht"
			);
		},
		canBeLiteralIdiomNoun: (piece) => nounLike(piece),

		addRescueQuestions: (params) =>
			addGermanRescueQuestions({ inventory, ...params }),

		structuralUnitRoute: deStructuralRoute,
		canonicalSpelledApartName: (sentence, members) => {
			const apart = members
				.map((id) => sentence.pieces[id - 1]?.word.toLowerCase() ?? "")
				.join(" ");
			return (
				DE_SPELLED_APART_MAP.get(apart) ??
				wordingOfIds(sentence, members)
			);
		},
		nearestClauseModalPassiveRefl: (
			sentence,
			clauseOf,
			pieceId,
			isOpen,
		) => {
			const cid =
				clauseOf.get(pieceId) ?? sentence.pieces[pieceId - 1]?.clause;
			return sentence.pieces
				.filter(
					(other) =>
						(clauseOf.get(other.id) ?? other.clause) === cid &&
						other.word.toLowerCase() === "sich" &&
						isOpen(other.id),
				)
				.sort(
					(a, b) =>
						Math.abs(a.id - pieceId) - Math.abs(b.id - pieceId),
				)[0]?.id;
		},
		strandedSplitAdverbs: (sentence, bracketClauseOf, isOpen) => {
			const found: {
				readonly members: readonly number[];
				readonly name: string;
			}[] = [];
			const { pieces } = sentence;
			for (const tail of pieces) {
				const bc = bracketClauseOf.get(tail.id);
				if (
					!strandedTails.has(tail.word.toLowerCase()) ||
					tail.fusedWord !== undefined ||
					!isOpen(tail.id) ||
					pieces.some(
						(other) =>
							other.id > tail.id &&
							bracketClauseOf.get(other.id) === bc,
					)
				) {
					continue;
				}
				const head = pieces
					.filter(
						(other) =>
							other.id < tail.id &&
							bracketClauseOf.get(other.id) === bc &&
							other.fusedWord === undefined &&
							isOpen(other.id) &&
							splitAdverbForm(
								other.word.toLowerCase(),
								tail.word.toLowerCase(),
							) !== undefined,
					)
					.at(-1);
				if (head) {
					found.push({
						members: [head.id, tail.id],
						name:
							splitAdverbForm(
								head.word.toLowerCase(),
								tail.word.toLowerCase(),
							) ?? "",
					});
				}
			}
			return found;
		},
		absorbLocutionNeighbors: (params) =>
			absorbGermanLocutionNeighbors(inventory, params),
		repairStrandedFusedArticles: repairGermanStrandedFusedArticles,
		binomialWords: BINOMIAL_WORDS_DE,
		contiguousWordIsLexeme: false,
		overrideMultiPieceRoute: ({
			sentence,
			group,
			family,
			verbComplexPieces,
			probabilities,
		}) => {
			if (family !== "Locution") return undefined;
			const nonSat = group.filter((id) => !verbComplexPieces.has(id));
			const prefixes = nonSat.filter((id) => {
				const piece = sentence.pieces[id - 1];
				return (
					piece !== undefined &&
					piece.fusedWord === undefined &&
					DE_SEPARABLE_PREFIXES.has(piece.word.toLowerCase())
				);
			});
			const verbShare = probabilities["Lexeme/VERB"] ?? 0;
			const topLexIsVerb =
				verbShare > 0 &&
				Object.entries(probabilities).every(
					([k, v]) =>
						k === "Lexeme/VERB" ||
						!k.startsWith("Lexeme/") ||
						v < verbShare,
				);
			return nonSat.length === 2 && prefixes.length === 1 && topLexIsVerb
				? "Lexeme/VERB"
				: undefined;
		},
		keepAdjacentInterjectionsApart: answerBeforeFormula,
		mergeAdjacentInterjections: true,

		createPlanState: (sentence): DePlanState => ({
			identityCandidates: new Map(),
			closedQuestionIds: new Set(),
			abbreviationIds: new Set(),
			fusedPreps: fusedPrepositions(sentence),
		}),
		mergePlanStates: (base, extra): DePlanState => ({
			identityCandidates: new Map([
				...base.identityCandidates,
				...extra.identityCandidates,
			]),
			closedQuestionIds: new Set([
				...base.closedQuestionIds,
				...extra.closedQuestionIds,
			]),
			abbreviationIds: new Set([
				...base.abbreviationIds,
				...extra.abbreviationIds,
			]),
			fusedPreps: base.fusedPreps,
		}),
		singletonRoutes: {
			addQuestions: ({ sentence, piece, questions, planState }) =>
				addDeSingletonQuestions(
					inventory,
					sentence,
					piece,
					questions,
					planState,
				),
			resolveRoute: ({ sentence, piece, answers, planState }) =>
				resolveDeSingletonRoute(sentence, piece, answers, planState),
			identityOf: ({ piece, answers, routeKey, planState }) => {
				const idCands = planState.identityCandidates.get(piece.id);
				const idAns = answers[`id_${piece.id}`];
				if (!idCands || idAns?.type !== "choice") return undefined;
				return deStoredIdentity(
					idCands,
					idAns.choice,
					idAns.probabilities,
					routeKey,
				);
			},
		},
	};
}
