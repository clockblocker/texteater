import { coreGender, type GrammaticalGender } from "./grammatical-gender";

const TTS_LANGUAGES = ["de", "nl", "he"] as const;

export type TtsLanguage = (typeof TTS_LANGUAGES)[number];

export type TtsScope = "citation" | "sentence";

/** Whether `language` supports shared TTS audio synthesis and YouGlish lookup. */
export function isTtsLanguage(language: string): language is TtsLanguage {
	return language === "de" || language === "nl" || language === "he";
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

const GERMAN_ARTICLES: Readonly<Partial<Record<GrammaticalGender, string>>> = {
	Masc: "der",
	Fem: "die",
	Neut: "das",
};

const DUTCH_ARTICLES: Readonly<Partial<Record<GrammaticalGender, string>>> = {
	Com: "de",
	Neut: "het",
};

const GERMAN_LEADING_ARTICLE = /^(?:der|die|das)(?:\/(?:der|die|das))?\s+/i;
const DUTCH_LEADING_ARTICLE = /^(?:de|het)(?:\/(?:de|het))?\s+/i;
const OPTIONAL_REFLEXIVE_PARENS = /\(\s*(sich|zich)\s*\)/gi;

const YOUGLISH_LANGUAGE_NAMES: Readonly<Record<TtsLanguage, string>> = {
	de: "german",
	nl: "dutch",
	he: "hebrew",
};

const YOUGLISH_LEADING_PREFIXES: Readonly<
	Partial<Record<TtsLanguage, RegExp>>
> = {
	de: /^(?:(?:der|die|das)(?:\/(?:der|die|das))?|\(sich\)|sich)\s+/i,
	nl: /^(?:(?:de|het)(?:\/(?:de|het))?|\(zich\)|zich)\s+/i,
};

/**
 * Turns a printed Note Citation into natural spoken text for TTS:
 * - strips separable-prefix bars (`auf|passen` -> `aufpassen`)
 * - unwraps optional reflexive parentheses (`(sich) erinnern` -> `sich erinnern`)
 * - prepends the definite article for single-gender German/Dutch `Lexeme/NOUN`
 *   readings without double-prepending when already present.
 */
export function spokenCitationFor(
	lemma: SpokenCitationLemma,
	citationText: string,
): string {
	const cleaned = normalizeTtsText(
		citationText
			.replaceAll("|", "")
			.replace(OPTIONAL_REFLEXIVE_PARENS, "$1"),
	);
	if (cleaned.length === 0) return "";
	if (lemma.family !== "Lexeme" || lemma.kind !== "NOUN") return cleaned;

	const gender = coreGender(lemma);
	if (!gender) return cleaned;

	if (lemma.language === "de") {
		const article = GERMAN_ARTICLES[gender];
		if (article && !GERMAN_LEADING_ARTICLE.test(cleaned)) {
			return `${article} ${cleaned}`;
		}
	} else if (lemma.language === "nl") {
		const article = DUTCH_ARTICLES[gender];
		if (article && !DUTCH_LEADING_ARTICLE.test(cleaned)) {
			return `${article} ${cleaned}`;
		}
	}

	return cleaned;
}

/**
 * The bare search term YouGlish expects: strips separable-prefix bars and any
 * leading definite articles or reflexive pronouns.
 */
function youglishQuery(citationText: string, language: TtsLanguage): string {
	let query = normalizeTtsText(citationText.replaceAll("|", ""));
	const leadingPrefix = YOUGLISH_LEADING_PREFIXES[language];
	if (leadingPrefix) {
		for (;;) {
			const next = query.replace(leadingPrefix, "").trim();
			if (next === query || next.length === 0) break;
			query = next;
		}
	}
	return normalizeTtsText(query.replace(OPTIONAL_REFLEXIVE_PARENS, "$1"));
}

/** YouGlish pronunciation lookup URL for a Reading citation. */
export function youglishHref(
	citationText: string,
	language: TtsLanguage,
): string {
	const query = youglishQuery(citationText, language);
	return `https://youglish.com/pronounce/${encodeURIComponent(query)}/${YOUGLISH_LANGUAGE_NAMES[language]}`;
}

/** Accessible name for the YouGlish pronunciation link (`Hear Komma on YouGlish`). */
export function youglishLabel(
	citationText: string,
	language: TtsLanguage,
): string {
	return `Hear ${youglishQuery(citationText, language)} on YouGlish`;
}
