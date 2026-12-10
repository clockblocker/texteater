import { coreGender } from "./grammatical-gender";
import {
	SHARED_LANGUAGE_ADAPTERS,
	sharedLanguageAdapter,
} from "./languages/registry";
import { SUPPORTED_TARGET_LANGUAGE_VALUES } from "./supported-target-language";

const TTS_LANGUAGES = [...SUPPORTED_TARGET_LANGUAGE_VALUES, "he"] as const;
const TTS_LANGUAGE_SET: ReadonlySet<string> = new Set(TTS_LANGUAGES);

export type TtsLanguage = (typeof TTS_LANGUAGES)[number];

export type TtsScope = "citation" | "sentence";

/** Whether `language` supports shared TTS audio synthesis and YouGlish lookup. */
export function isTtsLanguage(language: string): language is TtsLanguage {
	return TTS_LANGUAGE_SET.has(language);
}

/** Trims and collapses whitespace so equivalent spoken strings share one cache key. */
export function normalizeTtsText(text: string): string {
	return text.trim().replace(/\s+/g, " ");
}

/** Shared cache key for synthesized TTS audio across all Visitors. */
export function ttsCacheKey(
	language: TtsLanguage,
	scope: TtsScope,
	text: string,
): string {
	return `${language}:${scope}:${normalizeTtsText(text)}`;
}

export type SpokenCitationLemma = {
	readonly language: string;
	readonly family: string;
	readonly kind: string;
	readonly canonicalForm?: string;
	readonly coreFeatures: unknown;
};

const OPTIONAL_SLOT_PRONOUNS = Object.values(SHARED_LANGUAGE_ADAPTERS).flatMap(
	(adapter) => [
		...(adapter.reflexivePronoun ? [adapter.reflexivePronoun] : []),
		...(adapter.expletivePronoun ? [adapter.expletivePronoun] : []),
	],
);

const OPTIONAL_REFLEXIVE_PARENS = new RegExp(
	`\\(\\s*(${OPTIONAL_SLOT_PRONOUNS.join("|")})\\s*\\)`,
	"gi",
);

const EXTRA_YOUGLISH_LANGUAGE_NAMES: Readonly<Record<string, string>> = {
	he: "hebrew",
};

/**
 * Turns a printed Note Citation into natural spoken text for TTS:
 * - prefers an optional Reading-level orthographic `displayForm` (e.g. pointed
 *   Hebrew, stressed Russian, Japanese reading/furigana, Chinese pinyin) when
 *   provided so same-POS homographs synthesize and cache separately (#1393)
 * - strips separable-prefix bars (`auf|passen` -> `aufpassen`)
 * - unwraps optional reflexive parentheses (`(sich) erinnern` -> `sich erinnern`)
 * - prepends the definite article for single-gender `Lexeme/NOUN` readings
 *   according to the language's adapter, without double-prepending when
 *   already present.
 */
export function spokenCitationFor(
	lemma: SpokenCitationLemma,
	citationText: string,
	displayForm?: string | null,
): string {
	const sourceText =
		displayForm !== null &&
		displayForm !== undefined &&
		displayForm.trim().length > 0
			? displayForm
			: citationText;
	const cleaned = normalizeTtsText(
		sourceText.replaceAll("|", "").replace(OPTIONAL_REFLEXIVE_PARENS, "$1"),
	);
	if (cleaned.length === 0) return "";
	if (lemma.family !== "Lexeme" || lemma.kind !== "NOUN") return cleaned;

	const gender = coreGender(lemma);
	if (!gender) return cleaned;

	const adapter = sharedLanguageAdapter(lemma.language);
	const article = adapter?.nounArticleByGender[gender];
	if (article && adapter && !adapter.leadingArticlePattern.test(cleaned)) {
		return `${article} ${cleaned}`;
	}

	return cleaned;
}

/**
 * The bare search term YouGlish expects: strips separable-prefix bars and any
 * leading definite articles or reflexive pronouns.
 */
function youglishQuery(citationText: string, language: TtsLanguage): string {
	let query = normalizeTtsText(citationText.replaceAll("|", ""));
	const leadingPrefix =
		sharedLanguageAdapter(language)?.youglishLeadingPrefix;
	if (leadingPrefix) {
		for (;;) {
			const next = query.replace(leadingPrefix, "").trim();
			if (next === query || next.length === 0) break;
			query = next;
		}
	}
	return normalizeTtsText(query.replace(OPTIONAL_REFLEXIVE_PARENS, "$1"));
}

/** Resolved YouGlish search query and language path name for a Reading citation. */
export function youglishLookup(
	citationText: string,
	language: TtsLanguage,
): { readonly query: string; readonly languageName: string } {
	const query = youglishQuery(citationText, language);
	const languageName =
		sharedLanguageAdapter(language)?.youglishLanguageName ??
		EXTRA_YOUGLISH_LANGUAGE_NAMES[language] ??
		language;
	return { query, languageName };
}

/** YouGlish pronunciation lookup URL for a Reading citation. */
export function youglishHref(
	citationText: string,
	language: TtsLanguage,
): string {
	const { query, languageName } = youglishLookup(citationText, language);
	return `https://youglish.com/pronounce/${encodeURIComponent(query)}/${languageName}`;
}

/** Accessible name for the YouGlish pronunciation link (`Hear Komma on YouGlish`). */
export function youglishLabel(
	citationText: string,
	language: TtsLanguage,
): string {
	return `Hear ${youglishQuery(citationText, language)} on YouGlish`;
}
