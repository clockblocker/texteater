import type * as Dumling from "dumling/types";
import type { GrammaticalGender } from "../grammatical-gender";
import type { GuideCandidateInput } from "../guide-types";
import type { SupportedTargetLanguage } from "../supported-target-language";

/**
 * Single isolate-safe language seam for `app/web` (#1386). Every
 * supported target language registers one adapter in
 * `shared/languages/registry.ts` (`satisfies { [L in SupportedTargetLanguage]: SharedLanguageAdapter<L> }`),
 * replacing scattered `"de"` / `"nl"` branches across `shared/`, `server/`,
 * and `convex/`.
 *
 * Must stay free of `dumcorpus/inventories` and Node/DOM imports so Convex V8
 * isolates, server helpers, and browser UI can all import it safely.
 */
export type SharedLanguageAdapter<
	L extends SupportedTargetLanguage = SupportedTargetLanguage,
> = {
	readonly language: L;
	/** Whether words are separated by spaces (`"whitespace"`) or written adjacently (`"none"`, e.g. Japanese/Chinese, #1396). */
	readonly wordSeparation: "whitespace" | "none";
	/** Whether morphological zero endings (`∅` / `⬚`) render visually in MorphemesLine (only `ru`: true). */
	readonly showZeroEnding: boolean;
	/** Position of the school-mark rail relative to morpheme letters (`"below"` for Japanese). */
	readonly morphemeRailPosition: "above" | "below";
	/** Case-folds a word according to the language's orthography (e.g. Dutch `ĳ` → `ij`). */
	readonly foldWord: (word: string) => string;
	/** Overt subject expletive pronoun held inside a finite verb's Surface (`es`, `het`), or null. */
	readonly expletivePronoun: string | null;
	/** Lexical reflexive pronoun cited on reflexive verbs (`sich`, `zich`), or null. */
	readonly reflexivePronoun: string | null;
	/** Whether plural inflection neutralizes grammatical gender (German/Dutch: true). */
	readonly neutralizesGenderInPlural: boolean;
	/** Definite article prepended to single-gender Lexeme/NOUN citations for spoken TTS. */
	readonly nounArticleByGender: {
		readonly [G in GrammaticalGender]?: string;
	};
	/** Regex matching a leading definite article already printed on a citation. */
	readonly leadingArticlePattern: RegExp;
	/** YouGlish language path segment (`german`, `dutch`, ...). */
	readonly youglishLanguageName: string;
	/** Leading article / reflexive prefixes stripped when constructing a YouGlish search term. */
	readonly youglishLeadingPrefix: RegExp;
	/** Normalizes a fused spelling for `authoredCatalogFusions` lookup. */
	readonly normalizeFusionForm: (spelling: string) => string;
	/** Builds the fallback Fusion Block one-liner when a fusion is not a closed catalog entry. */
	readonly formatFusionFallback: (
		spelling: string,
		componentsJoined: string,
	) => string;
	/**
	 * Optional pure key derivation for `AuthoredCatalogPort.deriveGrammaticalComponent`:
	 * maps a Surface that implies a reviewed grammatical component (e.g. German
	 * definite-article proper nouns or subject expletive `es`) to its catalog key.
	 */
	readonly grammaticalComponentKey?: (
		surface: Dumling.Surface,
	) => string | null;
	/**
	 * Optional language-specific verbal form/voice extractor for Click Story
	 * captions (#1397), handling non-Germanic voices (e.g. Japanese `Cau`/`CauPass`,
	 * Turkish/Hebrew/Russian verbal inflection) without changing universal logic.
	 */
	readonly describeVerbForm?: (
		features: Readonly<Record<string, unknown>>,
	) => {
		readonly form: string;
		readonly passive: boolean;
		readonly voice?: string;
	} | null;
	/**
	 * Optional isolate-safe language-specific Authored Guide trigger emitter
	 * (ADR 0058). Emits `tag:<lang>:*` keys from Surface/Attestation/Lemma
	 * fields without importing `dumcorpus/inventories` or `dumcorpus/guides`.
	 */
	readonly extraGuideTriggers?: (
		input: GuideCandidateInput,
	) => readonly string[];
	/** Builds the AUX Lexeme Lemma used to look up auxiliary drill-down Readings. */
	readonly auxiliaryDrillDownLemma?: (canonicalForm: string) => Dumling.Lemma;
	/** Lexical reflexive pronoun Lemma used for Reading Note reflexive drill-downs. */
	readonly reflexiveDrillDownLemma?: Dumling.Lemma;
	/** Phrase-level curated Guide lookup rules for raw selected text (ADR 0058). */
	readonly selectionPhraseRules?: readonly {
		readonly guideId: string;
		readonly pattern: RegExp;
	}[];
};

export function defineSharedLanguageAdapter<
	const L extends SupportedTargetLanguage,
>(adapter: SharedLanguageAdapter<L>): SharedLanguageAdapter<L> {
	return adapter;
}
