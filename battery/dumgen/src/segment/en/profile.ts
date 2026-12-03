/**
 * Declarative English `LanguageSegmentationProfile<"en">` for the unified
 * `segment.inUnits` engine (Dumgen ADR 0010). Encodes English article rescue,
 * modal & bare-infinitive `to` vetoes, negation `not`/`n't` guard, phrasal
 * particles, possessive clitics, and Dumling `en` routes.
 */
import type * as Dumling from "dumling/types";
import { choice } from "../ask.js";
import { pieceRef } from "../engine/criteria.js";
import type {
	DeterministicRouteExtras,
	LanguageSegmentationProfile,
	RouteScope,
} from "../engine/profile.js";
import {
	buildEngineSentence,
	type EngineRoute,
	type EngineSentence,
	isPureNumber,
	isPureSymbol,
} from "../engine/types.js";
import { groupKey } from "../partition.js";

const EN_LEXEME_KINDS = [
	"ADJ",
	"ADP",
	"ADV",
	"AUX",
	"CCONJ",
	"DET",
	"INTJ",
	"NOUN",
	"NUM",
	"PART",
	"PRON",
	"PROPN",
	"SCONJ",
	"SYM",
	"VERB",
] as const satisfies readonly Dumling.Kind<"en", "Lexeme">[];

const EN_LOCUTION_KINDS = [
	"ADP",
	"ADV",
	"INTJ",
	"NOUN",
	"SCONJ",
	"VERB",
] as const satisfies readonly Dumling.Kind<"en", "Locution">[];

type EnLexemeKind = (typeof EN_LEXEME_KINDS)[number];
type EnLocutionKind = (typeof EN_LOCUTION_KINDS)[number];
type EnRouteKey =
	| `Lexeme/${EnLexemeKind}`
	| `Locution/${EnLocutionKind}`
	| "Saying/Saying"
	| "Foreign/Foreign";

const EN_SINGLETON_ROUTES: readonly EnRouteKey[] = [
	...EN_LEXEME_KINDS.map((k): EnRouteKey => `Lexeme/${k}`),
	"Foreign/Foreign",
];
const EN_ALL_ROUTES: readonly EnRouteKey[] = [
	...EN_LEXEME_KINDS.map((k): EnRouteKey => `Lexeme/${k}`),
	...EN_LOCUTION_KINDS.map((k): EnRouteKey => `Locution/${k}`),
	"Saying/Saying",
	"Foreign/Foreign",
];
const EN_LEXEME_MULTI_ROUTES: readonly EnRouteKey[] =
	EN_SINGLETON_ROUTES.filter(
		(k) => k.startsWith("Lexeme/") && k !== "Lexeme/PART",
	);
const EN_LOCUTION_ONLY_ROUTES: readonly EnRouteKey[] = EN_ALL_ROUTES.filter(
	(k) => k.startsWith("Locution/"),
);
const EN_ROUTE_SET: ReadonlySet<string> = new Set(EN_ALL_ROUTES);

const EN_ROUTE_MAP: ReadonlyMap<string, EngineRoute<"en">> = new Map<
	string,
	EngineRoute<"en">
>([
	...EN_LEXEME_KINDS.map((kind): readonly [EnRouteKey, EngineRoute<"en">] => [
		`Lexeme/${kind}`,
		{ language: "en", family: "Lexeme", kind },
	]),
	...EN_LOCUTION_KINDS.map(
		(kind): readonly [EnRouteKey, EngineRoute<"en">] => [
			`Locution/${kind}`,
			{ language: "en", family: "Locution", kind },
		],
	),
	["Saying/Saying", { language: "en", family: "Saying", kind: "Saying" }],
	["Foreign/Foreign", { language: "en", family: "Foreign", kind: "Foreign" }],
]);

const EN_ROUTE_DESCRIPTIONS: Readonly<Record<string, string>> = {
	"Lexeme/ADJ":
		"English adjective (attributive, predicative, comparative/superlative, or adjectival participle)",
	"Lexeme/ADP":
		"Free English preposition (in, on, at, of, to before NP, with, by, from, for, under, between)",
	"Lexeme/ADV":
		"English adverb (quickly, very, always, never, here, there, however, therefore, well)",
	"Lexeme/AUX":
		"Standalone English auxiliary or modal verb not merged into a main verb (can, could, may, might, must, should, standalone copula be)",
	"Lexeme/CCONJ": "Coordinating conjunction (and, or, but, nor, yet, so)",
	"Lexeme/DET":
		"Determiner modifying a following noun (other than attached the/a/an: my, your, his, her, this, that, these, those, some, any, no, every, each, which)",
	"Lexeme/INTJ":
		"Interjection or response word (oh, yes, no, hello, thanks, well)",
	"Lexeme/NOUN":
		"Common noun, with its definite/indefinite article (the/a/an) or possessive clitic when attached",
	"Lexeme/NUM": "Numeral (three, 42, first)",
	"Lexeme/PART":
		"English particle: negation not/n't, infinitive marker to, or standalone possessive 's",
	"Lexeme/PRON":
		"Standalone pronoun not modifying a noun (I, you, he, she, it, we, they, me, him, her, who, what, which, someone, nothing, this/that standalone)",
	"Lexeme/PROPN":
		"Proper name (person, place, organization, brand), with its article when fixed",
	"Lexeme/SCONJ":
		"Subordinating conjunction (that, because, although, if, whether, while, since, unless, until, before, after)",
	"Lexeme/SYM": "Symbol (%, $, €, +, &)",
	"Lexeme/VERB":
		"Main verb, including phrasal verbs with their particle (look ... up, give ... up), auxiliaries merged into it (has written, was built), and governed prepositions (depend on, rely on)",
	"Locution/ADP":
		"Fixed multiword preposition (in spite of, because of, in front of, due to, according to)",
	"Locution/ADV":
		"Fixed multiword adverbial (by the way, at least, of course, in fact, at all)",
	"Locution/INTJ":
		"Fixed routine formula or exclamation (good morning, thank you, excuse me)",
	"Locution/NOUN": "Fixed multiword noun idiom (red tape, ivory tower)",
	"Locution/SCONJ":
		"Fixed multiword subordinator (in order to, as soon as, even though, so that)",
	"Locution/VERB":
		"Fixed verbal idiom or multiword verb expression (take place, make up one's mind, put up with)",
	"Saying/Saying": "A complete English proverb or famous quotation",
	"Foreign/Foreign": "A word or fixed phrase from another language",
};

const EN_ARTICLES: ReadonlySet<string> = new Set(["the", "a", "an"]);
const EN_NEGATIONS: ReadonlySet<string> = new Set(["not", "n't"]);
const EN_VETOED_MODALS: ReadonlySet<string> = new Set([
	"will",
	"would",
	"shall",
	"should",
	"can",
	"could",
	"may",
	"might",
	"must",
	"'ll",
	"'d",
]);
const EN_PHRASAL_PARTICLES: ReadonlySet<string> = new Set([
	"up",
	"down",
	"out",
	"in",
	"off",
	"on",
	"away",
	"back",
	"over",
	"around",
	"through",
	"apart",
	"aside",
	"forth",
	"forward",
]);
const EN_GOV_PREPS: ReadonlySet<string> = new Set([
	"about",
	"after",
	"against",
	"at",
	"by",
	"for",
	"from",
	"in",
	"into",
	"of",
	"on",
	"over",
	"to",
	"upon",
	"with",
]);
const EN_AUX_FORMS: ReadonlySet<string> = new Set([
	"have",
	"has",
	"had",
	"'ve",
	"am",
	"is",
	"are",
	"was",
	"were",
	"be",
	"been",
	"being",
	"'m",
	"'re",
	"do",
	"does",
	"did",
]);
const EN_BE_FORMS: ReadonlySet<string> = new Set([
	"am",
	"is",
	"are",
	"was",
	"were",
	"be",
	"been",
	"being",
]);
const EN_PARTICIPLE_SUFFIX = /(ed|en)$/u;
const BINOMIAL_WORDS_EN: ReadonlySet<string> = new Set(["and", "or"]);

function enRouteKeys(scope: RouteScope): readonly EnRouteKey[] {
	if (scope === "singleton") return EN_SINGLETON_ROUTES;
	if (scope === "locution-only") return EN_LOCUTION_ONLY_ROUTES;
	if (scope === "lexeme-multi") return EN_LEXEME_MULTI_ROUTES;
	return EN_ALL_ROUTES;
}

function enDeterministicRoute(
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
		if (EN_NEGATIONS.has(piece.word.toLowerCase())) return "Lexeme/PART";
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
						return (
							p !== undefined &&
							EN_ARTICLES.has(p.word.toLowerCase())
						);
					}),
			)
		) {
			return "Lexeme/PROPN";
		}
	}
	return undefined;
}

/** Declarative English profile for the unified `segment.inUnits` engine. */
export const englishProfile: LanguageSegmentationProfile<"en"> = {
	language: "en",
	buildSentence: (segments) => buildEngineSentence(segments),
	lowerWord: (piece) => piece.word.toLowerCase(),

	routeKeys: enRouteKeys,
	routeCriteria: (keys) =>
		Object.fromEntries(keys.map((k) => [k, EN_ROUTE_DESCRIPTIONS[k] ?? k])),
	isValidRouteKey: (key) => EN_ROUTE_SET.has(key),
	routeObject: (key): EngineRoute<"en"> | "Unresolved" => {
		const found = EN_ROUTE_MAP.get(key);
		return found ? { ...found } : "Unresolved";
	},
	deterministicRoute: enDeterministicRoute,

	isArticle: (piece) => EN_ARTICLES.has(piece.word.toLowerCase()),
	isDetLike: (piece) => EN_ARTICLES.has(piece.word.toLowerCase()),
	isNounLike: () => true,
	isAdposition: (piece) => EN_GOV_PREPS.has(piece.word.toLowerCase()),
	isNegation: (piece) => EN_NEGATIONS.has(piece.word.toLowerCase()),
	isGovernablePrep: (_sentence, piece) =>
		EN_GOV_PREPS.has(piece.word.toLowerCase()),

	isValidNegativeCorrelator: (words) =>
		words.includes("only") && words.includes("but"),
	vetoAtomic: ({ sentence, relation, head, dependent }) => {
		const dp =
			dependent !== null ? sentence.pieces[dependent - 1] : undefined;
		const hp = head !== null ? sentence.pieces[head - 1] : undefined;
		if (relation === "article-head") {
			return (
				!dp ||
				!hp ||
				head === null ||
				dependent === null ||
				head <= dependent ||
				!EN_ARTICLES.has(dp.word.toLowerCase())
			);
		}
		if (relation === "verbal-complex") {
			if (!dp || !hp || head === null || dependent === null) return true;
			const dw = dp.word.toLowerCase();
			const hw = hp.word.toLowerCase();
			if (dw === "to" || hw === "to") return true;
			if (EN_VETOED_MODALS.has(dw)) return true;
		}
		return false;
	},
	inferVerbSubkind: (dep, head, provided) => {
		if (provided) return provided;
		const dw = dep.word.toLowerCase();
		const hw = head.word.toLowerCase();
		if (EN_PHRASAL_PARTICLES.has(dw)) return "phrasal-particle";
		if (EN_BE_FORMS.has(dw) && EN_PARTICIPLE_SUFFIX.test(hw)) {
			return "state-ambiguous";
		}
		return "auxiliary";
	},
	isNonMainVerbSatellite: (piece) => {
		const w = piece.word.toLowerCase();
		return (
			EN_AUX_FORMS.has(w) ||
			EN_VETOED_MODALS.has(w) ||
			EN_PHRASAL_PARTICLES.has(w) ||
			EN_GOV_PREPS.has(w) ||
			EN_NEGATIONS.has(w) ||
			w === "to"
		);
	},

	isStateAmbiguous: (_dep, _head, subkind) => subkind === "state-ambiguous",
	isParticlePrepClash: (sentence, dep, subkind) => {
		if (
			subkind !== "phrasal-particle" &&
			subkind !== "separable-particle"
		) {
			return false;
		}
		if (!EN_GOV_PREPS.has(dep.word.toLowerCase())) return false;
		const next = sentence.pieces[dep.id];
		return next !== undefined && next.clause === dep.clause;
	},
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

	addRescueQuestions: ({
		sentence,
		prePass,
		primaryByRole,
		questions,
		rescueChoices,
	}) => {
		for (const piece of sentence.pieces) {
			const w = piece.word.toLowerCase();
			if (
				prePass.forcedLockedPieces.has(piece.id) ||
				!EN_ARTICLES.has(w) ||
				primaryByRole.article.has(piece.id)
			) {
				continue;
			}
			const cid = prePass.clauseOf.get(piece.id) ?? piece.clause;
			const hosts = sentence.pieces
				.filter(
					(other) =>
						other.id > piece.id &&
						other.id <= piece.id + 6 &&
						(prePass.clauseOf.get(other.id) ?? other.clause) ===
							cid &&
						!EN_ARTICLES.has(other.word.toLowerCase()),
				)
				.slice(0, 5);
			if (hosts.length === 0) continue;
			const qid = `rs_art_${piece.id}`;
			questions[qid] = choice(
				`In \`sentence\`, which head noun does the English article ${pieceRef(piece)} belong to (skipping modifying adjectives)? Choose none if standalone.`,
				{
					...Object.fromEntries(
						hosts.map((h) => [`p${h.id}`, h.text]),
					),
					none: "None of these",
				},
			);
			rescueChoices.push({
				id: qid,
				kind: "article",
				piece: piece.id,
				floor: 0.5,
			});
		}
	},

	structuralUnitRoute: (_sentence, kind) => {
		if (kind === "correlator") return { isLocution: true, lockAll: true };
		if (kind === "circumposition") {
			return { route: "Locution/ADP", isLocution: true, lockAll: false };
		}
		return { isLocution: false, lockAll: false };
	},
	binomialWords: BINOMIAL_WORDS_EN,

	createPlanState: () => undefined,
	mergePlanStates: () => undefined,
	singletonRoutes: {
		addQuestions: ({ piece, questions }) => {
			const rId = `r_${piece.id}`;
			if (rId in questions) return;
			questions[rId] = choice(
				`In \`sentence\`, the word ${pieceRef(piece)} is a unit on its own. Which route does it take?`,
				Object.fromEntries(
					EN_SINGLETON_ROUTES.map((k) => [
						k,
						EN_ROUTE_DESCRIPTIONS[k] ?? k,
					]),
				),
			);
		},
		resolveRoute: ({ piece, answers }) => {
			const rAns = answers[`r_${piece.id}`];
			return rAns?.type === "choice" && EN_ROUTE_SET.has(rAns.choice)
				? rAns.choice
				: "Unresolved";
		},
		identityOf: () => undefined,
	},
};
