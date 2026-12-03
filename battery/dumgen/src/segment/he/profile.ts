/**
 * Declarative Hebrew `LanguageSegmentationProfile<"he">` for the unified
 * `segment.inUnits` engine (Dumgen ADR 0010). Encodes Hebrew prefix rules
 * (`ה` article vs relativizer, `ו`/`ש` never-merge veto), single-word Lexeme
 * family rule (`בבקשה`), smichut construct compounds, and Dumling `he` routes.
 */
import type * as Dumling from "dumling/types";
import { choice, noul } from "../ask.js";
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
import { groupKey, pairKey } from "../partition.js";

const HE_LEXEME_KINDS = [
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
] as const satisfies readonly Dumling.Kind<"he", "Lexeme">[];

const HE_LOCUTION_KINDS = [
	"ADV",
	"INTJ",
] as const satisfies readonly Dumling.Kind<"he", "Locution">[];

type HeLexemeKind = (typeof HE_LEXEME_KINDS)[number];
type HeLocutionKind = (typeof HE_LOCUTION_KINDS)[number];
type HeRouteKey =
	| `Lexeme/${HeLexemeKind}`
	| `Locution/${HeLocutionKind}`
	| "Saying/Saying"
	| "Foreign/Foreign";

const HE_SINGLETON_ROUTES: readonly HeRouteKey[] = [
	...HE_LEXEME_KINDS.map((k): HeRouteKey => `Lexeme/${k}`),
	"Foreign/Foreign",
];
const HE_ALL_ROUTES: readonly HeRouteKey[] = [
	...HE_LEXEME_KINDS.map((k): HeRouteKey => `Lexeme/${k}`),
	...HE_LOCUTION_KINDS.map((k): HeRouteKey => `Locution/${k}`),
	"Saying/Saying",
	"Foreign/Foreign",
];
const HE_LEXEME_MULTI_ROUTES: readonly HeRouteKey[] =
	HE_SINGLETON_ROUTES.filter(
		(k) => k.startsWith("Lexeme/") && k !== "Lexeme/PART",
	);
const HE_LOCUTION_ONLY_ROUTES: readonly HeRouteKey[] = HE_ALL_ROUTES.filter(
	(k) => k.startsWith("Locution/"),
);
const HE_ROUTE_SET: ReadonlySet<string> = new Set(HE_ALL_ROUTES);

const HE_ROUTE_MAP: ReadonlyMap<string, EngineRoute<"he">> = new Map<
	string,
	EngineRoute<"he">
>([
	...HE_LEXEME_KINDS.map((kind): readonly [HeRouteKey, EngineRoute<"he">] => [
		`Lexeme/${kind}`,
		{ language: "he", family: "Lexeme", kind },
	]),
	...HE_LOCUTION_KINDS.map(
		(kind): readonly [HeRouteKey, EngineRoute<"he">] => [
			`Locution/${kind}`,
			{ language: "he", family: "Locution", kind },
		],
	),
	["Saying/Saying", { language: "he", family: "Saying", kind: "Saying" }],
	["Foreign/Foreign", { language: "he", family: "Foreign", kind: "Foreign" }],
]);

const HE_ROUTE_DESCRIPTIONS: Readonly<Record<string, string>> = {
	"Lexeme/ADJ":
		"Hebrew adjective (with definite prefix ה when attached, e.g. הגדול, טוב, חדש)",
	"Lexeme/ADP":
		"Hebrew preposition (prefix ב/ל/כ/מ or standalone על, אל, מן, עם, את, של, בין, לפני, אחרי)",
	"Lexeme/ADV":
		"Hebrew adverb (מאוד, כבר, תמיד, כאן, שם, אולי, רק, גם, לא when adverbial)",
	"Lexeme/AUX":
		"Standalone Hebrew auxiliary/modal/existential copula (יכול, צריך, היה as copula/aux when standalone)",
	"Lexeme/CCONJ": "Coordinating conjunction (ו, או, אבל, אך, אלא)",
	"Lexeme/DET":
		"Determiner modifying a noun (כל, איזה, כמה, אותו, אותה, standalone ה)",
	"Lexeme/INTJ":
		"Interjection or response formula (כן, שלום, תודה, בבקשה, הלו)",
	"Lexeme/NOUN":
		"Hebrew common noun, with definite prefix ה (הבית) or lexicalized construct compound / smichut (בית ספר, עורך דין, תחנת רכבת)",
	"Lexeme/NUM": "Hebrew numeral (אחד, שניים, 5, ראשון)",
	"Lexeme/PART":
		"Hebrew particle (negation לא, אל, אין, object marker את if particle, relative/prefix ש if particle)",
	"Lexeme/PRON":
		"Hebrew pronoun (אני, אתה, הוא, היא, אנחנו, הם, זה, זאת, אלה, מי, מה, עצמו)",
	"Lexeme/PROPN":
		"Proper name (person, place, organization: תל אביב, ישראל, דוד)",
	"Lexeme/SCONJ":
		"Subordinating conjunction (ש, כי, אם, כאשר, כש, למרות, מפני)",
	"Lexeme/SYM": "Symbol (%, ₪, $, +)",
	"Lexeme/VERB":
		"Hebrew verb (with compound auxiliary or governed preposition when attached: לחשוב על, להסתמך על)",
	"Locution/ADV":
		"Fixed Hebrew multiword adverbial or connective expression (בכל זאת, בדרך כלל, למרות זאת, על פי, מעל הכול)",
	"Locution/INTJ":
		"Fixed Hebrew greeting or routine formula (בוקר טוב, תודה רבה, כל הכבוד, מה נשמע)",
	"Saying/Saying": "A complete Hebrew proverb or fixed quotation",
	"Foreign/Foreign": "A word or phrase from another language",
};

const HE_DEFINITE_PREFIX = "ה";
const HE_NEVER_MERGE_PREFIXES: ReadonlySet<string> = new Set(["ו", "ש"]);
const HE_NEGATIONS: ReadonlySet<string> = new Set(["לא", "אל"]);
const HE_GOV_PREPS: ReadonlySet<string> = new Set([
	"על",
	"אל",
	"מ",
	"מן",
	"ב",
	"ל",
	"עם",
	"בפני",
	"נגד",
	"אחרי",
]);

function heRouteKeys(scope: RouteScope): readonly HeRouteKey[] {
	if (scope === "singleton") return HE_SINGLETON_ROUTES;
	if (scope === "locution-only") return HE_LOCUTION_ONLY_ROUTES;
	if (scope === "lexeme-multi") return HE_LEXEME_MULTI_ROUTES;
	return HE_ALL_ROUTES;
}

function heDeterministicRoute(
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
						return (
							sentence.pieces[id - 1]?.text === HE_DEFINITE_PREFIX
						);
					}),
			)
		) {
			return "Lexeme/PROPN";
		}
	}
	return undefined;
}

/** Declarative Hebrew profile for the unified `segment.inUnits` engine. */
export const hebrewProfile: LanguageSegmentationProfile<"he"> = {
	language: "he",
	buildSentence: (segments) => buildEngineSentence(segments),
	lowerWord: (piece) => piece.word.toLowerCase(),

	routeKeys: heRouteKeys,
	routeCriteria: (keys) =>
		Object.fromEntries(keys.map((k) => [k, HE_ROUTE_DESCRIPTIONS[k] ?? k])),
	isValidRouteKey: (key) => HE_ROUTE_SET.has(key),
	routeObject: (key): EngineRoute<"he"> | "Unresolved" => {
		const found = HE_ROUTE_MAP.get(key);
		return found ? { ...found } : "Unresolved";
	},
	deterministicRoute: heDeterministicRoute,

	isArticle: (piece) => piece.text === HE_DEFINITE_PREFIX,
	isDetLike: (piece) => piece.text === HE_DEFINITE_PREFIX,
	isNounLike: () => true,
	isAdposition: (piece) => HE_GOV_PREPS.has(piece.text),
	isNegation: (piece) => HE_NEGATIONS.has(piece.text),
	isGovernablePrep: (_sentence, piece) => HE_GOV_PREPS.has(piece.text),

	vetoAtomic: ({ sentence, relation, members, head, dependent }) => {
		if (
			relation !== "saying" &&
			relation !== "locution" &&
			members.some((id) =>
				HE_NEVER_MERGE_PREFIXES.has(
					sentence.pieces[id - 1]?.text ?? "",
				),
			)
		) {
			return true;
		}
		if (relation === "article-head") {
			if (dependent === null || head === null || head !== dependent + 1) {
				return true;
			}
			return sentence.pieces[dependent - 1]?.text !== HE_DEFINITE_PREFIX;
		}
		return false;
	},
	inferVerbSubkind: (_dep, _head, provided) => provided ?? "auxiliary",

	isStateAmbiguous: (_dep, _head, subkind) => subkind === "state-ambiguous",
	needsArticleCheck: (origin, dep) =>
		origin === "borderline" || dep.text === HE_DEFINITE_PREFIX,
	articleCheckPrompt: (dep, head) =>
		`In \`sentence\`, is ${pieceRef(dep)} the definite article attached to the noun/adjective ${pieceRef(head)} (as in הבית 'the house'), rather than a relativizer/prefix on a verb or verbal participle (as in הנמצא 'who is located')?`,
	phraseSnippet: (sentence, prep) => {
		const ids = [prep.id];
		for (const next of sentence.pieces.slice(prep.id, prep.id + 4)) {
			if (next.clause !== prep.clause) break;
			ids.push(next.id);
			if (ids.length >= 4) return ids;
		}
		return ids;
	},

	addRescueQuestions: ({
		sentence,
		prePass,
		primaryByRole,
		questions,
		rescuePairs,
	}) => {
		for (const piece of sentence.pieces) {
			if (
				prePass.forcedLockedPieces.has(piece.id) ||
				piece.text !== HE_DEFINITE_PREFIX ||
				primaryByRole.article.has(piece.id)
			) {
				continue;
			}
			const next = sentence.pieces[piece.id];
			if (
				next &&
				next.segment === piece.segment + 1 &&
				!primaryByRole.pairKeys.has(pairKey(piece.id, next.id))
			) {
				const qid = `rs_pair_heart_${piece.id}_${next.id}`;
				questions[qid] = noul(
					`In \`sentence\`, is ${pieceRef(piece)} the definite article attached to the noun/adjective ${pieceRef(next)} (as in הבית 'the house'), rather than a relativizer prefix on a verb/participle (as in הנמצא 'who is located')?`,
				);
				rescuePairs.push({
					id: qid,
					kind: "prefix-article",
					members: [piece.id, next.id],
					name: HE_DEFINITE_PREFIX,
					floor: 0.5,
				});
			}
		}
	},

	structuralUnitRoute: (_sentence, kind) =>
		kind === "correlator"
			? { isLocution: true, lockAll: true }
			: { isLocution: false, lockAll: false },
	contiguousWordIsLexeme: true,

	createPlanState: () => undefined,
	mergePlanStates: () => undefined,
	singletonRoutes: {
		addQuestions: ({ piece, questions }) => {
			const rId = `r_${piece.id}`;
			if (rId in questions) return;
			questions[rId] = choice(
				`In \`sentence\`, the word ${pieceRef(piece)} is a unit on its own. Which route does it take?`,
				Object.fromEntries(
					HE_SINGLETON_ROUTES.map((k) => [
						k,
						HE_ROUTE_DESCRIPTIONS[k] ?? k,
					]),
				),
			);
		},
		resolveRoute: ({ piece, answers }) => {
			const rAns = answers[`r_${piece.id}`];
			return rAns?.type === "choice" && HE_ROUTE_SET.has(rAns.choice)
				? rAns.choice
				: "Unresolved";
		},
		identityOf: () => undefined,
	},
};
