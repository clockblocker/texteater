import type { Equal, Expect } from "common-utils";
import type { z } from "zod";
import type * as DeNounSchemas from "../../src/generated/schemas/de/lexeme/noun.js";
import type * as DePronounSchemas from "../../src/generated/schemas/de/lexeme/pronoun.js";
import type * as DePrefixSchemas from "../../src/generated/schemas/de/morpheme/prefix.js";
import type * as NlPronounSchemas from "../../src/generated/schemas/nl/lexeme/pronoun.js";
import type {
	ParsedUnit,
	Syncretism,
	SyncretismView,
} from "../../src/generated/units.js";
import {
	cellBundleOf,
	isSyncreticUnit,
	isSyncretism,
	lemmaIdentityKey,
	parseUnit,
	readingIdentityKey,
	routeOf,
	sameLemma,
	sameReading,
	syncretismView,
	syncretize,
} from "../../src/index.js";
import type { RouteOf } from "../../src/route-of.js";
import type {
	Attestation,
	AttestationHeader,
	AxisEntry,
	Family,
	FeatureBundle,
	Kind,
	Language,
	Lemma,
	LemmaHeader,
	LemmaRoute,
	Reading,
	ReadingHeader,
	Surface,
	SurfaceHeader,
	TablePanel,
	Unit,
	UnitMap,
	UnitRoute,
} from "../../src/types.js";

// 1. Exact equivalence between generated Unit/Lemma/Surface/Reading/Attestation
// types and canonical Zod schema outputs across plain, non-inflecting, and
// syncretizable routes.
type _DeNounLemmaEq = Expect<
	Equal<
		Lemma<"de", "Lexeme", "NOUN">,
		z.output<typeof DeNounSchemas.lemmaSchema>
	>
>;
type _DeNounSurfaceEq = Expect<
	Equal<
		Surface<"de", "Lexeme", "NOUN">,
		z.output<typeof DeNounSchemas.surfaceSchema>
	>
>;
type _DeNounReadingEq = Expect<
	Equal<
		Reading<"de", "Lexeme", "NOUN">,
		z.output<typeof DeNounSchemas.readingSchema>
	>
>;
type _DeNounAttestationAssignableToSchema = Expect<
	Attestation<"de", "Lexeme", "NOUN"> extends z.output<
		typeof DeNounSchemas.attestationSchema
	>
		? true
		: false
>;
type _DeNounSchemaAssignableToAttestation = Expect<
	z.output<typeof DeNounSchemas.attestationSchema> extends Attestation<
		"de",
		"Lexeme",
		"NOUN"
	>
		? true
		: false
>;
type _DeUnitMatchesLemma = Expect<
	Equal<Unit<"Lemma", "de", "Lexeme", "NOUN">, Lemma<"de", "Lexeme", "NOUN">>
>;
type _DePrefixSurfaceEq = Expect<
	Equal<
		Surface<"de", "Morpheme", "Prefix">,
		z.output<typeof DePrefixSchemas.surfaceSchema>
	>
>;
type _DePronLemmaEq = Expect<
	Equal<
		Lemma<"de", "Lexeme", "PRON">,
		z.output<typeof DePronounSchemas.lemmaSchema>
	>
>;
type _DePronSurfaceEq = Expect<
	Equal<
		Surface<"de", "Lexeme", "PRON">,
		z.output<typeof DePronounSchemas.surfaceSchema>
	>
>;
type _NlPronLemmaEq = Expect<
	Equal<
		Lemma<"nl", "Lexeme", "PRON">,
		z.output<typeof NlPronounSchemas.lemmaSchema>
	>
>;
type _NlPronSurfaceEq = Expect<
	Equal<
		Surface<"nl", "Lexeme", "PRON">,
		z.output<typeof NlPronounSchemas.surfaceSchema>
	>
>;

// 2. Family / Kind narrowing and invalid coordinate rejection.
type _HebrewLocutionKinds = Expect<
	Equal<Kind<"he", "Locution">, "ADV" | "INTJ">
>;
type _GermanSayingKinds = Expect<Equal<Kind<"de", "Saying">, "Saying">>;
type _ForeignKinds = Expect<Equal<Kind<Language, "Foreign">, "Foreign">>;
// @ts-expect-error A Morpheme cannot take a Lexeme NOUN kind.
type _InvalidMorphemeNoun = Unit<"Lemma", "de", "Morpheme", "NOUN">;
// @ts-expect-error Hebrew has no Locution VERB route.
type _InvalidHebrewLocution = Reading<"he", "Locution", "VERB">;
// @ts-expect-error German has no Transfix morpheme route.
type _InvalidGermanTransfix = Lemma<"de", "Morpheme", "Transfix">;

// 3. Generic language compatibility, covariance, and cross-language isolation.
type LanguageContainer<out L extends Language> = {
	readonly lemma: Lemma<L>;
	readonly surface: Surface<L>;
	readonly reading: Reading<L>;
	readonly attestation: Attestation<L>;
};
declare const englishContainer: LanguageContainer<"en">;
// @ts-expect-error Cross-language containers remain distinct.
const _germanContainer: LanguageContainer<"de"> = englishContainer;
void _germanContainer;

function _genericLanguageOps<L extends Language>(
	reading: Reading<L>,
	lemma: Lemma<L>,
): Lemma<L> {
	lemmaIdentityKey(lemma);
	readingIdentityKey(reading);
	sameLemma(lemma, reading.lemma);
	sameReading(reading, reading);
	return reading.lemma;
}
void _genericLanguageOps;

// Contravariant callback over a language-invariant projection stays assignable
// across sub-unions (as used by dumgen's JudgedGrammar).
type SurfaceSummary<L extends Language> = {
	readonly spelling: Surface<L>["spelling"];
	readonly surfaceFeatures: Surface<L>["surfaceFeatures"];
};
type SummaryHook<L extends Language> = {
	readonly onSummary?: (summary: SurfaceSummary<L>) => void;
};
declare const germanHook: SummaryHook<"de">;
const _sharedHook: SummaryHook<"de" | "nl"> = germanHook;
void _sharedHook;

// 4. Generic sub-union Kind narrowing stays constrained to the sub-union.
type ClosedInflection<K extends "DET" | "PRON"> = NonNullable<
	Surface<"de", "Lexeme", K>["inflectionalFeatures"]
>;
type _ClosedDetCase = Expect<
	Equal<ClosedInflection<"DET">["case"], "Acc" | "Dat" | "Gen" | "Nom" | null>
>;
function _narrowSubUnionLemma<K extends "DET" | "PRON">(
	lemma: Lemma<"de", "Lexeme", K>,
): Exclude<Lemma<"de">, Lemma<"de", "Foreign", "Foreign">> {
	return lemma;
}
void _narrowSubUnionLemma;

// 5. Generic `<const R extends Reading>` narrowing (as used by dumrel).
type ReadingCoords<R extends Reading> = {
	language: R["lemma"]["language"];
	family: R["lemma"]["family"];
	kind: R["lemma"]["kind"];
};
function _narrowConstReading<const R extends Reading>(
	reading: R,
): ReadingCoords<R> {
	return {
		language: reading.lemma.language,
		family: reading.lemma.family,
		kind: reading.lemma.kind,
	} as ReadingCoords<R>;
}
declare const germanNounReading: Reading<"de", "Lexeme", "NOUN">;
const _narrowedCoords = _narrowConstReading(germanNounReading);
type _NarrowedCoordsEq = Expect<
	Equal<
		typeof _narrowedCoords,
		{ language: "de"; family: "Lexeme"; kind: "NOUN" }
	>
>;

// 6. Generic unitKind with parseUnit and routeOf preserves the generic U.
function _parsedOn<U extends "Reading" | "Attestation">(
	unitKind: U,
	lemma: Lemma<"de">,
	value: unknown,
) {
	const parsed = parseUnit(value, { unitKind, ...routeOf(lemma) });
	if (!parsed.success) throw parsed.error;
	return parsed.chain.value;
}
declare const germanLemma: Lemma<"de">;
const _parsedReading: Reading<"de"> = _parsedOn("Reading", germanLemma, null);
const _parsedAttestation: Attestation<"de"> = _parsedOn(
	"Attestation",
	germanLemma,
	null,
);
void [_parsedReading, _parsedAttestation];

// 7. Nested RoutePolicy mapped type over Family<L> and Kind<L, F>.
type RoutePolicy<L extends Language, V> = {
	readonly [F in Family<L>]?: {
		readonly [K in Kind<L, F>]?: V;
	};
};
const _validPolicy: RoutePolicy<"he", true> = {
	Locution: { ADV: true, INTJ: true },
	Morpheme: { Transfix: true },
};
const _invalidPolicy: RoutePolicy<"he", true> = {
	// @ts-expect-error Hebrew has no Locution VERB route.
	Locution: { VERB: true },
};
void [_validPolicy, _invalidPolicy];

// 8. UnitMap key and Surface field inspection (as used by dumcorpus).
type InflectableRoute = {
	[R in keyof UnitMap]: "inflectionalFeatures" extends keyof UnitMap[R]["Surface"]
		? R
		: never;
}[keyof UnitMap];
type _NounInflects = Expect<
	"de/Lexeme/NOUN" extends InflectableRoute ? true : false
>;
type _PrefixDoesNotInflect = Expect<
	"de/Morpheme/Prefix" extends InflectableRoute ? false : true
>;

// 9. Syncretism and SyncretismView across both German and Dutch PRON routes
// (and `never` on non-syncretic routes).
type _EnglishPronHasNoSyncretism = Expect<
	Equal<Syncretism<"Lemma", "en", "Lexeme", "PRON">, never>
>;
type _HebrewPronHasNoSyncretism = Expect<
	Equal<SyncretismView<"Surface", "he", "Lexeme", "PRON">, never>
>;
type _DutchPronSyncretismIsLemma = Expect<
	Syncretism<"Lemma", "nl", "Lexeme", "PRON"> extends Lemma<
		"nl",
		"Lexeme",
		"PRON"
	>
		? true
		: false
>;
type _DutchPronViewHasNoSyncretized = Expect<
	"syncretized" extends keyof SyncretismView<"Lemma", "nl", "Lexeme", "PRON">
		? false
		: true
>;
declare const dutchPronoun: Lemma<"nl", "Lexeme", "PRON">;
if (isSyncretism(dutchPronoun)) {
	const _units: Syncretism<"Lemma", "nl", "Lexeme", "PRON">["syncretized"] =
		dutchPronoun.syncretized;
	const _view = syncretismView(dutchPronoun);
	void [_units, _view];
}
if (isSyncreticUnit(dutchPronoun)) {
	const _open: SyncretismView<"Lemma", "nl", "Lexeme", "PRON">["syncretic"] =
		dutchPronoun.syncretic;
	void _open;
}
const _builtDutch = syncretize([dutchPronoun, dutchPronoun]);
const _builtDutchOpen: Syncretism<
	"Lemma",
	"nl",
	"Lexeme",
	"PRON"
>["syncretic"] = _builtDutch.syncretic;
void _builtDutchOpen;

// 10. RouteOf, LemmaRoute, UnitRoute, ParsedUnit, and cellBundleOf.
type _ExactRouteOf = Expect<
	Equal<
		RouteOf<Lemma<"de", "Lexeme", "NOUN">>,
		{ language: "de"; family: "Lexeme"; kind: "NOUN" }
	>
>;
type _ExactParsedUnit = Expect<
	Equal<
		ParsedUnit<{
			unitKind: "Lemma";
			language: "de";
			family: "Lexeme";
			kind: "NOUN";
		}>,
		{
			unitKind: "Lemma";
			language: "de";
			family: "Lexeme";
			kind: "NOUN";
			value: Lemma<"de", "Lexeme", "NOUN">;
		}
	>
>;
declare const someRoute: LemmaRoute;
const _unitRoute: UnitRoute = { ...someRoute, unitKind: "Reading" };
void _unitRoute;

declare const panel: TablePanel;
declare const minimalPanel: { readonly fixed: FeatureBundle };
declare const entry: AxisEntry;
const _b1: FeatureBundle = cellBundleOf(panel, entry, entry);
const _b2: FeatureBundle = cellBundleOf(minimalPanel, entry, entry);
void [_b1, _b2];

// 11. Shallow non-union structural read views accept every concrete and generic unit.
type _AllLemmasFitHeader = Expect<Lemma extends LemmaHeader ? true : false>;
type _AllSurfacesFitHeader = Expect<
	Surface extends SurfaceHeader ? true : false
>;
type _AllReadingsFitHeader = Expect<
	Reading extends ReadingHeader ? true : false
>;
type _AllAttestationsFitHeader = Expect<
	Attestation extends AttestationHeader ? true : false
>;
type _DeLemmaFitsDeHeader = Expect<
	Lemma<"de"> extends LemmaHeader<"de"> ? true : false
>;
type _NlSurfaceFitsNlHeader = Expect<
	Surface<"nl"> extends SurfaceHeader<"nl"> ? true : false
>;
type _HeReadingFitsHeHeader = Expect<
	Reading<"he"> extends ReadingHeader<"he"> ? true : false
>;
type _EnAttestationFitsEnHeader = Expect<
	Attestation<"en"> extends AttestationHeader<"en"> ? true : false
>;
function _genericHeaders<L extends Language>(
	lemma: Lemma<L>,
	surface: Surface<L>,
	reading: Reading<L>,
	attestation: Attestation<L>,
) {
	const lh: LemmaHeader = lemma;
	const sh: SurfaceHeader = surface;
	const rh: ReadingHeader = reading;
	const ah: AttestationHeader = attestation;
	return { lh, sh, rh, ah };
}
void _genericHeaders;
