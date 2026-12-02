/**
 * Sentence-splitting rules owned by one language inside `dumtext`.
 * `splitText` composes every language's rules into one language-neutral
 * splitter because it runs before `language.detect` (Dumgen ADR 0007).
 */
export type SplitLanguageRules = {
	/**
	 * Abbreviations that never close a Sentence (titles, references,
	 * connectors). Written without their trailing period; a dot before a
	 * letter (`z.B`, `o.a`) matches with or without an inner space.
	 */
	readonly sentenceInternalAbbreviations: readonly string[];
	/**
	 * Capitalized words that open a Sentence rather than following a
	 * German-style numeric ordinal (`3.`), so `… om 10. Het was …` splits.
	 */
	readonly sentenceOpeningWords: readonly string[];
	/**
	 * Regex source strings for lowercase proclitics that validly open a
	 * Sentence (such as Dutch `'s Morgens`, `’t Was`), matched without
	 * leading quote anchors.
	 */
	readonly procliticOpenings?: readonly string[];
};
