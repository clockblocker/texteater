// Generated from canonical Zod unit schemas. Run bun run generate.
import type {
	DeLemmaRoute,
	LemmaSyncretismGrid as DeLemmaSyncretismGrid,
	LemmaSyncretismViewGrid as DeLemmaSyncretismViewGrid,
	RouteKeyGrid as DeRouteKeyGrid,
	SurfaceSyncretismGrid as DeSurfaceSyncretismGrid,
	SurfaceSyncretismViewGrid as DeSurfaceSyncretismViewGrid,
	UnitMap as DeUnitMap,
	DeUnitRoute,
} from "./languages/de/units.js";
import type {
	EnLemmaRoute,
	RouteKeyGrid as EnRouteKeyGrid,
	UnitMap as EnUnitMap,
	EnUnitRoute,
} from "./languages/en/units.js";
import type {
	HeLemmaRoute,
	RouteKeyGrid as HeRouteKeyGrid,
	UnitMap as HeUnitMap,
	HeUnitRoute,
} from "./languages/he/units.js";
import type {
	NlLemmaRoute,
	LemmaSyncretismGrid as NlLemmaSyncretismGrid,
	LemmaSyncretismViewGrid as NlLemmaSyncretismViewGrid,
	RouteKeyGrid as NlRouteKeyGrid,
	SurfaceSyncretismGrid as NlSurfaceSyncretismGrid,
	SurfaceSyncretismViewGrid as NlSurfaceSyncretismViewGrid,
	UnitMap as NlUnitMap,
	NlUnitRoute,
} from "./languages/nl/units.js";
import type { NoFamilyGrid, UnitKind, VariantTag } from "./unit-parts.js";

export type { UnitKind, VariantTag };
export interface UnitMap extends DeUnitMap, EnUnitMap, HeUnitMap, NlUnitMap {}
export type Language = "de" | "en" | "he" | "nl";
interface FamilyMap {
	de: "Foreign" | "Lexeme" | "Locution" | "Morpheme" | "Saying";
	en: "Foreign" | "Lexeme" | "Locution" | "Morpheme" | "Saying";
	he: "Foreign" | "Lexeme" | "Locution" | "Morpheme" | "Saying";
	nl: "Foreign" | "Lexeme" | "Locution" | "Morpheme" | "Saying";
}
export type Family<L extends Language = Language> = FamilyMap[L];
interface KindMap {
	de: {
		Foreign: "Foreign";
		Lexeme:
			| "ADJ"
			| "ADP"
			| "ADV"
			| "AUX"
			| "CCONJ"
			| "DET"
			| "INTJ"
			| "NOUN"
			| "NUM"
			| "PART"
			| "PRON"
			| "PROPN"
			| "PUNCT"
			| "SCONJ"
			| "SYM"
			| "VERB";
		Locution:
			| "ADJ"
			| "ADP"
			| "ADV"
			| "CCONJ"
			| "DET"
			| "INTJ"
			| "NOUN"
			| "NUM"
			| "PRON"
			| "SCONJ"
			| "VERB";
		Morpheme:
			| "Circumfix"
			| "Duplifix"
			| "Ending"
			| "Infix"
			| "Interfix"
			| "Prefix"
			| "Root"
			| "Suffix"
			| "Suffixoid";
		Saying: "Saying";
	};
	en: {
		Foreign: "Foreign";
		Lexeme:
			| "ADJ"
			| "ADP"
			| "ADV"
			| "AUX"
			| "CCONJ"
			| "DET"
			| "INTJ"
			| "NOUN"
			| "NUM"
			| "PART"
			| "PRON"
			| "PROPN"
			| "PUNCT"
			| "SCONJ"
			| "SYM"
			| "VERB";
		Locution: "ADP" | "ADV" | "INTJ" | "NOUN" | "SCONJ" | "VERB";
		Morpheme:
			| "Circumfix"
			| "Duplifix"
			| "Infix"
			| "Interfix"
			| "Prefix"
			| "Root"
			| "Suffix"
			| "Suffixoid";
		Saying: "Saying";
	};
	he: {
		Foreign: "Foreign";
		Lexeme:
			| "ADJ"
			| "ADP"
			| "ADV"
			| "AUX"
			| "CCONJ"
			| "DET"
			| "INTJ"
			| "NOUN"
			| "NUM"
			| "PART"
			| "PRON"
			| "PROPN"
			| "PUNCT"
			| "SCONJ"
			| "SYM"
			| "VERB";
		Locution: "ADV" | "INTJ";
		Morpheme:
			| "Circumfix"
			| "Duplifix"
			| "Infix"
			| "Interfix"
			| "Prefix"
			| "Root"
			| "Suffix"
			| "Suffixoid"
			| "Transfix";
		Saying: "Saying";
	};
	nl: {
		Foreign: "Foreign";
		Lexeme:
			| "ADJ"
			| "ADP"
			| "ADV"
			| "AUX"
			| "CCONJ"
			| "DET"
			| "INTJ"
			| "NOUN"
			| "NUM"
			| "PART"
			| "PRON"
			| "PROPN"
			| "PUNCT"
			| "SCONJ"
			| "SYM"
			| "VERB";
		Locution:
			| "ADJ"
			| "ADP"
			| "ADV"
			| "CCONJ"
			| "DET"
			| "INTJ"
			| "NOUN"
			| "NUM"
			| "PRON"
			| "SCONJ"
			| "VERB";
		Morpheme:
			| "Circumfix"
			| "Duplifix"
			| "Ending"
			| "Infix"
			| "Interfix"
			| "Prefix"
			| "Root"
			| "Suffix"
			| "Suffixoid";
		Saying: "Saying";
	};
}
export type Kind<
	L extends Language = Language,
	F extends Family<L> = Family<L>,
> = KindMap[L][F];
interface RouteKeyGrid {
	de: DeRouteKeyGrid;
	en: EnRouteKeyGrid;
	he: HeRouteKeyGrid;
	nl: NlRouteKeyGrid;
}
type RouteKey<K> = [K] extends [keyof UnitMap] ? K : never;
export type Unit<
	U extends UnitKind = UnitKind,
	L extends Language = Language,
	F extends Family<L> = Family<L>,
	K extends Kind<L, F> = Kind<L, F>,
> = UnitMap[RouteKey<RouteKeyGrid[L][F][K]>][U];
export type Lemma<
	L extends Language = Language,
	F extends Family<L> = Family<L>,
	K extends Kind<L, F> = Kind<L, F>,
> = { [P in L]: UnitMap[RouteKey<RouteKeyGrid[P][F][K]>]["Lemma"] }[L];
export type Surface<
	L extends Language = Language,
	F extends Family<L> = Family<L>,
	K extends Kind<L, F> = Kind<L, F>,
> = { [P in L]: UnitMap[RouteKey<RouteKeyGrid[P][F][K]>]["Surface"] }[L];
export type Reading<
	L extends Language = Language,
	F extends Family<L> = Family<L>,
	K extends Kind<L, F> = Kind<L, F>,
> = { [P in L]: UnitMap[RouteKey<RouteKeyGrid[P][F][K]>]["Reading"] }[L];
export type Attestation<
	L extends Language = Language,
	F extends Family<L> = Family<L>,
	K extends Kind<L, F> = Kind<L, F>,
> = { [P in L]: UnitMap[RouteKey<RouteKeyGrid[P][F][K]>]["Attestation"] }[L];
/** The Unit Kinds that carry features, so a route may give them Syncretisms (system ADR 0046). Reading and Attestation reach one through their Lemma or Surface. */
type SyncretizableUnitKind = "Lemma" | "Surface";
interface SyncretismGrid {
	Lemma: {
		de: DeLemmaSyncretismGrid;
		en: NoFamilyGrid;
		he: NoFamilyGrid;
		nl: NlLemmaSyncretismGrid;
	};
	Surface: {
		de: DeSurfaceSyncretismGrid;
		en: NoFamilyGrid;
		he: NoFamilyGrid;
		nl: NlSurfaceSyncretismGrid;
	};
}
interface SyncretismViewGrid {
	Lemma: {
		de: DeLemmaSyncretismViewGrid;
		en: NoFamilyGrid;
		he: NoFamilyGrid;
		nl: NlLemmaSyncretismViewGrid;
	};
	Surface: {
		de: DeSurfaceSyncretismViewGrid;
		en: NoFamilyGrid;
		he: NoFamilyGrid;
		nl: NlSurfaceSyncretismViewGrid;
	};
}
/** A Syncretism with its units (system ADR 0046): `syncretic` names the features its units disagree on and `syncretized` holds them. Only routes whose schema allows one have it. */
export type Syncretism<
	U extends SyncretizableUnitKind = SyncretizableUnitKind,
	L extends Language = Language,
	F extends Family<L> = Family<L>,
	K extends Kind<L, F> = Kind<L, F>,
> = SyncretismGrid[U][L][F][K];
/** A Syncretism without its units: what a classifier answers. It keeps `syncretic`, so it has the Syncretism's identity (system ADR 0046). */
export type SyncretismView<
	U extends SyncretizableUnitKind = SyncretizableUnitKind,
	L extends Language = Language,
	F extends Family<L> = Family<L>,
	K extends Kind<L, F> = Kind<L, F>,
> = SyncretismViewGrid[U][L][F][K];
/** A Lemma's route: one member per route, so a value keeps its `family` and `kind` together. */
export type LemmaRoute =
	| DeLemmaRoute
	| EnLemmaRoute
	| HeLemmaRoute
	| NlLemmaRoute;
export type UnitRoute = DeUnitRoute | EnUnitRoute | HeUnitRoute | NlUnitRoute;
// Distributes over R without re-checking each route against UnitRoute,
// while keeping unitKind last so a generic unitKind stays correlated.
export type ParsedUnit<R extends UnitRoute = UnitRoute> = R extends unknown
	? {
			[U in R["unitKind"]]: {
				unitKind: U;
				language: R["language"];
				family: R["family"];
				kind: R["kind"];
				value: UnitMap[RouteKeyGrid[R["language"]][R["family"]][R["kind"]]][U];
			};
		}[R["unitKind"]]
	: never;
