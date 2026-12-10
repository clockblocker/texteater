/**
 * Step 2b planner for the unified `segment.inUnits` engine: builds ONE single
 * batched jev request (`audit-rescue-route`) combining:
 *   1. Relation-dispatched Dumcorpus Rule audits on primary & borderline items
 *      plus same-lemma governed-preposition duels;
 *   2. Clause-scoped symmetric recall-rescue on orphaned triggers & structural
 *      pair anchors (supplied by the language profile);
 *   3. Speculative narrowed routing + closed-class identity & clash tests.
 */
import type * as Dumling from "dumling/types";
import { choice, noul } from "../ask.js";
import {
	collectPrimaryRoleSets,
	queueSpeculativeRoutes,
} from "./audit-speculative.js";
import {
	expletiveAuditQuestion,
	FIXED_MEMBER_CRITERIA,
	GOVERNED_PREP_CRITERIA,
	governedPrepAuditQuestion,
	joinPieceRefs,
	LITERAL_IDIOM_CRITERIA,
	pieceGloss,
	pieceRef,
	reflexiveAuditQuestion,
	SAYING_CRITERIA,
	VERB_LASSEN_CRITERIA,
	VERB_RECIPIENT_CRITERIA,
	VERB_STATE_CRITERIA,
	wordingOfIds,
} from "./criteria.js";
import type { LanguageSegmentationProfile } from "./profile.js";
import {
	type AuditQuestionKind,
	type DuelSpec,
	type EnginePiece,
	type EngineSentence,
	type NormalizedCandidate,
	type PrePassResult,
	type QuestionMap,
	type RescueChoiceSpec,
	type RescuePairSpec,
	type SpeculativeRouteSpec,
	STRUCTURAL_RELATIONS,
	type StateRecord,
	type Step2bPlan,
} from "./types.js";

type MutableAuditPlan = {
	readonly questions: QuestionMap;
	readonly duels: DuelSpec[];
	readonly locutionLiteralChecks: Map<string, string>;
	readonly locutionMemberChecks: Map<
		string,
		{ readonly qid: string; readonly chunk: readonly number[] }[]
	>;
	readonly auditQuestionOf: Map<
		string,
		{
			readonly kind: AuditQuestionKind;
			readonly qid: string;
			readonly auxQid?: string;
		}
	>;
	readonly govByHostLemma: Map<
		string,
		{
			readonly host: number;
			readonly lemma: string;
			readonly preps: number[];
		}
	>;
};

export function addRouteQuestionForGroup<
	L extends Dumling.Language,
	PlanState,
>(params: {
	readonly profile: LanguageSegmentationProfile<L, PlanState>;
	readonly sentence: EngineSentence;
	readonly spec: SpeculativeRouteSpec;
	readonly questions: QuestionMap;
	readonly planState: PlanState;
}): void {
	const { profile, sentence, spec, questions, planState } = params;
	const { group, family, narrowedKeys } = spec;
	if (group.length === 1) {
		const id = group[0];
		const piece = id !== undefined ? sentence.pieces[id - 1] : undefined;
		if (!piece) return;
		profile.singletonRoutes.addQuestions({
			sentence,
			piece,
			questions,
			planState,
		});
		return;
	}
	const rId = `r_${group.join("_")}`;
	if (rId in questions) return;
	const keys =
		narrowedKeys && narrowedKeys.length >= 2
			? narrowedKeys
			: family === "Locution"
				? profile.routeKeys("locution-only")
				: profile.routeKeys("lexeme-multi");
	questions[rId] = choice(
		`In \`sentence\`, the pieces ${joinPieceRefs(sentence, group)} ("${wordingOfIds(sentence, group)}") together form one ${family} unit. Which route does that whole unit take?`,
		profile.routeCriteria(keys),
	);
}

function addVerbalAudit<L extends Dumling.Language, P>(
	profile: LanguageSegmentationProfile<L, P>,
	sentence: EngineSentence,
	cand: NormalizedCandidate,
	dp: EnginePiece,
	hp: EnginePiece,
	out: MutableAuditPlan,
): void {
	const dependent = dp.id;
	const head = hp.id;
	if (profile.isStateAmbiguous?.(dp, hp, cand.verbSubkind) ?? false) {
		const qid = `a_state_${dependent}_${head}`;
		out.questions[qid] = choice(
			`In \`sentence\`, ${pieceRef(dp)} stands with the participle ${pieceRef(hp)}. Does the clause report an event or describe a state?`,
			VERB_STATE_CRITERIA,
		);
		let auxQid: string | undefined;
		if (profile.isSeinLike?.(dp) && profile.perfectAuxCriteria) {
			auxQid = `a_paux_${dependent}_${head}`;
			out.questions[auxQid] = choice(
				`In \`sentence\`, ${pieceRef(hp)} is the participle of a verb. In the sense it has here, which auxiliary does that verb take in its perfect, in an active clause?`,
				profile.perfectAuxCriteria,
			);
		}
		out.auditQuestionOf.set(cand.key, {
			kind: "state",
			qid,
			...(auxQid ? { auxQid } : {}),
		});
		return;
	}
	if (
		cand.verbSubkind === "causative-lassen" ||
		cand.verbSubkind === "modal-passive" ||
		(profile.isLassenLike?.(dp) ?? false)
	) {
		const qid = `a_lassen_${dependent}_${head}`;
		out.questions[qid] = choice(
			`In \`sentence\`, ${pieceRef(dp)} may be ${profile.lassenVerbLabel ?? dp.word.toLowerCase()} with the infinitive ${pieceRef(hp)}. Which use is it?`,
			VERB_LASSEN_CRITERIA,
		);
		out.auditQuestionOf.set(cand.key, { kind: "lassen", qid });
		return;
	}
	if (
		cand.verbSubkind === "recipient-passive" ||
		(profile.isRecipientAux?.(dp) ?? false)
	) {
		const qid = `a_recip_${dependent}_${head}`;
		out.questions[qid] = choice(
			`In \`sentence\`, ${pieceRef(dp)} may combine with the participle ${pieceRef(hp)}. Which use is it?`,
			VERB_RECIPIENT_CRITERIA,
		);
		out.auditQuestionOf.set(cand.key, { kind: "recipient", qid });
		return;
	}
	if (
		profile.isParticlePrepClash?.(sentence, dp, cand.verbSubkind) ??
		false
	) {
		const qid = `a_gov_${dependent}_${head}`;
		const snippet = profile.phraseSnippet(sentence, dp);
		const opens =
			snippet.length > 1
				? ` ${pieceRef(dp)} may open "${wordingOfIds(sentence, snippet)}".`
				: "";
		out.questions[qid] = choice(
			`In \`sentence\`,${opens} Is ${pieceRef(dp)} a separable verb particle or governed preposition of ${pieceRef(hp)}, or is ${pieceRef(dp)} a free preposition?`,
			GOVERNED_PREP_CRITERIA,
		);
		out.auditQuestionOf.set(cand.key, { kind: "particle-prep", qid });
		return;
	}
	if (cand.origin === "borderline") {
		const qid = `a_noul_vc_${dependent}_${head}`;
		const desc =
			cand.verbSubkind === "separable-particle" ||
			cand.verbSubkind === "phrasal-particle"
				? `In \`sentence\`, is ${pieceRef(dp)} the separable/phrasal verb particle of ${pieceRef(hp)}, forming one single lexical verb with it (rather than an independent adverb or free preposition)?`
				: `In \`sentence\`, is ${pieceRef(dp)} an auxiliary forming a compound tense or passive directly with ${pieceRef(hp)} (not a modal verb, copula, or separate verb)?`;
		out.questions[qid] = noul(desc);
		out.auditQuestionOf.set(cand.key, { kind: "noul", qid });
	}
}

function addLocutionAudit<L extends Dumling.Language, P>(
	profile: LanguageSegmentationProfile<L, P>,
	sentence: EngineSentence,
	cand: NormalizedCandidate,
	cIdx: number,
	out: MutableAuditPlan,
): void {
	const { pieces } = sentence;
	const { members, head } = cand;
	const chunks = cand.subMembers ?? [members];
	const wholeWording = wordingOfIds(sentence, members);
	if (chunks.length >= 2) {
		const checks: {
			readonly qid: string;
			readonly chunk: readonly number[];
		}[] = [];
		for (const chunk of chunks) {
			const other = members.filter((id) => !chunk.includes(id));
			if (other.length === 0) continue;
			const qid = `a_loc_${cIdx}_m_${chunk.join("_")}`;
			const chunkWording = wordingOfIds(sentence, chunk);
			const otherWording = wordingOfIds(sentence, other);
			out.questions[qid] = choice(
				`In \`sentence\`, ${joinPieceRefs(sentence, chunk)} ("${chunkWording}") may belong with ${joinPieceRefs(sentence, other)} ("${otherWording}") to one established multiword expression, "${wholeWording}". What is "${chunkWording}" there? A word's article, auxiliary, particle or reflexive counts with that word.`,
				FIXED_MEMBER_CRITERIA,
			);
			checks.push({ qid, chunk });
		}
		out.locutionMemberChecks.set(cand.key, checks);
	}

	const addFallbackLocutionAudit = () => {
		if (chunks.length >= 2) return;
		const qid = `a_noul_loc_${cIdx}`;
		out.questions[qid] = noul(
			`In \`sentence\`, do ${joinPieceRefs(sentence, members)} ("${wholeWording}") form one established fixed multiword expression, idiom, support-verb collocation, or routine formula (rather than an ordinary literal or compositional phrase like "zum Frühstück" or "von der Seite")?`,
		);
		out.auditQuestionOf.set(cand.key, { kind: "noul", qid });
	};

	if (!profile.canBeLiteralIdiomVerb || !profile.canBeLiteralIdiomNoun) {
		addFallbackLocutionAudit();
		return;
	}
	const isIdiomVerb = profile.canBeLiteralIdiomVerb;
	const isIdiomNoun = profile.canBeLiteralIdiomNoun;
	const prepInLoc = members.find((id) => {
		const piece = pieces[id - 1];
		return piece !== undefined && profile.isAdposition(piece);
	});
	const nounInLoc = members.find((id) => {
		const piece = pieces[id - 1];
		return piece !== undefined && isIdiomNoun(piece, id, prepInLoc, head);
	});
	const verbId =
		head !== null
			? head
			: (members.find((id) => {
					if (id === prepInLoc || id === nounInLoc) return false;
					const piece = pieces[id - 1];
					return piece !== undefined && isIdiomVerb(piece);
				}) ?? null);
	if (
		verbId === null ||
		prepInLoc === undefined ||
		nounInLoc === undefined ||
		nounInLoc <= prepInLoc ||
		verbId === prepInLoc ||
		verbId === nounInLoc ||
		(verbId > prepInLoc && verbId < nounInLoc)
	) {
		addFallbackLocutionAudit();
		return;
	}
	const vp = pieces[verbId - 1];
	const pp = pieces[prepInLoc - 1];
	const np = pieces[nounInLoc - 1];
	if (!vp || !pp || !np || !isIdiomVerb(vp)) {
		addFallbackLocutionAudit();
		return;
	}
	const qid = `a_lit_${cIdx}`;
	out.questions[qid] = choice(
		`In \`sentence\`, the verb ${pieceRef(vp)} and the phrase opened by ${pieceRef(pp)} with ${pieceRef(np)} were read as one idiom, "${wholeWording}". Are these words used as that idiom here?`,
		LITERAL_IDIOM_CRITERIA,
	);
	out.locutionLiteralChecks.set(cand.key, qid);
}

function structuralAuditPrompt(
	relation: string,
	refs: string,
	wording: string,
): string {
	switch (relation) {
		case "correlator":
			if (/^so … (?:dass|daß)$/iu.test(wording)) {
				return `In \`sentence\`, do ${refs} form a true CONSECUTIVE RESULT correlator ("so [high degree] that [as a consequence] …", e.g. "er sprach so leise, dass niemand ihn hörte")? Answer LOW (near 0) if the dass/daß-clause simply fills the predicate's subject or object slot (e.g. "es war nicht so wahrscheinlich/klar/sicher, dass …" where removing "so" keeps the dass-clause grammatical).`;
			}
			return `In \`sentence\`, do ${refs} together form the fixed multiword conjunction or correlator "${wording}"?`;
		case "circumposition":
			return `In \`sentence\`, do ${refs} together form one circumposition around a phrase (like von … an, um … willen, an … vorbei), rather than the second word being a verb's particle or independent adverb?`;
		case "split-adverb":
			return `In \`sentence\`, do ${refs} together form one split pronominal or directional adverb (like Da … von = davon, Wo … hin = wohin, er … aan = eraan)?`;
		case "spelled-apart":
			return `In \`sentence\`, are ${refs} a single one-word preposition written as two words (like auf Grund = aufgrund, mit Hilfe = mithilfe, zu Gunsten = zugunsten), rather than a literal preposition and noun?`;
		case "name":
			return `In \`sentence\`, are ${refs} ("${wording}") parts of one single multiword proper name (like Hans Castorps, Deutsche Bank, New York, תל אביב), rather than a title/common noun beside a name or two separate names?`;
		case "construct-compound":
			return `In \`sentence\`, do ${refs} ("${wording}") form one lexicalized compound noun (fixed smichut like בית ספר 'school', עורך דין 'lawyer', תחנת רכבת 'train station'), rather than a productive compositional genitive phrase?`;
		default:
			return `In \`sentence\`, is ${refs} ("${wording}") a noun with its attached possessive clitic ('s / '), rather than a contracted verb ('s = is/has)?`;
	}
}

function addGovPrepAudit<L extends Dumling.Language, P>(
	profile: LanguageSegmentationProfile<L, P>,
	sentence: EngineSentence,
	cand: NormalizedCandidate,
	dp: EnginePiece,
	hp: EnginePiece,
	out: MutableAuditPlan,
): void {
	const qid = `a_gov_${dp.id}_${hp.id}`;
	out.questions[qid] = governedPrepAuditQuestion(
		sentence,
		dp,
		hp,
		profile.phraseSnippet(sentence, dp),
	);
	out.auditQuestionOf.set(cand.key, { kind: "gov", qid });
	const lemma = dp.surface.toLowerCase();
	const dKey = `${hp.id}:${lemma}`;
	const bucket = out.govByHostLemma.get(dKey) ?? {
		host: hp.id,
		lemma,
		preps: [],
	};
	if (!bucket.preps.includes(dp.id)) bucket.preps.push(dp.id);
	out.govByHostLemma.set(dKey, bucket);
}

function addSingleCandidateAudit<L extends Dumling.Language, P>(
	profile: LanguageSegmentationProfile<L, P>,
	sentence: EngineSentence,
	cand: NormalizedCandidate,
	cIdx: number,
	out: MutableAuditPlan,
): void {
	const { pieces } = sentence;
	const { relation, members, head, dependent } = cand;
	const dp = dependent !== null ? pieces[dependent - 1] : undefined;
	const hp = head !== null ? pieces[head - 1] : undefined;

	if (relation === "verbal-complex" && dp && hp) {
		addVerbalAudit(profile, sentence, cand, dp, hp, out);
		return;
	}
	if (relation === "governed-prep" && dp && hp) {
		addGovPrepAudit(profile, sentence, cand, dp, hp, out);
		return;
	}
	if (relation === "lexical-reflexive" && dp && hp) {
		const qid = `a_refl_${dp.id}_${hp.id}`;
		out.questions[qid] = reflexiveAuditQuestion(dp, hp);
		out.auditQuestionOf.set(cand.key, { kind: "refl", qid });
		return;
	}
	if (relation === "expletive" && dp && hp) {
		const qid = `a_expl_${dp.id}_${hp.id}`;
		out.questions[qid] = expletiveAuditQuestion(dp, hp);
		out.auditQuestionOf.set(cand.key, { kind: "expl", qid });
		return;
	}
	if (relation === "locution") {
		addLocutionAudit(profile, sentence, cand, cIdx, out);
		return;
	}
	if (relation === "saying") {
		const qid = `a_say_${members.join("_")}`;
		out.questions[qid] = choice(
			`In \`sentence\`, what is the wording "${wordingOfIds(sentence, members)}"?`,
			SAYING_CRITERIA,
		);
		out.auditQuestionOf.set(cand.key, { kind: "saying", qid });
		return;
	}
	if (STRUCTURAL_RELATIONS.has(relation)) {
		const qid = `a_noul_${relation}_${members.join("_")}`;
		out.questions[qid] = noul(
			structuralAuditPrompt(
				relation,
				joinPieceRefs(sentence, members),
				wordingOfIds(sentence, members),
			),
		);
		out.auditQuestionOf.set(cand.key, { kind: "noul", qid });
		return;
	}
	if (
		relation === "article-head" &&
		dp &&
		hp &&
		profile.needsArticleCheck(cand.origin, dp, hp)
	) {
		const qid = `a_noul_art_${dp.id}_${hp.id}`;
		out.questions[qid] = noul(profile.articleCheckPrompt(dp, hp));
		out.auditQuestionOf.set(cand.key, { kind: "noul", qid });
	}
}

function addGovPrepDuels<L extends Dumling.Language, P>(
	profile: LanguageSegmentationProfile<L, P>,
	sentence: EngineSentence,
	out: MutableAuditPlan,
): void {
	const { pieces } = sentence;
	for (const bucket of out.govByHostLemma.values()) {
		if (bucket.preps.length < 2) continue;
		const rivals = [...bucket.preps].sort((a, b) => a - b);
		const hp = pieces[bucket.host - 1];
		if (!hp) continue;
		const id = `a_duel_${bucket.host}_${rivals.join("_")}`;
		out.questions[id] = choice(
			`In \`sentence\`, ${pieceRef(hp)} takes at most one complement with the preposition "${bucket.lemma}". Which of these phrases is that complement?`,
			{
				...Object.fromEntries(
					rivals.map((rid) => {
						const rp = pieces[rid - 1];
						const snippet = rp
							? profile.phraseSnippet(sentence, rp)
							: [rid];
						return [
							`p${rid}`,
							`"${wordingOfIds(sentence, snippet)}", opened by ${rp ? pieceRef(rp) : `\`pieces.p${rid}\``}`,
						];
					}),
				),
				none: `Neither: ${pieceRef(hp)} governs none of them, as when a phrase only says where a look or a movement goes`,
			},
		);
		out.duels.push({
			id,
			host: bucket.host,
			prepLemma: bucket.lemma,
			rivals,
		});
	}
}

function addCandidateAudits<L extends Dumling.Language, P>(
	profile: LanguageSegmentationProfile<L, P>,
	sentence: EngineSentence,
	candidates: readonly NormalizedCandidate[],
	out: MutableAuditPlan,
): void {
	for (const [cIdx, cand] of candidates.entries()) {
		addSingleCandidateAudit(profile, sentence, cand, cIdx, out);
	}
	addGovPrepDuels(profile, sentence, out);
}

/** Builds the complete Step 2b `audit-rescue-route` batch plan for one sentence. */
export function buildStep2bPlan<
	L extends Dumling.Language,
	PlanState = undefined,
>(
	profile: LanguageSegmentationProfile<L, PlanState>,
	sentence: EngineSentence,
	prePass: PrePassResult,
	options?: { readonly skipGovPrepRescue?: boolean },
): Step2bPlan<PlanState> {
	const state: StateRecord = {
		sentence: sentence.text,
		pieces: Object.fromEntries(
			sentence.pieces.map((p) => [`p${p.id}`, pieceGloss(p)]),
		),
	};
	const questions: QuestionMap = {};
	const audit: MutableAuditPlan = {
		questions,
		duels: [],
		locutionLiteralChecks: new Map(),
		locutionMemberChecks: new Map(),
		auditQuestionOf: new Map(),
		govByHostLemma: new Map(),
	};

	addCandidateAudits(profile, sentence, prePass.candidates, audit);

	const rescueChoices: RescueChoiceSpec[] = [];
	const rescuePairs: RescuePairSpec[] = [];
	const primaryByRole = collectPrimaryRoleSets(prePass);
	profile.addRescueQuestions({
		sentence,
		prePass,
		primaryByRole,
		questions,
		rescueChoices,
		rescuePairs,
		...(options?.skipGovPrepRescue ? { skipGovPrepRescue: true } : {}),
	});

	const askedRouteGroups = new Map<string, SpeculativeRouteSpec>();
	queueSpeculativeRoutes({
		profile,
		sentence,
		prePass,
		audit,
		rescueChoices,
		rescuePairs,
		questions,
		askedRouteGroups,
	});

	const planState = profile.createPlanState(sentence);
	for (const spec of askedRouteGroups.values()) {
		addRouteQuestionForGroup({
			profile,
			sentence,
			spec,
			questions,
			planState,
		});
	}

	return {
		state,
		questions,
		duels: audit.duels,
		rescueChoices,
		rescuePairs,
		locutionLiteralChecks: audit.locutionLiteralChecks,
		locutionMemberChecks: audit.locutionMemberChecks,
		auditQuestionOf: audit.auditQuestionOf,
		askedRouteGroups,
		profilePlanState: planState,
	};
}
