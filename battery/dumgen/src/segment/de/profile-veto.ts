/**
 * German Step 2a hard-rule forced units, atomic vetoes, IPP guards, verbal
 * subkind inference, and correlator trimming/expansion for `germanProfile`.
 */
import type { ForcedClosedResult } from "../engine/profile.js";
import type {
	EnginePiece,
	EngineSentence,
	ForcedClosedUnit,
} from "../engine/types.js";
import type { ProposalRelation, VerbSubkind } from "../proposer.js";
import {
	expletiveForms,
	foldedText,
	fusedSiblings,
	isArticle,
	isSymbolPiece,
	nounLike,
	numberRanges,
	particleForms,
	reflexiveForms,
	superlativeLinks,
} from "./candidates.js";
import {
	DE_BLEIBEN_FORMS,
	DE_CLOSED_VERB_FORMS,
	DE_GOV_PREPS,
	DE_HABEN_FORMS,
	DE_LASSEN_FORMS,
	DE_MODAL_INFINITIVE_OR_PARTICIPLE,
	DE_PARTICIPLE_SHAPE,
	DE_RECIPIENT_AUX_FORMS,
	DE_SCHEINEN_FORMS,
	DE_SEIN_FORMS,
	DE_SEPARABLE_PREFIXES,
	DE_WERDEN_FORMS,
	dePrepositionObject,
	isGermanClauseCoreferent,
	modalForms,
	quantityBisschen,
	seinParticiples,
} from "./profile-lexicon.js";

export const PERSONAL_PRONOUNS_DE = new Set(
	"ich mich mir du dich dir er ihn ihm sie es ihr wir uns euch ihnen sich man".split(
		" ",
	),
);
const DE_PRONOUN_NOT_VERBAL = new Set([
	"ich",
	"du",
	"er",
	"sie",
	"es",
	"wir",
	"ihr",
	"man",
	"wer",
	"was",
	"der",
	"die",
	"das",
	"dieser",
	"diese",
	"dieses",
	"jeder",
	"jede",
	"jedes",
	"kein",
	"keine",
	"alle",
	"alles",
	"nichts",
	"etwas",
	"jemand",
	"niemand",
]);
const DE_POSSESSIVES_OR_DEM = new Set([
	"mein",
	"meine",
	"meinem",
	"meinen",
	"meiner",
	"meines",
	"dein",
	"deine",
	"deinem",
	"deinen",
	"deiner",
	"deines",
	"sein",
	"seine",
	"seinem",
	"seinen",
	"seiner",
	"seines",
	"ihr",
	"ihre",
	"ihrem",
	"ihren",
	"ihrer",
	"ihres",
	"unser",
	"unsere",
	"unserem",
	"unseren",
	"unserer",
	"unseres",
	"euer",
	"eure",
	"eurem",
	"euren",
	"eurer",
	"eures",
	"dieser",
	"diese",
	"dieses",
	"diesem",
	"diesen",
	"jeder",
	"jede",
	"jedes",
	"jedem",
	"jeden",
]);
const DE_ZU_CORRELATOR_OPENERS = new Set(["um", "ohne", "statt", "anstatt"]);
const DE_IPP_INNER_AUX = new Set(["werden", "haben", "sein"]);

function collectGermanSeinChains(
	sentence: EngineSentence,
	bracketClauseOf: ReadonlyMap<number, number>,
	units: ForcedClosedUnit[],
): void {
	const { pieces } = sentence;
	for (const piece of pieces) {
		const w = piece.word.toLowerCase();
		if (!seinParticiples.has(w)) continue;
		const bc = bracketClauseOf.get(piece.id);
		const before = pieces[piece.id - 2];
		if (
			w === "worden" &&
			before &&
			bracketClauseOf.get(before.id) === bc &&
			/^\p{Ll}/u.test(before.text)
		) {
			units.push({
				members: [before.id, piece.id],
				family: "Lexeme",
				verbalRole: "aux",
				lockAll: false,
				source: "sein-chain-worden",
			});
		}
		const aux = pieces
			.filter(
				(other) =>
					bracketClauseOf.get(other.id) === bc &&
					other.id !== piece.id &&
					DE_SEIN_FORMS.has(other.word.toLowerCase()) &&
					!seinParticiples.has(other.word.toLowerCase()),
			)
			.sort(
				(a, b) => Math.abs(a.id - piece.id) - Math.abs(b.id - piece.id),
			)[0];
		if (aux) {
			units.push({
				members: [aux.id, piece.id].sort((a, b) => a - b),
				family: "Lexeme",
				verbalRole: "aux",
				lockAll: false,
				source: "sein-chain",
			});
		}
	}
}

function collectGermanQuantifiersAndCompounds(
	sentence: EngineSentence,
	units: ForcedClosedUnit[],
): void {
	const { pieces } = sentence;
	for (const piece of pieces) {
		const before = pieces[piece.id - 2];
		if (!before || before.clause !== piece.clause) continue;
		const w = piece.word.toLowerCase();
		const bw = before.word.toLowerCase();
		if (
			(quantityBisschen.has(w) && isArticle(before)) ||
			(w === "wenig" && bw === "ein") ||
			(piece.word === "paar" && bw === "ein")
		) {
			units.push({
				members: [before.id, piece.id],
				family: "Lexeme",
				fixedRoute: "Lexeme/PRON",
				lockAll: true,
				source: "quantifier",
			});
		}
	}
	for (let i = 0; i < pieces.length - 1; i++) {
		const art = pieces[i];
		const next = pieces[i + 1];
		if (
			art &&
			next &&
			art.clause === next.clause &&
			isArticle(art) &&
			/^\p{Lu}[\p{L}\p{M}]*-$/u.test(next.text)
		) {
			units.push({
				members: [art.id, next.id],
				family: "Lexeme",
				fixedRoute: "Lexeme/NOUN",
				lockAll: true,
				source: "suspended-compound",
			});
		}
	}
}

export function forcedGermanUnits(
	sentence: EngineSentence,
	bracketClauseOf: ReadonlyMap<number, number>,
): ForcedClosedResult {
	const { pieces } = sentence;
	const units: ForcedClosedUnit[] = [];

	// 1. Infixed-zu (`vor-zu-tragen` -> `[vor, tragen]` + locked `[zu]`)
	for (const [id, run] of fusedSiblings(sentence)) {
		const [first, middle, last] = run;
		if (
			id !== first ||
			run.length !== 3 ||
			first === undefined ||
			middle === undefined ||
			last === undefined ||
			pieces[middle - 1]?.word !== "zu"
		) {
			continue;
		}
		units.push(
			{
				members: [first, last],
				family: "Lexeme",
				verbalRole: "particle",
				lockAll: false,
				source: "infixed-zu",
			},
			{
				members: [middle],
				family: "Lexeme",
				fixedRoute: "Lexeme/PART",
				lockAll: true,
				source: "infixed-zu-part",
			},
		);
	}

	// 2. am + superlative (`am besten`, `am liebsten`)
	for (const [a, b] of superlativeLinks(sentence)) {
		units.push({
			members: [a, b],
			family: "Lexeme",
			narrowedRouteKeys: ["Lexeme/ADJ", "Lexeme/ADV"],
			lockAll: true,
			source: "am-superlative",
		});
	}

	// 3. Number ranges (`drei Komma vierzehn`, `zwölf bis sechzehn`)
	for (const range of numberRanges(sentence)) {
		units.push({
			members: [...range],
			family: "Locution",
			fixedRoute: "Locution/NUM",
			lockAll: true,
			source: "number-range",
		});
	}

	// 4. Quantifiers, suspended-compound completions, and sein-chains
	collectGermanQuantifiersAndCompounds(sentence, units);
	collectGermanSeinChains(sentence, bracketClauseOf, units);

	return { units };
}

function isGermanModalComplexAllowed(
	depWord: string,
	headWord: string,
): boolean {
	if (modalForms.has(depWord) && !modalForms.has(headWord)) return false;
	if (modalForms.has(headWord)) {
		return (
			(DE_HABEN_FORMS.has(depWord) || DE_WERDEN_FORMS.has(depWord)) &&
			DE_MODAL_INFINITIVE_OR_PARTICIPLE.has(headWord)
		);
	}
	return true;
}

function hasFollowingIppModalInClause(
	sentence: EngineSentence,
	clauseOf: ReadonlyMap<number, number>,
	hp: EnginePiece,
): boolean {
	const cid = clauseOf.get(hp.id) ?? hp.clause;
	const next1 = sentence.pieces[hp.id];
	const next2 = sentence.pieces[hp.id + 1];
	if (!next1 || !next2) return false;
	if (
		(clauseOf.get(next1.id) ?? next1.clause) !== cid ||
		(clauseOf.get(next2.id) ?? next2.clause) !== cid
	) {
		return false;
	}
	const w1 = next1.word.toLowerCase();
	const w2 = next2.word.toLowerCase();
	return (
		(w1 === "werden" || w1 === "haben") &&
		DE_MODAL_INFINITIVE_OR_PARTICIPLE.has(w2)
	);
}

function isInnerIppAuxBeforeModal(
	sentence: EngineSentence,
	clauseOf: ReadonlyMap<number, number>,
	aux: EnginePiece,
): boolean {
	const aw = aux.word.toLowerCase();
	if (aw !== "werden" && aw !== "haben") return false;
	const prev = sentence.pieces[aux.id - 2];
	const next = sentence.pieces[aux.id];
	if (!prev || !next) return false;
	const cid = clauseOf.get(aux.id) ?? aux.clause;
	return (
		(clauseOf.get(prev.id) ?? prev.clause) === cid &&
		(clauseOf.get(next.id) ?? next.clause) === cid &&
		DE_PARTICIPLE_SHAPE.test(prev.word.toLowerCase()) &&
		DE_MODAL_INFINITIVE_OR_PARTICIPLE.has(next.word.toLowerCase())
	);
}

function isNonVerbalNounOrPronoun(piece: EnginePiece, word: string): boolean {
	if (DE_PRONOUN_NOT_VERBAL.has(word)) return true;
	return (
		piece.id > 1 &&
		nounLike(piece) &&
		!DE_SEPARABLE_PREFIXES.has(word) &&
		!particleForms.has(word)
	);
}

function vetoGermanVerbalComplex(
	sentence: EngineSentence,
	clauseOf: ReadonlyMap<number, number>,
	dp: EnginePiece,
	hp: EnginePiece,
): boolean {
	const dw = dp.word.toLowerCase();
	const hw = hp.word.toLowerCase();
	if (dw === "zu" && !dp.fusedWord && hp.id === dp.id + 1 && /n$/u.test(hw)) {
		return true;
	}
	if (hw === "zu" && !hp.fusedWord) return true;
	if (isNonVerbalNounOrPronoun(dp, dw) || isNonVerbalNounOrPronoun(hp, hw)) {
		return true;
	}
	if (!isGermanModalComplexAllowed(dw, hw)) return true;
	// In German IPP clusters (`hat geschrieben werden müssen`, `wird geschrieben haben müssen`),
	// the outer finite aux links to the modal, while the inner infinitive aux (`werden`/`haben`)
	// links to its immediately preceding participle — never vice versa.
	if (
		!DE_IPP_INNER_AUX.has(dw) &&
		(DE_HABEN_FORMS.has(dw) || DE_WERDEN_FORMS.has(dw)) &&
		((DE_PARTICIPLE_SHAPE.test(hw) &&
			hasFollowingIppModalInClause(sentence, clauseOf, hp)) ||
			isInnerIppAuxBeforeModal(sentence, clauseOf, hp))
	) {
		return true;
	}
	if (
		DE_MODAL_INFINITIVE_OR_PARTICIPLE.has(hw) &&
		isInnerIppAuxBeforeModal(sentence, clauseOf, dp)
	) {
		return true;
	}
	if (
		DE_SEIN_FORMS.has(dw) &&
		!seinParticiples.has(dw) &&
		!seinParticiples.has(hw) &&
		(nounLike(hp) || !DE_PARTICIPLE_SHAPE.test(hw))
	) {
		return true;
	}
	if (DE_BLEIBEN_FORMS.has(dw) || DE_SCHEINEN_FORMS.has(dw)) return true;
	if (
		DE_WERDEN_FORMS.has(dw) &&
		!seinParticiples.has(dw) &&
		(nounLike(hp) || (!DE_PARTICIPLE_SHAPE.test(hw) && !/n$/u.test(hw)))
	) {
		return true;
	}
	return false;
}

function isPossessedComplexPrepLocution(
	sentence: EngineSentence,
	members: readonly number[],
): boolean {
	if (members.length < 3) return false;
	const first = members[0];
	const last = members[members.length - 1];
	if (first === undefined || last === undefined) return false;
	if (last - first + 1 <= members.length) return false;
	const firstWord = sentence.pieces[first - 1]?.word.toLowerCase() ?? "";
	if (!DE_GOV_PREPS.has(firstWord)) return false;
	const memberSet = new Set(members);
	for (let mid = first + 1; mid < last; mid++) {
		if (memberSet.has(mid)) continue;
		const mw = sentence.pieces[mid - 1]?.word.toLowerCase() ?? "";
		if (DE_POSSESSIVES_OR_DEM.has(mw)) return true;
	}
	return false;
}

export function trimGermanCorrelator(
	sentence: EngineSentence,
	members: readonly number[],
): readonly number[] {
	if (members.length <= 2) return members;
	const first = members[0];
	if (first === undefined) return members;
	const fw = sentence.pieces[first - 1]?.word.toLowerCase() ?? "";
	if (!DE_ZU_CORRELATOR_OPENERS.has(fw)) return members;
	const zuId = members.find(
		(id, idx) =>
			idx > 0 && sentence.pieces[id - 1]?.word.toLowerCase() === "zu",
	);
	return zuId !== undefined ? [first, zuId] : members;
}

function isSingleFusedWordLocution(
	sentence: EngineSentence,
	members: readonly number[],
): boolean {
	if (members.length !== 2) return false;
	const p0 = sentence.pieces[(members[0] ?? 0) - 1];
	const p1 = sentence.pieces[(members[1] ?? 0) - 1];
	return (
		p0 !== undefined &&
		p1 !== undefined &&
		p0.fusedWord !== undefined &&
		p0.fusedWord === p1.fusedWord
	);
}

function hasImmediateDeterminerBeforeHead(
	sentence: EngineSentence,
	dependent: number,
	head: number,
): boolean {
	if (head <= dependent + 1) return false;
	const beforeHead = sentence.pieces[head - 2];
	if (!beforeHead) return false;
	return (
		isArticle(beforeHead) ||
		DE_POSSESSIVES_OR_DEM.has(beforeHead.word.toLowerCase())
	);
}

export function vetoGermanAtomic(params: {
	readonly sentence: EngineSentence;
	readonly clauseOf: ReadonlyMap<number, number>;
	readonly relation: ProposalRelation;
	readonly members: readonly number[];
	readonly head: number | null;
	readonly dependent: number | null;
}): boolean {
	const { sentence, clauseOf, relation, members, head, dependent } = params;
	const dp = dependent !== null ? sentence.pieces[dependent - 1] : undefined;
	const hp = head !== null ? sentence.pieces[head - 1] : undefined;

	if (relation === "article-head") {
		if (
			!dp ||
			!hp ||
			head === null ||
			dependent === null ||
			head <= dependent
		) {
			return true;
		}
		return (
			!isArticle(dp) ||
			isSymbolPiece(hp) ||
			hasImmediateDeterminerBeforeHead(sentence, dependent, head)
		);
	}
	if (relation === "verbal-complex") {
		return (
			!dp || !hp || vetoGermanVerbalComplex(sentence, clauseOf, dp, hp)
		);
	}
	if (relation === "lexical-reflexive") {
		return (
			!dp ||
			head === null ||
			!reflexiveForms.has(foldedText(dp)) ||
			!isGermanClauseCoreferent(sentence, clauseOf, dp)
		);
	}
	if (relation === "expletive") {
		return !dp || head === null || !expletiveForms.has(foldedText(dp));
	}
	if (relation === "governed-prep") {
		if (
			!dp ||
			!hp ||
			head === null ||
			!DE_GOV_PREPS.has(dp.surface.toLowerCase())
		) {
			return true;
		}
		const hw = hp.word.toLowerCase();
		if (
			isArticle(hp) ||
			DE_PRONOUN_NOT_VERBAL.has(hw) ||
			PERSONAL_PRONOUNS_DE.has(hw) ||
			DE_GOV_PREPS.has(hp.surface.toLowerCase())
		) {
			return true;
		}
		return dePrepositionObject(sentence, dp)?.id === head;
	}
	if (relation === "locution") {
		return (
			isSingleFusedWordLocution(sentence, members) ||
			isPossessedComplexPrepLocution(sentence, members)
		);
	}
	return false;
}

export function inferGermanVerbSubkind(
	dep: EnginePiece,
	head: EnginePiece,
	provided: VerbSubkind | null,
): VerbSubkind {
	const depW = dep.word.toLowerCase();
	const headW = head.word.toLowerCase();
	if (DE_LASSEN_FORMS.has(depW)) {
		return provided === "modal-passive"
			? "modal-passive"
			: "causative-lassen";
	}
	if (DE_RECIPIENT_AUX_FORMS.has(depW) && DE_PARTICIPLE_SHAPE.test(headW)) {
		return "recipient-passive";
	}
	if (
		(DE_SEIN_FORMS.has(depW) || DE_HABEN_FORMS.has(depW)) &&
		!seinParticiples.has(depW) &&
		DE_PARTICIPLE_SHAPE.test(headW) &&
		!DE_CLOSED_VERB_FORMS.has(headW)
	) {
		return "state-ambiguous";
	}
	if (
		DE_SEIN_FORMS.has(depW) ||
		DE_HABEN_FORMS.has(depW) ||
		DE_WERDEN_FORMS.has(depW)
	) {
		return provided === "passive" ? "passive" : "auxiliary";
	}
	if (particleForms.has(depW) || DE_SEPARABLE_PREFIXES.has(depW)) {
		return "separable-particle";
	}
	return provided ?? "auxiliary";
}

export function expandGermanCorrelator(
	sentence: EngineSentence,
	members: readonly number[],
	isOpen?: (id: number) => boolean,
): number[] {
	const expanded = new Set(members);
	for (const id of members) {
		const w = sentence.pieces[id - 1]?.word.toLowerCase();
		const next = sentence.pieces[id];
		if (!next || (isOpen && !isOpen(next.id))) continue;
		const nw = next.word.toLowerCase();
		if (
			(w === "nicht" && nw === "nur") ||
			(w === "sondern" && nw === "auch") ||
			(w === "als" && nw === "auch") ||
			(w === "wie" && nw === "auch")
		) {
			expanded.add(next.id);
		}
	}
	return [...expanded].sort((a, b) => a - b);
}
