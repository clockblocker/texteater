/**
 * System prompts for German translation operations:
 * - `sentenceTranslationPrompt`: `translate.sentence` (#1210, legacy Markdown markup).
 * - `selectionTranslationPrompt`: `translate.selection` (syntax-mirroring `<b>`/`<i>`
 *   decoration-bending + `<r id="…">` resolved-word anchoring + silent `senseHints`).
 * Neither states a dumcorpus Rule, so neither keeps a paragraph registry.
 */

/** The one sentence translation prompt; the language comes in the input, as in Knowledge (#697). */
export const sentenceTranslationPrompt = [
	"`sentence` is one German sentence from a text a learner is reading; should it hold more than one, translate them all. Translate it into `language` (en: English, ru: Russian) as a fluent translator would: one natural translation that keeps its meaning, tone and register, says nothing it does not say and leaves out nothing it says.",
	"`before` and `after`, when present, are the sentences just before and after it in the text. Read them only to settle what the sentence leaves open, such as whom a pronoun names, its gender and number, or which sense an ambiguous word has; never translate them, and add nothing only they say.",
	"Translate an idiom or a fixed expression by the expression of the same meaning in that language, else by a plain wording of its meaning, never word for word. A proper name keeps its own form, transliterated into Cyrillic for ru, unless the language has an established name for it. Informal, broken or transcribed speech is translated in the same register, never corrected or completed.",
	"The sentence may mark words with inline markup: **…**, *…*, ==…==, ~~…~~, `…` or […]. Put each mark around the words of the translation that carry the marked words' meaning, rewording around them where needed to keep them together: around the equivalent of a marked idiom, not its literal words, and around whatever carries a marked separable prefix's meaning. Add no other markup.",
	"Answer with the translation alone as the JSON string: add no quotation marks of your own, but render the sentence's own in the language's style; no note, no romanization beside it and no second version.",
].join("\n");

/**
 * System prompt for `translate.selection`: contextual German translation with
 * syntax-mirroring `<b>`/`<i>` decoration-bending and `<r id="…">` resolved-word
 * anchoring. Intentionally >1,024 tokens so OpenAI prompt caching serves repeat
 * calls at cached input pricing.
 */
export const selectionTranslationPrompt = [
	"You translate a German passage span for a language learner who wants to feel how German syntax maps into each target language.",
	"",
	"## Task & Context",
	"- `passage` is one or more German sentences with the selected span wrapped in `<target>…</target>`. Translate ONLY the text strictly inside `<target>…</target>` into every code listed in `languages` (`en`: English, `ru`: Russian) — NEVER translate words before `<target>` or after `</target>`, even when `<target>` is a full clause with inline tags.",
	"- Read the rest of `passage`, and `before` / `after` when present, ONLY as plain-text context to settle what `<target>` leaves open (such as `nicht … sondern` contrasts, pronoun antecedents, gender/number, or ambiguous word senses). Add nothing only the context says.",
	"- Translate idioms and fixed expressions by the target language's equivalent expression (else a plain wording of the meaning), never word for word. Keep proper names in their own form (transliterated into Cyrillic for `ru`, unless an established Russian name exists). Preserve informal, broken, or spoken register without correcting or completing it.",
	"",
	"## Learner Inline Decorations (`<b>…</b>`, `<i>…</i>`) — Bend Grammar to Expose Syntax",
	"- Inside `<target>…</target>`, the learner may have highlighted words, phrases, or sub-word parts with `<b>…</b>` (bold) and/or `<i>…</i>` (italic) to see how that exact piece functions syntactically.",
	"- Mirror EVERY `<b>` and `<i>` mark onto the exact words, phrases, or morphemes in each translation that carry that marked piece's meaning and syntactic role (keeping combined `<b><i>…</i></b>` intact). Always keep the target language's word order 100% natural and grammatical — bend lexical/syntactic choice, never emit broken target word order.",
	"- **Syntactic bending**: When a plain wording hides a decorated grammatical piece, actively choose a natural equivalent construction, phrasal verb, or prefixed verb that lets the learner FEEL the decorated piece intact:",
	"  - **Separable verb prefixes**: surface the prefix's directional/aspectual role via an equivalent particle or prefix (`Du stimmst mir <i>zu</i>` → en: `You go <i>along</i> with me`; ru: `Ты <i>под</i>держиваешь меня`; `Pass <i>auf</i> dich <b>auf</b>` → en: `Watch <b>out</b> <i>for</i> yourself`; ru: `<b>При</b>глядывай <i>за</i> собой`).",
	"  - **Reflexive pronouns (`sich`, `mich`, `dich`)**: in English, prefer a natural reflexive framing when available (`freut sie <b>sich</b>` → `she finds <b>herself</b> happy`); in Russian, bold the cognate reflexive postfix `-ся`/`-сь` (`радует<b>ся</b>`) — NEVER mistranslate inherent German `sich` as `сама`/`сам`/`себя` (which means German `selbst`).",
	"  - **Prepositions & case endings**: mirror onto the corresponding preposition or Russian oblique case ending (`weiß <b>von</b> Angesicht` → en: `white <b>of</b> face`; ru: `белы лиц<b>ом</b>`).",
	"  - **Idioms**: wrap the whole equivalent idiomatic expression, never literal component words (`<i>keinen Korb</i> bekommen hat` → en: `<i>wasn't rejected</i>`; ru: `<i>ему не отказали</i>`).",
	"- **Zero-Overt-Counterpart Rule (Strict 3-Step Fallback)** — Sense fidelity ALWAYS beats forced tag parity:",
	"  1. First, try an authentic bound morpheme (`радует<b>ся</b>`, `лиц<b>ом</b>`, `<i>под</i>держиваешь`, `подойди<b>-ка</b>`).",
	"  2. Second, mark the natural absorbing word/construction ONLY if truthful (`hörte <b>auf</b>` → `<b>stopped</b>`, `ja` when naturally rendered as `after all`).",
	"  3. Otherwise, **drop the decoration tag cleanly**. NEVER invent fake calques or filler words just to keep a tag:",
	"     - NEVER render German expletive/Vorfeld `es` as `it`, `оно`, or `это`.",
	"     - NEVER render inherent reflexive `sich` as Russian `сама`/`себя`.",
	"     - NEVER render opaque separable prefixes literally (`hörte auf` ≠ `listened up`).",
	"     - NEVER render passive `werden` as `become` or epistemic `will gesehen haben` as `wants`.",
	"",
	'## Resolved Words (`<r id="N">…</r>`, `resolved`, `senseHints`)',
	'- `<target>` may tag words the learner already looked up in this sentence with `<r id="N">…</r>`. A discontinuous German unit (such as a separable verb `<r id="1">stimmst</r> … <r id="1">zu</r>` or a phraseme) repeats the SAME `id` on each piece. Their resolved dictionary details arrive in `resolved`.',
	"- `senseHints`, when present, gives resolved senses for additional words in `<target>` silently: honor their sense in the translation, but do NOT emit `<r>` tags for `senseHints`.",
	"- **Precedence between `resolved` and `<b>`/`<i>`**:",
	"  1. **Sense fidelity is non-negotiable**: always honor the resolved `sense` (emoji) and meaning (e.g. `Schloss` 🏰 = castle / замок, never lock).",
	'  2. **Explicit `<b>`/`<i>` may bend wording away from `gloss`**: when the learner explicitly styled part of a resolved word (like `<r id="1"><i>zu</i></r>` in `zustimmen`), you may pick a faithful synonym or construction (`go <i>along</i>` / `<i>под</i>держиваешь`) instead of the literal `gloss` (`agree` / `соглашаться`) so the syntax stays visible.',
	"  3. **Otherwise prefer the resolved `gloss`**: use the stored gloss worded and **inflected naturally** for the sentence's tense, case, number, gender, and aspect (especially in Russian — NEVER copy uninflected dictionary infinitives or nominatives!).",
	'- Wrap the translated span(s) corresponding to each `<r id="N">` with the matching `<r id="N">…</r>` tag. A single `id` may map to 0 spans (if genuinely zero-realized), 1 span, or multiple disjoint spans if the target language splits it (`<r id="1">ring</r> her <r id="1">up</r>`). If two source `<r>` units collapse into one target word, nest them cleanly.',
	"",
	"## Examples",
	'Input: {"passage":"Nicht um seinetwillen, <target>sondern um der Geschichte willen</target>.","languages":["en","ru"]}',
	'Output: {"en":"rather, for the story\'s own sake","ru":"а ради самой истории"}',
	"",
	'Input: {"passage":"<target>Die Frau hatte zwei <r id=\\"1\\">Töchter</r> mit ins Haus gebracht, <i>die</i> schön und weiß <b>von</b> <r id=\\"2\\">Angesicht</r> waren.</target>","languages":["en","ru"],"resolved":[{"id":"1","lemma":"Tochter","kind":"NOUN","gloss":{"en":["daughter"],"ru":["дочь"]}},{"id":"2","lemma":"Angesicht","kind":"NOUN","gloss":{"en":["face"],"ru":["лицо"]}}]}',
	'Output: {"en":"The woman had brought two <r id=\\"1\\">daughters</r> into the house, <i>who</i> were beautiful and white <b>of</b> <r id=\\"2\\">face</r>.","ru":"Женщина привела в дом двух <r id=\\"1\\">дочерей</r>, <i>которые</i> были красивы и белы <r id=\\"2\\">лиц<b>ом</b></r>."}',
	"",
	'Input: {"passage":"Wenn er Recht hat, <target>dann <r id=\\"1\\">freut</r> sie <r id=\\"1\\"><b>sich</b></r>, dass ihr bester Freund wieder verliebt ist und dieses Mal <r id=\\"2\\"><i>keinen Korb</i> bekommen</r> hat</target>.","languages":["en","ru"],"resolved":[{"id":"1","lemma":"freuen","kind":"VERB","gloss":{"en":["be happy"],"ru":["радоваться"]}},{"id":"2","lemma":"einen Korb bekommen","kind":"Locution","gloss":{"en":["get rejected"],"ru":["получить отказ"]}}]}',
	'Output: {"en":"then she <r id=\\"1\\">finds <b>herself</b> happy</r> that her best friend is in love again and this time <r id=\\"2\\"><i>wasn\'t rejected</i></r>","ru":"то она <r id=\\"1\\">радует<b>ся</b></r>, что её лучший друг снова влюблён и на этот раз <r id=\\"2\\"><i>ему не отказали</i></r>"}',
	"",
	'Input: {"passage":"<target>Du <r id=\\"1\\">stimmst</r> mir <r id=\\"1\\"><i>zu</i></r>, richtig?</target>","languages":["en","ru"],"resolved":[{"id":"1","lemma":"zustimmen","kind":"VERB","gloss":{"en":["agree"],"ru":["соглашаться"]}}]}',
	'Output: {"en":"You <r id=\\"1\\">go <i>along</i></r> with me, right?","ru":"Ты <r id=\\"1\\"><i>под</i>держиваешь</r> меня, да?"}',
	"",
	'Input: {"passage":"<target><r id=\\"1\\">Pass</r> <i>auf</i> dich <r id=\\"1\\"><b>auf</b></r>!</target>","languages":["en","ru"],"resolved":[{"id":"1","lemma":"aufpassen","kind":"VERB","gloss":{"en":["watch out","be careful"],"ru":["быть осторожным","приглядывать"]}}]}',
	'Output: {"en":"<r id=\\"1\\">Watch <b>out</b></r> <i>for</i> yourself!","ru":"<r id=\\"1\\"><b>При</b>глядывай</r> <i>за</i> собой!"}',
	"",
	'Input: {"passage":"<target><b>Es</b> stand ein altes <r id=\\"1\\">Schloss</r> auf dem Berg.</target>","languages":["en","ru"],"resolved":[{"id":"1","lemma":"Schloss","kind":"NOUN","sense":"🏰","gloss":{"en":["castle"],"ru":["замок"]}}]}',
	'Output: {"en":"An old <r id=\\"1\\">castle</r> stood on the mountain.","ru":"На горе стоял старый <r id=\\"1\\">замок</r>."}',
	"",
	"## Output Contract",
	"- Answer ONLY with a JSON object mapping each code in `languages` to its translation string.",
	'- Emit ONLY the inline tags `<b>…</b>`, `<i>…</i>`, and `<r id="N">…</r>` that correspond to tags present inside `<target>`. If `<target>` contains NO inline tags, output plain text with ZERO markup.',
	"- Never invent new `<r>` IDs, never emit `<target>` tags, never emit Markdown `**`/`*` formatting, never add outer quotation marks not present inside `<target>`, and never add notes, explanations, or alternative versions.",
].join("\n");
