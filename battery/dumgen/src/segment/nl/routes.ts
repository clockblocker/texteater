/**
 * The Dutch click routes a `segment.inUnits` unit can take, as option keys
 * (`Lexeme/VERB`) with Dutch-specific descriptions jev reads. AUX and PUNCT
 * are left out: an auxiliary folds into its main verb, and punctuation is
 * never scored.
 */
import { isRecord } from "common-utils";
import type * as Dumling from "dumling/types";
import type { Route } from "../segmented-sentence.js";

const dutchLexemeKinds = [
	"ADJ",
	"ADP",
	"ADV",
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
] as const satisfies readonly Dumling.Kind<"nl", "Lexeme">[];

const dutchLocutionKinds = [
	"ADJ",
	"ADP",
	"ADV",
	"CCONJ",
	"DET",
	"INTJ",
	"NOUN",
	"NUM",
	"PRON",
	"SCONJ",
	"VERB",
] as const satisfies readonly Dumling.Kind<"nl", "Locution">[];

type DutchLexemeKind = (typeof dutchLexemeKinds)[number];
type DutchLocutionKind = (typeof dutchLocutionKinds)[number];

/** A Dutch route's option key: its Family and Kind (`Lexeme/VERB`). */
export type DutchRouteKey =
	| `Lexeme/${DutchLexemeKind}`
	| `Locution/${DutchLocutionKind}`
	| "Saying/Saying"
	| "Foreign/Foreign";

const routeDescriptions: Readonly<Record<DutchRouteKey, string>> = {
	"Lexeme/ADJ":
		"Dutch adjective (including inflected `-e` forms like `grote`, comparative `-er`, superlative `-st`, predicative/adverbial uses, and adjectival participles)",
	"Lexeme/ADP":
		"Free Dutch preposition or postposition before a noun phrase or standalone (`op het station`, `in de tuin`, `met de trein`, `door haar`); a standalone preposition like `op`, `in`, `met`, or `voor` is NEVER `Lexeme/VERB`",
	"Lexeme/ADV":
		"Dutch adverb, including standalone `er`, pronominal adverbs (`eraan`, `daarmee`, split `er … aan`, `waar … op`), time/place/manner adverbs (`vandaag`, `morgen`, `zo`)",
	"Lexeme/CCONJ":
		"Coordinating conjunction (`en`, `of`, `maar` as conjunction, `want`, `dus`, `noch`)",
	"Lexeme/DET":
		"Determiner modifying a following noun (other than plain `de`/`het`/`een` owned by a noun): possessive determiners before a noun (`mijn`, `jouw`, `je`, `zijn`, `haar`, `ons`, `onze`, `jullie`, `uw`, `hun` — e.g. `jullie boek`, `haar huis`, `onze kat`), demonstratives before a noun (`deze`, `die`, `dit`, `dat`), negative/indefinite/interrogative (`geen`, `alle`, `elke`, `welk`, `veel`)",
	"Lexeme/INTJ":
		"Interjection or one-word response/formula (`ja`, `nee`, `jawel`, `hoi`, `dank`, `ach`, `sorry`)",
	"Lexeme/NOUN":
		"Dutch common noun (lowercase, including diminutives `-je`/`-tje` like `hondje`), together with its article (`de`, `het`, `'t`, `een`, `'n`) when present",
	"Lexeme/NUM": "Numeral (`drie`, `12`, `eerste`)",
	"Lexeme/PART":
		"Dutch closed particle: negation `niet`, infinitive marker `te`, or a modal/discourse particle (`maar`, `eens`, `even`, `toch`, `wel`, `hoor`, `nou`, `gewoon`, `eigenlijk`, `immers`, `al`, `pas`, `nog`, `soms`, `dan`, `vast`)",
	"Lexeme/PRON":
		"Standalone Dutch pronoun NOT modifying a following noun: personal strong/weak (`ik`, `jij`, `je`, `hij`, `ie`, `zij`, `ze`, `het`, `wij`, `we`, `jullie` as subject/object like `jullie komen`, `haar` as object like `ik bel haar`, `hem`, `hun`, `hen`), standalone reflexive/reciprocal (`zichzelf`, `elkaar`), standalone demonstrative/relative (`die`, `dat`, `deze`, `dit`), interrogative (`wie`, `wat`), indefinite (`men`, `iemand`, `niets`, `alles`)",
	"Lexeme/PROPN":
		"Proper name (person, place, organization, brand), with its article when fixed (`de Rijn`, `Den Haag`)",
	"Lexeme/SCONJ":
		"Subordinating conjunction (`dat`, `of`, `omdat`, `als`, `toen`, `wanneer`, `terwijl`, `hoewel`, `voordat`, `nadat`, `zodat`, `om` introducing `om … te`)",
	"Lexeme/SYM": "Symbol such as `%`, `€`, `§`, `+`, `±`",
	"Lexeme/VERB":
		"One Dutch verb — MUST contain a verb word (NEVER a standalone preposition like `op` or `voor`); includes separable verbs with their particle (`bel … op`, `stelt … voor` → ALWAYS `Lexeme/VERB`, NOT `Locution/VERB`), lexical reflexives (`zich herinnerde`), auxiliaries (`heeft opgebeld`, `wordt gelezen`, `zou komen`), subject expletive `het` (`het regent`), and governed prepositions (`wachten op`); modals (`kunnen`, `moeten`, `mogen`, `willen`, `hoeven`), `proberen`, and copulas included; NEVER includes infinitive `te`",
	"Locution/ADJ": "Fixed multiword expression acting as an adjective",
	"Locution/ADP":
		"Fixed multiword preposition (`ten opzichte van`, `in plaats van`, `met betrekking tot`, `aan de hand van`)",
	"Locution/ADV":
		"Fixed multiword adverbial (`'s morgens`, `'s avonds`, `'s nachts`, `op tijd`, `ter plaatse`, `met andere woorden`, `in ieder geval`)",
	"Locution/CCONJ":
		"Fixed correlative conjunction (`of … of`, `noch … noch`, `zowel … als`, `niet alleen … maar ook`)",
	"Locution/DET": "Fixed multiword determiner (`wat voor`, `allerlei soort`)",
	"Locution/INTJ":
		"Fixed routine formula or exclamation (`goedemorgen`, `tot ziens`, `alsjeblieft`, `geen dank`, `het spijt me`)",
	"Locution/NOUN": "Fixed multiword noun expression (`rode draad`)",
	"Locution/NUM": "Fixed multiword numeral expression",
	"Locution/PRON": "Fixed multiword pronoun",
	"Locution/SCONJ":
		"Fixed multiword subordinator (`zonder dat`, `voor zover`, `op voorwaarde dat`)",
	"Locution/VERB":
		"Multiword verb idiom with a fixed non-particle noun/adjective/phrase (`rekening houden met`, `plaats vinden`, `zin hebben in`, `de draad kwijtraken`) — NEVER a simple separable verb + particle like `stelt … voor` or `bel … op` (those are `Lexeme/VERB`)",
	"Saying/Saying": "A complete Dutch proverb or fixed saying",
	"Foreign/Foreign":
		"A word or fixed phrase from another language not integrated into Dutch grammar",
};

const lexemeKey = (kind: DutchLexemeKind): DutchRouteKey => `Lexeme/${kind}`;
const locutionKey = (kind: DutchLocutionKind): DutchRouteKey =>
	`Locution/${kind}`;

export const dutchSingletonRoutes: readonly DutchRouteKey[] = [
	...dutchLexemeKinds.map(lexemeKey),
	"Foreign/Foreign",
];

export const dutchAllRoutes: readonly DutchRouteKey[] = [
	...dutchLexemeKinds.map(lexemeKey),
	...dutchLocutionKinds.map(locutionKey),
	"Saying/Saying",
	"Foreign/Foreign",
];

const dutchRouteKeySet: ReadonlySet<string> = new Set(dutchAllRoutes);

export const isDutchRouteKey = (key: string): key is DutchRouteKey =>
	dutchRouteKeySet.has(key);

export type DutchRoute = Extract<Route, { language: "nl" }>;

const dutchRouteEntries: readonly (readonly [DutchRouteKey, DutchRoute])[] = [
	...dutchLexemeKinds.map((kind): readonly [DutchRouteKey, DutchRoute] => [
		lexemeKey(kind),
		{ language: "nl", family: "Lexeme", kind },
	]),
	...dutchLocutionKinds.map((kind): readonly [DutchRouteKey, DutchRoute] => [
		locutionKey(kind),
		{ language: "nl", family: "Locution", kind },
	]),
	["Saying/Saying", { language: "nl", family: "Saying", kind: "Saying" }],
	["Foreign/Foreign", { language: "nl", family: "Foreign", kind: "Foreign" }],
];

const dutchRouteMap: ReadonlyMap<DutchRouteKey, DutchRoute> = new Map(
	dutchRouteEntries,
);

export function isDutchRoute(
	value: unknown,
): value is Extract<Route, { language: "nl" }> {
	if (
		!isRecord(value) ||
		typeof value.family !== "string" ||
		typeof value.kind !== "string"
	)
		return false;
	const key = `${value.family}/${value.kind}`;
	return (
		isDutchRouteKey(key) &&
		value.language === "nl" &&
		Object.keys(value).length === 3
	);
}

export function dutchRouteForKey(
	key: DutchRouteKey | "Unresolved",
): Extract<Route, { language: "nl" }> | "Unresolved" {
	if (key === "Unresolved") return "Unresolved";
	const route = dutchRouteMap.get(key);
	if (!route) throw Error(`Not a Dutch route key: ${key}`);
	return { ...route };
}

export function dutchRouteCriteria(
	keys: readonly DutchRouteKey[],
): Record<string, string> {
	return Object.fromEntries(keys.map((key) => [key, routeDescriptions[key]]));
}
