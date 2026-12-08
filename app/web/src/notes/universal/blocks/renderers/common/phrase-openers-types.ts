/** The words that open a phrase in one language, lowercase. */
export type PhraseOpeners = {
	readonly determiners: ReadonlySet<string>;
	readonly prepositions: ReadonlySet<string>;
};
