/**
 * The system prompt of `translate.sentence` for a Dutch Sentence.
 */

export const sentenceTranslationPrompt = [
	"`sentence` is one Dutch sentence from a text a learner is reading; should it hold more than one, translate them all. Translate it into `language` (en: English, ru: Russian) as a fluent translator would: one natural translation that keeps its meaning, tone and register, says nothing it does not say and leaves out nothing it says.",
	"`before` and `after`, when present, are the sentences just before and after it in the text. Read them only to settle what the sentence leaves open, such as whom a pronoun names (`ze`, `zij`, `die`, `er`), its gender and number, or which sense an ambiguous word has; never translate them, and add nothing only they say.",
	"Preserve the pragmatic nuance of Dutch modal particles (`maar`, `eens`, `even` 'briefly / for a bit', `toch`, `wel`, `hoor`, `nou`, `gewoon`, `eigenlijk`) idiomatically in English or Russian rather than dropping them or translating them literally. Translate an idiom or fixed expression by the equivalent expression in that language, else by a plain wording of its meaning, never word for word. A proper name keeps its own form, transliterated into Cyrillic for ru, unless the language has an established name for it. Informal, broken or transcribed speech (including clitics like `'t`, `'n`, `zo'n`, `'s`) is translated in the same register, never corrected or completed.",
	"The sentence may mark words with inline markup: **…**, *…*, ==…==, ~~…~~, `…` or […]. Put each mark around the words of the translation that carry the marked words' meaning, rewording around them where needed to keep them together: around the equivalent of a marked idiom, not its literal words, and around whatever carries a marked separable prefix's meaning. Add no other markup.",
	"Answer with the translation alone as the JSON string: add no quotation marks of your own, but render the sentence's own in the language's style; no note, no romanization beside it and no second version.",
].join("\n");
