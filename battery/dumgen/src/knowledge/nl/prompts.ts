/**
 * Dutch Knowledge Production and Translation Accumulation prompts:
 * - `dutchShared`: Reading sense boundary + Sentence evidence framing.
 * - `dutchTranscription`, `dutchDefinition`, `dutchTranslation`: text aspects.
 * - `dutchRelationCandidates`, `dutchRelationDefinitions`,
 *   `dutchRelationJudgment`, `dutchKindDefinitions`: semantic relations.
 * - `dutchTranslationAccumulation`: jev coverage judge + Luna occurrence writer.
 */

export const dutchShared = {
	reading:
		"`reading` names one Reading of a Dutch Lemma: `lemma` is its Canonical Form, `kind` its word class and `family` whether it is a word (Lexeme), a multiword expression (Locution) or a Saying. Its `emojiDescription`, one to four emoji, names the Reading's one meaning: write about that meaning, the one it has in every sentence where the word means it. A description that starts with 🪞 names the meaning the word has with its lexical reflexive «zich», which the Canonical Form leaves out; the other emoji name that meaning.",
	evidence:
		"`markedSentence` marks one occurrence of it with <TARGET>…</TARGET>. The sentence is evidence of how the word is used, never a new meaning: a figurative or unusual use here, the sentence's scene and its other words' meanings change nothing about the Reading.",
} as const;

export const dutchTranscription = {
	task: "Write the broad IPA transcription of the Lemma's Canonical Form in Standard Dutch (Algemeen Nederlands) pronunciation, as a Dutch pronouncing dictionary gives it, with no slashes or brackets. Mark primary stress with ˈ on polysyllabic words and optional final -n as (n) where standard («huis»: hœys; «opbellen»: ˈɔpˌbɛlə(n); «herinneren»: ɦɛˈrɪnərə(n)). A word spelled like another with another pronunciation takes the pronunciation of this Reading's meaning. Transcribe a multiword Lemma word by word, separated by spaces («'s morgens»: sˈmɔrɣəns). Transcribe an abbreviation or symbol as the Dutch words it is read aloud as («bijv.»: bɛiˈvoːrbeːlt).",
	output: "Answer with the transcription alone as the JSON string.",
} as const;

export const dutchDefinition = {
	task: "Write a concise Dutch definition of the Reading's meaning, in the style of a Dutch learner's dictionary (Van Dale Basiswoordenboek / ANW): one phrase or short sentence in natural Dutch that fits every use with this meaning, built from simpler Dutch words than the Lemma, and never repeating the Lemma itself, an inflected/comparative/superlative form of it (e.g. for «groot» never write «groter» or «grootst»), or a second meaning. Define what the emoji picture, in its literal use when they picture a literal one, even when this sentence uses the word figuratively.",
	multiword:
		"Define a Locution or a Saying by the meaning of the whole unit, not of its individual words, and a function word, modal particle or routine formula by what it does in a sentence or conversation.",
	output: "Answer with the Dutch definition alone as the JSON string.",
} as const;

export const dutchTranslation = {
	task: "Translate the Reading's meaning into `language` (en: English, ru: Russian): give what a bilingual Dutch dictionary gives as this meaning's equivalent. Translate the meaning the emoji name, not another meaning of the Dutch word, even one this sentence suggests, and not the meaning of a neighbouring word.",
	citation:
		"Write each equivalent in its dictionary headword form and carry over none of the sentence's tense, person, number or degree: a verb in its infinitive, a noun in the singular unless plural-only, an adjective in its positive. Keep the Reading's word class: an adverb takes an adverb, never an adjective of the same root. A Dutch diminutive («hondje», «kopje») keeps its lexicalized or diminutive meaning («puppy» / «little dog», «cup»). The equivalent translates the target alone: it keeps any preposition it governs itself and a placeholder for its object, taking in no neighbouring word, negation, adverb or predicative from the sentence («De soep ruikt heerlijk»: smell, пахнуть; not smell delicious).",
	valency:
		"Write each equivalent as its pieces in reading order, each a `kind` and its `text`. A Slot is an object the equivalent takes in this meaning, written as the target language's dictionary placeholder in the form the equivalent governs: en something or someone; ru что-то, чего-то, чему-то, чем-то, чём-то, кого-то, кому-то, кем-то, ком-то. A Preposition is only ever a preposition: the target-language preposition the equivalent governs right before its Slot, whatever preposition Dutch takes; an object with no preposition is a Slot alone. Write a Preposition only where the equivalent itself puts one before this object in the target language; a Russian verb governing a bare case takes its Slot in that case and no Preposition, even when Dutch takes one («wachten op»: wait, for, something as Text, Preposition, Slot, and ждать, чего-то as Text, Slot; «denken aan»: think, of, something and думать, о, чём-то). Text is every other word. An equivalent that takes no object is one Text piece.",
	form: "Never pick a word only because it looks or sounds like the Dutch one: beware Dutch–English/German false friends («slim» is clever, not slim; «bellen» is call, not bell; «winkel» is shop, not wrinkle). Keep proper names in their established form (transliterated into Cyrillic for ru, unless an established name exists: «Den Haag» → The Hague, Гаага).",
	multiword:
		"Translate a Locution or a Saying as a whole: by the target language's established expression with the same meaning when there is one, else by a plain paraphrase of that meaning. Never translate it word for word.",
	output: "Answer with a JSON array of one equivalent, or up to three when the meaning has several equally usual ones, the most usual first; each a word or short phrase, never a sentence, written as the array of its pieces.",
} as const;

export const dutchRelationCandidates = {
	task: "List Dutch words and expressions that Van Dale, ANW or OpenTaal list in one of the relations `relations` names to the Reading's meaning: at most twelve, each written as its Dutch dictionary headword, a verb or verbal expression without its reflexive «zich». List candidates, not labels; a judge decides each one's relation.",
	whole: "A candidate holds for the whole Reading, every use its Emoji Description names, not only this sentence's. A Saying relates only to other Sayings; a word or Locution relates to words and Locutions.",
	output: "Answer with a JSON array of the candidates, empty when there are none.",
} as const;

export const dutchRelationDefinitions = {
	synonym:
		"synonym: means the same as the Reading in this meaning and can replace it; a register or regional (NL/BE) difference neither demotes nor blocks it.",
	nearSynonym:
		"nearSynonym: means nearly the same, with a real difference of meaning, scope or perspective; a pejorative nuance demotes a synonym to a near synonym.",
	antonym:
		"antonym: its direct opposite, as a Dutch dictionary lists it; not one read off a definition's negation.",
	nearAntonym:
		"nearAntonym: a conventional contrast short of a direct opposite, never just another member of the same set.",
	converse:
		"converse: the matching opposite-perspective role pair describing the same situation from the other participant's side with equal valence or distinct roots; prefer causativeOf whenever one verb causes the state of a same-root verb.",
	causativeOf:
		"causativeOf: the base intransitive or stative verb whose state this transitive verb brings about, especially same-root pairs; preferred over converse for valence-changing pairs.",
	passiveOf:
		"passiveOf: the active verb whose action this lexical passive or mediopassive verb expresses.",
	hypernym:
		"hypernym: a broader category the dictionary lists as its superordinate term, not a catch-all such as «ding».",
	holonym:
		"holonym: a whole it is a part, member or substance of; not a broader category.",
	endonym:
		"endonym: the local name of the place this proper noun names in another language.",
} as const;

export const dutchRelationJudgment = {
	policy: "A writer listed `candidates` as related to the Dutch Reading. A relation holds only when Van Dale, ANW or OpenTaal would list it for this meaning and it holds for the whole Reading. Each relation the Reading may take is defined in `relations`; each word class in `kinds`.",
	relation: "Which relation does this candidate bear to the Reading?",
	none: "None of the listed relations holds",
	unsure: "Cannot decide defensibly",
	kind: "Which word class is this candidate as a whole unit?",
	otherFamily:
		"It is no unit of the kind listed, such as a full clause or free phrase",
} as const;

export const dutchKindDefinitions = {
	NOUN: "NOUN: a noun or a noun phrase acting as one",
	PROPN: "PROPN: a proper name",
	VERB: "VERB: a verb, or an expression acting as one",
	ADJ: "ADJ: an adjective, or an expression acting as one",
	ADV: "ADV: an adverb, or an expression acting as one",
	ADP: "ADP: a preposition",
	CCONJ: "CCONJ: a coordinating conjunction",
	SCONJ: "SCONJ: a subordinating conjunction",
	INTJ: "INTJ: an interjection or a routine formula",
	NUM: "NUM: a numeral",
	PRON: "PRON: a pronoun",
	DET: "DET: a determiner",
} as const;

export const dutchTranslationCoveragePolicy = {
	task: "`reading` names one Reading of a Dutch Lemma: `lemma` is its Canonical Form, and its `emojiDescription` names the Reading's one meaning. `markedSentence` marks one occurrence of it with <TARGET>…</TARGET>. Each option is one translation of the Reading into `language` (en: English, ru: Russian) that its dictionary entry already gives.",
	covers: "Picture the natural translation of the whole Dutch sentence into `language`, as a good translator writes it for a reader, not a word-for-word gloss. An option covers the occurrence when that translation renders the target with it, in this form or another inflected form of the same word.",
	noMatch:
		"When that translation renders the target with a word or phrase none of the options is, answer NoMatch rather than take the nearest option, also when an option is what a literal gloss would give, and also when there is only one option.",
} as const;

export const dutchTranslationCoverageQuestion = {
	question:
		"Which option renders the target in the natural translation of this Dutch sentence into `language`? NoMatch if that translation renders it with a word or phrase no option is.",
	noMatch:
		"The natural translation renders the target with a word or phrase no option is",
} as const;

export const dutchOccurrenceTranslationPrompt = [
	"`reading` names one Reading of a Dutch Lemma: `lemma` is its Canonical Form, `kind` its word class and `family` whether it is a word (Lexeme), a multiword expression (Locution) or a Saying. Its `emojiDescription`, one to four emoji, labels the Reading's meaning, and `markedSentence` marks one occurrence of it with <TARGET>…</TARGET>, which has that meaning.",
	"First write `sentence`: the natural translation of `markedSentence` into `language` (en: English, ru: Russian), as a good translator writes it for a reader, not a word-for-word gloss. Then write `equivalents`: the words or phrases that translation renders the marked words with. Translate what the target does in this sentence, never a neighbouring word.",
	dutchTranslation.citation,
	dutchTranslation.form,
	dutchTranslation.multiword,
	dutchTranslation.valency,
	"Answer with a JSON object: `sentence`, the translation, and `equivalents`, an array of the one equivalent it uses, or up to three when the target has several equally usual renderings here, the one in `sentence` first; each a word or short phrase in its dictionary headword form, written as the array of its pieces.",
].join("\n");
