import type { ParsingError } from "common-utils/validation";
import type * as Dumling from "dumling/types";
import type { Path } from "../issue.js";
import type { LanguageParadigm } from "../paradigm-policy-types.js";
import type { RoutePolicy } from "../route-policy.js";
import type {
	KnowledgeRequestMask,
	ValencyComplement,
	ValencyPattern,
} from "../types.js";

/**
 * One language's Knowledge Policy: the aspects each source route requests,
 * keyed by its Families and Kinds, so a key that names no route fails to
 * type-check.
 */
export type KnowledgePolicy<L extends Dumling.Language> = RoutePolicy<
	L,
	KnowledgeRequestMask
>;

/** Per-language complement shape check over the shared `ValencyComplement` union. */
type ComplementLanguageCheck = (
	complement: ValencyComplement,
	path: Path,
) => ParsingError | undefined;

/** Per-language pattern-level invariant check (e.g. German `Nom` stands only first). */
type PatternLanguageCheck = (
	pattern: ValencyPattern,
	path: Path,
) => ParsingError | undefined;

/** A language's valency route policy, governed case inventory, and runtime validators. */
export type ValencyPack<
	L extends Dumling.Language,
	Kind extends ValencyComplement<L>["kind"] = ValencyComplement<L>["kind"],
	GCase extends string = string,
> = {
	readonly policy: RoutePolicy<L, readonly Kind[]>;
	/** Cases this language's adpositions may govern (omitted for caseless languages, #1397). */
	readonly governedCases?: readonly GCase[];
	readonly checkComplement: ComplementLanguageCheck;
	readonly checkPattern?: PatternLanguageCheck;
};

/** A language's root-matching rules for Source/morpheme propagation. */
export type RootMatcherRule = {
	/** Folded vowel letters (marks already folded by the language's `fold`). */
	readonly vowels: string;
	readonly vowelDigraphs?: readonly string[];
	/**
	 * Vowels that may appear or vanish across stems (e.g. Russian fleeting
	 * `о`/`е` in `отец`→`отц`, `сон`→`сна`).
	 */
	readonly fleetingVowels?: string;
	/**
	 * Per-letter consonant alternations (`"f|v"`, `"ч|к|т|ц"`). Supports
	 * non-partition alternations where one letter maps to multiple targets.
	 */
	readonly consonantAlternations?: { readonly [letter: string]: string };
	/**
	 * When true, a single or doubled consonant matches either length (`{1,2}`),
	 * handling orthographic gemination/degemination such as Dutch `pak`/`pakken`.
	 */
	readonly collapseGeminateConsonants?: boolean;
};

/**
 * Policy controlling whether an unbound `UnitShadow` may auto-bind to a single
 * stored Lemma by `(language, family, kind, canonicalForm)` (ADR 0050, ADR 0059).
 */
export type CoreFeatureHomographPolicy =
	| "guarded-homographs"
	| "never-auto-bind-unpointed-lexemes"
	| "safe-unless-multi-lemma";

/** Family projection model used by Root Hubs for a language (ADR 0051, ADR 0059). */
export type RootFamilyModel =
	| "concatenative"
	| "binyan-mishkal"
	| "arabic-form-table"
	| "kanji-compound";

/** Per-language script-safe morphology hooks (#1394, ADR 0050, ADR 0059). */
type LanguageMorphology = {
	/** Script-safe letter folding for alignment and root matching. */
	readonly fold?: (text: string) => string;
	readonly rootMatcher?: RootMatcherRule;
	readonly matchRoot?: (
		rootLetters: string,
		shown: string,
	) => { readonly start: number; readonly end: number } | undefined;
	/** POS-scoped citation endings shown as filler on Constituents (default: VERB only). */
	readonly citationEndingsByKind?: {
		readonly [kind: string]: readonly string[] | undefined;
	};
	/** Whether a Postfix (e.g. Russian `-ся`) may stand after a word's Ending. */
	readonly allowPostfixAfterEnding?: boolean;
	/**
	 * Default compound headedness for `$0` deterministic `headPieceIndex`
	 * derivation when a Breakdown carries no explicit `headPieceIndex` (ADR 0050, ADR 0059).
	 */
	readonly defaultHeadedness?: "rightmost" | "leftmost" | "none";
	/**
	 * Language-pack opt-in for `ultimateRoot` indexing (`ru`/`fi`/`ar`/`he` ON;
	 * `de`/`ja` OFF) (ADR 0059).
	 */
	readonly ultimateRootOptIn?: boolean;
	/**
	 * Script-safe Step-2 Pending Shadow pre-filter comparing a Pending Shadow's
	 * `displayFormHint` against a candidate Reading's stored `displayForm` or
	 * `canonicalForm` (ADR 0059).
	 */
	readonly displayFormCompatible?: (hint: string, stored: string) => boolean;
	/**
	 * Homograph auto-bind policy guarding `pendingLinks` against binding a
	 * gender- or separability-ambiguous Shadow to the wrong single stored Lemma.
	 */
	readonly coreFeatureHomographPolicy?: CoreFeatureHomographPolicy;
	/**
	 * Folded lowercase noun forms that split into multiple distinct-gender
	 * Lemmas (e.g. DE `der/die See`, `der/die Leiter`; NL `de/het bal`, `de/het stof`).
	 */
	readonly coreHomographNouns?: ReadonlySet<string>;
	/**
	 * Folded lowercase dual verb prefixes that produce separable vs inseparable
	 * Lemma pairs (`VERB` only; never applied to `NOUN`/`ADJ`).
	 */
	readonly dualVerbPrefixes?: ReadonlySet<string>;
	/** How the language organizes derived families under a Root Hub. */
	readonly rootFamilyModel?: RootFamilyModel;
};

/**
 * Declarative specification of one direct Semantic Relation (#1395):
 * its projected inverse (or `null` for one-way relations such as `zh`
 * `classifier`), whether it substitutes across exact-synonym components,
 * optional transitive closure, and optional endpoint Family/Kind guards.
 *
 * Invariant: any inverse targeted by two or more direct relations (many-to-one,
 * e.g. `ja` `honorific` + `humble` → `neutral`) is strictly projection-only and
 * may never be registered as a direct stored relation.
 */
export type RelationSpec = {
	readonly inverse: string | null;
	readonly substituteThroughSynonyms: boolean;
	readonly transitive?: boolean;
	readonly allowedFamilies?: readonly Dumling.Family[];
	readonly allowedSourceKinds?: readonly Dumling.Kind[];
	readonly allowedTargetKinds?: readonly Dumling.Kind[];
};

/**
 * The single Zod-free runtime seam a language registers in `languages/registry.ts`
 * to plug its Knowledge Policy, Paradigm dimensions/rules, Valency rules,
 * Morphology hooks, and Language-specific Semantic Relations into Dumrel.
 * Authoring Zod schemas stay in `languages/<L>/schema.ts` so the operational
 * entrypoint never imports Zod.
 */
export type DumrelLanguagePack<
	L extends Dumling.Language,
	D extends string = string,
	GCase extends string = string,
> = {
	readonly language: L;
	readonly knowledgePolicy?: KnowledgePolicy<L>;
	readonly paradigm?: LanguageParadigm<L, D>;
	readonly valency: ValencyPack<L, ValencyComplement<L>["kind"], GCase>;
	readonly morphology?: LanguageMorphology;
	readonly relations?: { readonly [name: string]: RelationSpec };
};

export function defineDumrelLanguagePack<
	const L extends Dumling.Language,
	const D extends string = never,
	const GCase extends string = never,
>(pack: DumrelLanguagePack<L, D, GCase>): DumrelLanguagePack<L, D, GCase> {
	return pack;
}
