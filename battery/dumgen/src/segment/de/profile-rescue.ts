/**
 * Step 2b symmetric recall-rescue builders for `germanProfile` (Dumgen ADR 0010).
 * Kept separate from `profile.ts` and `profile-lexicon.ts` so every module stays
 * small and easy to audit.
 */
import { choice, noul } from "../ask.js";
import {
	DE_PERFECT_AUX_CRITERIA,
	pieceRef,
	VERB_STATE_CRITERIA,
} from "../engine/criteria.js";
import type { PrePassRoleSets } from "../engine/profile.js";
import {
	type EnginePiece,
	type EngineSentence,
	isPureNumber,
	isPureSymbol,
	type PrePassResult,
	type QuestionMap,
	type RescueChoiceSpec,
	type RescuePairSpec,
} from "../engine/types.js";
import { pairKey } from "../partition.js";
import {
	expletiveForms,
	foldedText,
	isArticle,
	isSymbolPiece,
	nounLike,
	particleForms,
	reflexiveForms,
	wasFuerPairs,
} from "./candidates.js";
import { closedClassQuestion, hasFixedRoute } from "./closed-class.js";
import type { GermanInventory } from "./inventory.js";
import {
	oldSpellingCorrelators,
	type PairCandidate,
	pairCandidatesOf,
} from "./pair-candidates.js";
import { opensPhrase } from "./phrase.js";
import {
	DE_GOV_PREPS,
	DE_HABEN_FORMS,
	DE_MODAL_INFINITIVE_OR_PARTICIPLE,
	DE_PARTICIPLE_SHAPE,
	DE_PERFECT_AUXILIARIES,
	DE_SEIN_FORMS,
	DE_WERDEN_FORMS,
	dePrepositionObject,
	isGermanClauseCoreferent,
	isGermanFusedArticle,
	modalForms,
	seinParticiples,
} from "./profile-lexicon.js";

type DeRescueContext = {
	readonly inventory: GermanInventory;
	readonly sentence: EngineSentence;
	readonly prePass: PrePassResult;
	readonly primaryByRole: PrePassRoleSets;
	readonly questions: QuestionMap;
	readonly rescueChoices: RescueChoiceSpec[];
	readonly rescuePairs: RescuePairSpec[];
	readonly skipGovPrepRescue?: boolean;
};

const DE_COORD_CONJS = new Set(["und", "oder", "sowie", "aber", "doch"]);

const sameProposerClause = (
	clauseOf: ReadonlyMap<number, number>,
	a: EnginePiece,
	b: EnginePiece,
): boolean =>
	(clauseOf.get(a.id) ?? a.clause) === (clauseOf.get(b.id) ?? b.clause);

const isClauseFinalOrBeforeCoord = (
	sentence: EngineSentence,
	piece: EnginePiece,
): boolean => {
	const next = sentence.segments
		.slice(piece.segment + 1)
		.find((seg) => seg.kind !== "Whitespace");
	if (!next || next.kind === "Punctuation") return true;
	return DE_COORD_CONJS.has(next.text.toLowerCase());
};

function isPlausibleDeVerbHost(
	ctx: DeRescueContext,
	other: EnginePiece,
	allowModal: boolean,
): boolean {
	if (ctx.prePass.forcedLockedPieces.has(other.id)) return false;
	if (isPureNumber(other.text) || isPureSymbol(other.text)) return false;
	const ow = other.word.toLowerCase();
	if (
		nounLike(other) ||
		isArticle(other) ||
		isSymbolPiece(other) ||
		ctx.inventory.isAdposition(other.surface) ||
		hasFixedRoute(other, ctx.sentence) ||
		(!DE_SEIN_FORMS.has(ow) &&
			ctx.inventory.identityCandidates(other.word).length > 0) ||
		closedClassQuestion(other, ctx.sentence) !== undefined
	) {
		return false;
	}
	return allowModal || !modalForms.has(ow);
}

function rescueDeArticle(ctx: DeRescueContext, piece: EnginePiece): void {
	if (
		!isArticle(piece) ||
		isGermanFusedArticle(piece) ||
		ctx.primaryByRole.article.has(piece.id) ||
		ctx.primaryByRole.particle.has(piece.id)
	) {
		return;
	}
	const hosts = ctx.sentence.pieces
		.filter(
			(other) =>
				other.id > piece.id &&
				other.id <= piece.id + 8 &&
				other.span === piece.span &&
				(sameProposerClause(ctx.prePass.clauseOf, piece, other) ||
					other.clause === piece.clause) &&
				!isSymbolPiece(other) &&
				!ctx.prePass.forcedLockedPieces.has(other.id) &&
				(nounLike(other) ||
					(other.id === piece.id + 1 &&
						/^\p{Ll}/u.test(other.text) &&
						!DE_GOV_PREPS.has(other.word.toLowerCase()))),
		)
		.slice(0, 5);
	if (hosts.length === 0) return;
	const qid = `rs_art_${piece.id}`;
	ctx.questions[qid] = choice(
		`In \`sentence\`, ${pieceRef(piece)} may be the article der/die/das/ein of a noun phrase. Which piece is the head of that phrase: its noun, or the word standing in for an elided noun? Choose none if ${pieceRef(piece)} is a pronoun (relative or demonstrative) or a numeral.`,
		{
			...Object.fromEntries(hosts.map((h) => [`p${h.id}`, h.text])),
			none: "None of these",
		},
	);
	ctx.rescueChoices.push({
		id: qid,
		kind: "article",
		piece: piece.id,
		floor: 0.5,
	});
}

function rescueDeReflexive(ctx: DeRescueContext, piece: EnginePiece): void {
	if (
		!reflexiveForms.has(foldedText(piece)) ||
		!isGermanClauseCoreferent(ctx.sentence, ctx.prePass.clauseOf, piece) ||
		ctx.primaryByRole.reflexive.has(piece.id) ||
		ctx.primaryByRole.inAny.has(piece.id)
	) {
		return;
	}
	const verbHosts = ctx.sentence.pieces
		.filter(
			(other) =>
				other.id !== piece.id &&
				sameProposerClause(ctx.prePass.clauseOf, piece, other) &&
				Math.abs(other.id - piece.id) <= 25 &&
				isPlausibleDeVerbHost(ctx, other, false),
		)
		.slice(0, 8);
	if (verbHosts.length === 0) return;
	const qid = `rs_refl_${piece.id}`;
	ctx.questions[qid] = choice(
		`In \`sentence\`, is ${pieceRef(piece)} the lexical reflexive of a verb? Test it: put an ordinary object (ihn/hem/den Kunden) in its place. If the verb keeps the same meaning, choose none. If the verb keeps this meaning ONLY with the reflexive (sich beeilen, sich schämen, sich erinnern, zich herinneren), which piece is that verb? Choose none also for a dative or reciprocal ('each other').`,
		{
			...Object.fromEntries(verbHosts.map((h) => [`p${h.id}`, h.text])),
			none: "None of these",
		},
	);
	ctx.rescueChoices.push({
		id: qid,
		kind: "reflexive",
		piece: piece.id,
		floor: 0.55,
	});
}

function rescueDeExpletive(ctx: DeRescueContext, piece: EnginePiece): void {
	if (
		!expletiveForms.has(foldedText(piece)) ||
		ctx.primaryByRole.expletive.has(piece.id) ||
		ctx.primaryByRole.inAny.has(piece.id)
	) {
		return;
	}
	const verbHosts = ctx.sentence.pieces
		.filter(
			(other) =>
				other.id !== piece.id &&
				sameProposerClause(ctx.prePass.clauseOf, piece, other) &&
				Math.abs(other.id - piece.id) <= 25 &&
				isPlausibleDeVerbHost(ctx, other, false),
		)
		.slice(0, 8);
	if (verbHosts.length === 0) return;
	const qid = `rs_expl_${piece.id}`;
	ctx.questions[qid] = choice(
		`In \`sentence\`, is ${pieceRef(piece)} a non-referential es that a verb lexically selects (es gibt, es regnet, es geht um, es steht so mit ihr, es handelt sich um)? If so, which piece is that verb? Choose none if it refers to something, anticipates a clause, or only fills the first position.`,
		{
			...Object.fromEntries(verbHosts.map((h) => [`p${h.id}`, h.text])),
			none: "None of these",
		},
	);
	ctx.rescueChoices.push({
		id: qid,
		kind: "expletive",
		piece: piece.id,
		floor: 0.55,
	});
}

function rescueDeParticle(ctx: DeRescueContext, piece: EnginePiece): void {
	const w = piece.word.toLowerCase();
	if (
		!particleForms.has(w) ||
		piece.fusedWord !== undefined ||
		!isClauseFinalOrBeforeCoord(ctx.sentence, piece) ||
		ctx.primaryByRole.particle.has(piece.id) ||
		ctx.primaryByRole.inAny.has(piece.id)
	) {
		return;
	}
	const verbHosts = ctx.sentence.pieces
		.filter(
			(other) =>
				other.id < piece.id &&
				sameProposerClause(ctx.prePass.clauseOf, piece, other) &&
				isPlausibleDeVerbHost(ctx, other, false),
		)
		.slice(0, 8);
	if (verbHosts.length === 0) return;
	const qid = `rs_part_${piece.id}`;
	ctx.questions[qid] = choice(
		`In \`sentence\`, is ${pieceRef(piece)} the separable particle of a verb standing apart from it (zog … an, kam … zurück, macht … klar)? If so, which piece is that verb? Choose none if it is a preposition, an adverb or anything else.`,
		{
			...Object.fromEntries(verbHosts.map((h) => [`p${h.id}`, h.text])),
			none: "None of these",
		},
	);
	ctx.rescueChoices.push({
		id: qid,
		kind: "particle",
		piece: piece.id,
		floor: 0.55,
	});
}

function isDeGovRescueHost(
	ctx: DeRescueContext,
	piece: EnginePiece,
	ownObj: number | undefined,
	other: EnginePiece,
): boolean {
	if (
		other.id === piece.id ||
		other.id === ownObj ||
		!sameProposerClause(ctx.prePass.clauseOf, piece, other) ||
		Math.abs(other.id - piece.id) > 10 ||
		ctx.prePass.forcedLockedPieces.has(other.id)
	) {
		return false;
	}
	const ow = other.word.toLowerCase();
	return (
		!isArticle(other) &&
		!DE_GOV_PREPS.has(ow) &&
		!modalForms.has(ow) &&
		!DE_SEIN_FORMS.has(ow) &&
		!DE_HABEN_FORMS.has(ow) &&
		!DE_WERDEN_FORMS.has(ow) &&
		ow !== "nicht" &&
		ow !== "zu"
	);
}

function rescueDePrep(ctx: DeRescueContext, piece: EnginePiece): void {
	if (ctx.skipGovPrepRescue) return;
	const surface = piece.surface.toLowerCase();
	if (
		!DE_GOV_PREPS.has(surface) ||
		piece.fusedWord !== undefined ||
		!opensPhrase(ctx.sentence, ctx.inventory, piece) ||
		ctx.primaryByRole.prep.has(piece.id) ||
		ctx.primaryByRole.inAny.has(piece.id)
	) {
		return;
	}
	const sameLemmaInClause = ctx.prePass.candidates.some((cand) => {
		if (cand.relation !== "governed-prep" || cand.dependent === null) {
			return false;
		}
		const depPiece = ctx.sentence.pieces[cand.dependent - 1];
		return (
			depPiece !== undefined &&
			depPiece.surface.toLowerCase() === surface &&
			sameProposerClause(ctx.prePass.clauseOf, piece, depPiece)
		);
	});
	if (sameLemmaInClause) return;
	const ownObj = dePrepositionObject(ctx.sentence, piece)?.id;
	const govHosts = ctx.sentence.pieces
		.filter((other) => isDeGovRescueHost(ctx, piece, ownObj, other))
		.sort((a, b) => Math.abs(a.id - piece.id) - Math.abs(b.id - piece.id))
		.slice(0, 4);
	if (govHosts.length === 0) return;
	const qid = `rs_prep_${piece.id}`;
	ctx.questions[qid] = choice(
		`In \`sentence\`, does a verb, adjective or noun lexically govern ${pieceRef(piece)} as its required prepositional complement (E-VALBU valency: replaceable by da(r)-/er-+prep, NOT dort/dorthin, e.g. warten auf, denken an, abhängig von, Angst vor, wachten op, trots op)? Choose none for free prepositions of place, direction, time, cause, manner, instrument, or passive agent.`,
		{
			...Object.fromEntries(govHosts.map((h) => [`p${h.id}`, h.text])),
			none: "None of these",
		},
	);
	ctx.rescueChoices.push({
		id: qid,
		kind: "preposition",
		piece: piece.id,
		floor: 0.6,
	});
}

function rescueDeAuxiliary(ctx: DeRescueContext, piece: EnginePiece): void {
	const w = piece.word.toLowerCase();
	const isAuxTrigger =
		DE_PERFECT_AUXILIARIES.has(w) ||
		(DE_WERDEN_FORMS.has(w) && !seinParticiples.has(w));
	if (
		!isAuxTrigger ||
		ctx.primaryByRole.aux.has(piece.id) ||
		ctx.primaryByRole.inAny.has(piece.id)
	) {
		return;
	}
	const allTargets = ctx.sentence.pieces
		.filter((other) => {
			if (
				other.id === piece.id ||
				!sameProposerClause(ctx.prePass.clauseOf, piece, other) ||
				!isPlausibleDeVerbHost(ctx, other, true)
			) {
				return false;
			}
			const ow = other.word.toLowerCase();
			if (DE_SEIN_FORMS.has(w)) {
				return DE_PARTICIPLE_SHAPE.test(ow) || seinParticiples.has(ow);
			}
			if (DE_HABEN_FORMS.has(w)) {
				return (
					DE_PARTICIPLE_SHAPE.test(ow) ||
					DE_MODAL_INFINITIVE_OR_PARTICIPLE.has(ow)
				);
			}
			return DE_PARTICIPLE_SHAPE.test(ow) || /n$/u.test(ow);
		})
		.slice(0, 4);
	// In German IPP clusters (`hat geschrieben werden müssen`, `wird geschrieben haben müssen`),
	// the inner infinitive aux (`werden`/`haben`) attaches to its preceding participle, whereas
	// the outer finite auxiliary attaches to the clause-final modal infinitive.
	const prev = ctx.sentence.pieces[piece.id - 2];
	const next = ctx.sentence.pieces[piece.id];
	const isInnerIppInfinitive =
		(w === "werden" || w === "haben") &&
		prev !== undefined &&
		next !== undefined &&
		sameProposerClause(ctx.prePass.clauseOf, piece, prev) &&
		sameProposerClause(ctx.prePass.clauseOf, piece, next) &&
		DE_PARTICIPLE_SHAPE.test(prev.word.toLowerCase()) &&
		DE_MODAL_INFINITIVE_OR_PARTICIPLE.has(next.word.toLowerCase());
	const ippModals = isInnerIppInfinitive
		? []
		: allTargets.filter((other) => {
				const beforeOther = ctx.sentence.pieces[other.id - 2];
				const pw = beforeOther?.word.toLowerCase() ?? "";
				return (
					beforeOther !== undefined &&
					beforeOther.id !== piece.id &&
					DE_MODAL_INFINITIVE_OR_PARTICIPLE.has(
						other.word.toLowerCase(),
					) &&
					(pw === "werden" || pw === "haben")
				);
			});
	const verbTargets = isInnerIppInfinitive
		? allTargets.filter((other) => other.id === prev.id)
		: ippModals.length > 0
			? ippModals
			: allTargets;
	if (verbTargets.length === 0) return;
	const qid = `rs_aux_${piece.id}`;
	ctx.questions[qid] = choice(
		`In \`sentence\`, is ${pieceRef(piece)} an auxiliary forming the perfect, future, conditional, or passive of another verb? If so, which piece is that participle or infinitive? Choose none if ${pieceRef(piece)} is a standalone main verb or copula before a predicative adjective/state.`,
		{
			...Object.fromEntries(verbTargets.map((h) => [`p${h.id}`, h.text])),
			none: "None of these",
		},
	);
	ctx.rescueChoices.push({
		id: qid,
		kind: "auxiliary",
		piece: piece.id,
		floor: 0.55,
	});
	if (!DE_SEIN_FORMS.has(w)) return;
	for (const vt of verbTargets) {
		const sqid = `a_state_${piece.id}_${vt.id}`;
		if (!(sqid in ctx.questions)) {
			ctx.questions[sqid] = choice(
				`In \`sentence\`, ${pieceRef(piece)} stands with the participle ${pieceRef(vt)}. Does the clause report an event or describe a state?`,
				VERB_STATE_CRITERIA,
			);
		}
		const pqid = `a_paux_${piece.id}_${vt.id}`;
		if (!(pqid in ctx.questions)) {
			ctx.questions[pqid] = choice(
				`In \`sentence\`, ${pieceRef(vt)} is the participle of a verb. In the sense it has here, which auxiliary does that verb take in its perfect, in an active clause?`,
				DE_PERFECT_AUX_CRITERIA,
			);
		}
	}
}

function isDiscontinuousSoDass(pair: PairCandidate): boolean {
	return (
		pair.kind === "correlator" &&
		(pair.name === "so … dass" || pair.name === "so … daß") &&
		pair.right.id > pair.left.id + 1
	);
}

function pairRescuePrompt(pair: PairCandidate): string {
	switch (pair.kind) {
		case "split-adverb":
			return `In \`sentence\`, do ${pieceRef(pair.left)} and ${pieceRef(pair.right)} together form the split adverb ${pair.name} (as Da … von is davon, Wo … hin is wohin)?`;
		case "correlator":
			if (isDiscontinuousSoDass(pair)) {
				return `In \`sentence\`, do ${pieceRef(pair.left)} and ${pieceRef(pair.right)} form a true CONSECUTIVE RESULT correlator ("so [high degree] that [as a consequence] …", e.g. "er sprach so leise, dass niemand ihn hörte")? Answer LOW (near 0) if "${pair.right.text}" simply opens a subject/object complement clause of the predicate (e.g. "es war nicht so wahrscheinlich/klar/sicher, dass …" where removing "${pair.left.text}" keeps the clause grammatical).`;
			}
			return `In \`sentence\`, do ${pieceRef(pair.left)} and ${pieceRef(pair.right)} together form the fixed conjunction ${pair.name}?`;
		case "circumposition":
			return `In \`sentence\`, do ${pieceRef(pair.left)} and ${pieceRef(pair.right)} together form one circumposition around a phrase (von … an, an … vorbei, über … hinaus, um … willen), rather than ${pieceRef(pair.right)} being a verb's particle or an adverb?`;
		case "spelled-apart":
			return `In \`sentence\`, are ${pieceRef(pair.left)} and ${pieceRef(pair.right)} the preposition ${pair.name} written as two words (auf Grund des Wetters is aufgrund, mit Hilfe seines Bruders is mithilfe), rather than a preposition and a noun used literally?`;
		case "name":
			return `In \`sentence\`, are ${pieceRef(pair.left)} and ${pieceRef(pair.right)} parts of one multiword proper name (Johann Wolfgang von Goethe, Hans Castorps, New York), rather than a title or common noun next to a name, or two separate names?`;
	}
}

function collectExtraDePairs(sentence: EngineSentence): PairCandidate[] {
	const extra: PairCandidate[] = [];
	const { pieces } = sentence;
	for (let i = 0; i < pieces.length; i++) {
		const a = pieces[i];
		if (!a) continue;
		const aw = a.word.toLowerCase();
		const next = pieces[i + 1];
		if (
			aw === "wenn" &&
			next &&
			next.word.toLowerCase() === "auch" &&
			a.span === next.span
		) {
			extra.push({
				kind: "correlator",
				left: a,
				right: next,
				name: "wenn auch",
			});
		}
		if (aw !== "desto" && aw !== "umso") continue;
		for (let j = i + 1; j < pieces.length; j++) {
			const b = pieces[j];
			if (
				b &&
				b.word.toLowerCase() === "je" &&
				b.id - a.id <= 20 &&
				b.span === a.span
			) {
				extra.push({
					kind: "correlator",
					left: a,
					right: b,
					name: `${aw} … je`,
				});
			}
		}
	}
	return extra;
}

function rescueDeStructuralPairs(ctx: DeRescueContext): void {
	const codePairs: PairCandidate[] = [
		...pairCandidatesOf(ctx.sentence, ctx.inventory),
		...oldSpellingCorrelators(ctx.sentence),
		...collectExtraDePairs(ctx.sentence),
	];
	const seen = new Set<string>();
	for (const pair of codePairs) {
		const pk = pairKey(pair.left.id, pair.right.id);
		const dedupeKey = `${pair.kind}:${pk}`;
		if (
			ctx.primaryByRole.pairKeys.has(pk) ||
			seen.has(dedupeKey) ||
			ctx.prePass.forcedLockedPieces.has(pair.left.id) ||
			ctx.prePass.forcedLockedPieces.has(pair.right.id)
		) {
			continue;
		}
		seen.add(dedupeKey);
		const qid = `rs_pair_${pair.kind}_${pair.left.id}_${pair.right.id}`;
		ctx.questions[qid] = noul(pairRescuePrompt(pair));
		ctx.rescuePairs.push({
			id: qid,
			kind: pair.kind,
			members: [pair.left.id, pair.right.id],
			name: pair.name,
			floor:
				pair.kind === "circumposition" || isDiscontinuousSoDass(pair)
					? 0.75
					: pair.kind === "name"
						? 0.55
						: 0.5,
		});
	}

	for (const [was, fuer] of wasFuerPairs(ctx.sentence)) {
		if (ctx.primaryByRole.pairKeys.has(pairKey(was.id, fuer.id))) continue;
		const qid = `rs_pair_wasfuer_${was.id}_${fuer.id}`;
		ctx.questions[qid] = noul(
			`In \`sentence\`, do ${pieceRef(was)} and ${pieceRef(fuer)} together form was für, asking or exclaiming what kind of thing or person (Was für ein Auto fährst du? Was hast du für ein Auto?), rather than was standing on its own and für being a preposition?`,
		);
		ctx.rescuePairs.push({
			id: qid,
			kind: "was-fuer",
			members: [was.id, fuer.id],
			name: "was … für",
			floor: 0.5,
		});
	}
}

/** Populates German Step 2b clause-scoped rescue questions onto `questions`. */
export function addGermanRescueQuestions(ctx: DeRescueContext): void {
	for (const piece of ctx.sentence.pieces) {
		if (ctx.prePass.forcedLockedPieces.has(piece.id)) continue;
		rescueDeArticle(ctx, piece);
		rescueDeReflexive(ctx, piece);
		rescueDeExpletive(ctx, piece);
		rescueDeParticle(ctx, piece);
		rescueDePrep(ctx, piece);
		rescueDeAuxiliary(ctx, piece);
	}
	rescueDeStructuralPairs(ctx);
}
