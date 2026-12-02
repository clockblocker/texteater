/**
 * Dutch structural Knowledge & Paradigm prompts:
 * - Noun plural (`plural`: concrete Dutch plurals or NoPlural / PluralOnly).
 * - Verb principal parts (`preterite`, `preteritePlur`, `pastParticiple`; nl/ADR-0004).
 * - Word-formation Source (participles, conversions, clippings, acronyms; ADR 0050).
 * - Locution Type, Saying Type, Formula Role.
 * - Paradigm Licence judge prompts (ADR 0048).
 */
import type * as Dumrel from "dumrel/types";

export const dutchPlural = {
	task: "Write the standard Dutch plural forms the Reading's noun takes in this meaning, as the Groene Boekje / Van Dale gives them, the most usual first, at most three, each one word without an article (e.g. «huis» → «huizen», «auto» → «auto's», «hondje» → «hondjes», «kind» → «kinderen», «stad» → «steden»). Another meaning of the same noun may form its plural otherwise («portier»: «portiers» for doorkeeper, «portieren» for car door). Write an empty array when this meaning has no plural or no singular.",
	output: "Answer with a JSON array of the plural forms, empty when there are none.",
	question:
		"Does the Dutch noun, in the meaning its Emoji Description names, have a singular and a plural?",
	hasPlural:
		"Both: it is used in the singular and in the plural in this meaning",
	noPlural:
		"Singular only: this meaning is not used in the plural (a mass, substance, or abstraction)",
	pluralOnly:
		"Plural only: the dictionary gives this noun no singular and cites it in the plural (e.g. «hersenen», «kosten», «ouders»)",
} as const;

export const dutchVerbForms = {
	task: "Write the principal parts of the Reading's Dutch verb in this meaning, as Van Dale / ANS lists them: its singular past tense (preterite, ik/hij …), its plural past tense (preteritePlur, wij …), and its past participle (pastParticiple, voltooid deelwoord). When this meaning has two accepted forms in use (e.g. «joeg» and «jaagde», «woei» and «waaide»), write both, the more usual first. Another meaning of the same verb may conjugate otherwise.",
	spelling:
		"Follow Dutch spelling (Groene Boekje): open/closed syllables and 't ex-fokschaap («wachten» → «wachtte», «wachtten», «gewacht»; «lezen» → «las», «lazen», «gelezen»; «nemen» → «nam», «namen», «genomen»; «komen» → «kwam», «kwamen», «gekomen»). A separable verb's finite past forms split off the particle («belde op», «belden op»; «nam mee», «namen mee») and its past participle is one word with -ge- inserted after the particle («opgebeld», «meegenomen»). Drop any reflexive pronoun («zich», «me», «je»). A verb with an inseparable prefix («be-», «er-», «ge-», «her-», «ont-», «ver-») takes no ge- in its past participle («herinnerd», «verkocht», «gebeurd»).",
	output: "Answer with a JSON object: `preterite`, `preteritePlur`, and `pastParticiple`, each an array of one or two forms.",
} as const;

export const dutchFormation = {
	question:
		"Was the Dutch word in `reading`, in the meaning its Emoji Description names, formed whole from one other Dutch word, with nothing added and nothing cut into pieces?",
	Participle:
		"Participle: the adjective is a Dutch verb's voltooid deelwoord or tegenwoordig deelwoord («gekookt», «lachend», «verliefd»)",
	Conversion:
		"Conversion: another Dutch word turned whole into this part of speech: a noun from a verb's stem («loop» from «lopen», «slag» from «slaan») or infinitive («eten»), or a verb from a noun/adjective («fietsen» from «fiets», «kleuren» from «kleur»)",
	Clipping:
		"Clipping: a longer Dutch word cut short with its meaning («bieb» from «bibliotheek», «lab» from «laboratorium», «prof» from «professor»)",
	Acronym:
		"Acronym: built from the first letters or syllables of a longer Dutch word or phrase («ov» from «openbaar vervoer», «cao» from «collectieve arbeidsovereenkomst»)",
	None: "None: a simple word, or one built from parts: a compound («huisdeur»), a diminutive («hondje»), or a word with a prefix or suffix («ontspanning» = «ontspannen» + -ing)",
	Unresolved: "Cannot decide defensibly",
	base: "The Reading's Dutch word is a `formation` (Conversion, Clipping or Acronym) of one other Dutch word, the step just before it. Write that word's Dutch Canonical Form (a verb as its infinitive without «zich») in `base`, and its part of speech in `kind`. Answer {base: null} when no one word fits.",
	directionQuestion:
		"`word` and `base` look like a Dutch conversion: one is the other turned whole into another part of speech. Which was formed from which?",
	Formed: "`word` was formed from `base`",
	Reverse: "`base` was formed from `word`",
	Neither: "Neither was formed from the other, or they are unrelated",
	shorteningQuestion:
		"Is `word`, in the Reading's meaning, a Dutch clipping or acronym of `base`, short for it with its meaning?",
	Short: "Yes: `word` is short for `base`",
	NotShort: "No: `word` does not shorten `base`, or means something else",
} as const;

export const dutchParticiple = {
	task: "Say which Dutch verb the adjective's Canonical Form is a participle of, by its form: its voltooid deelwoord (past participle), or its tegenwoordig deelwoord (present participle in -end/-nd), letter for letter. A participle whose meaning moved away from its verb still names that verb («verheven»: «verheffen»).",
	reflexive:
		"Name the Dutch verb without «zich», also when the adjective comes from its reflexive use («verliefd»: «verlieven», «verbaasd»: «verbazen»).",
	parts: "Write the verb's dictionary infinitive (`verb`), its separable prefix or null (`separablePrefix`; an inseparable prefix such as be-/ver-/ont-/her-/er-/ge- is null), and the participle the adjective is (`participle`).",
	none: "Answer {verb: null} for a plain adjective, an on- negation form («onbekend»), or a word no Dutch verb builds as its participle.",
	formQuestion:
		"A writer claims the Dutch adjective `adjective` is a participle of the verb `verb`. Conjugate the verb yourself: is it a Dutch verb, and is the adjective, letter for letter, its past or present participle?",
	formYes: "Yes: the adjective is that verb's participle",
	formNo: "No: the verb builds no participle spelled so, or is no Dutch verb",
	meaningQuestion:
		"The Dutch adjective's form is a participle of `verb`. Does a current meaning of that verb paraphrase the Reading's meaning, the one its Emoji Description names?",
	verbal: "Verbal: a current meaning of the verb paraphrases it, figurative ones included («gekookt»: has been cooked)",
	drifted:
		"Drifted: no current meaning of the verb paraphrases it; the verb only explains the form («verheven» 'lofty/sublime')",
	unsure: "Cannot decide defensibly",
} as const;

export const dutchLocutionType = {
	question:
		"Which type is this Dutch Locution in the meaning its Emoji Description names?",
	idiom: "Idiom: an established Dutch expression whose meaning is not the sum of its words («de kat uit de boom kijken», «met de deur in huis vallen»)",
	collocation:
		"Collocation: a Dutch support-verb construction (lichtwerkwoordconstructie) whose verb only supports its noun or adjective predicate («een beslissing nemen»: beslissen; «rekening houden met»: meerekenen)",
	none: "Neither: neither an idiom nor a support-verb construction: a fixed pairing or adverbial formula whose words keep their own meanings («'s morgens», «op tijd», «ten opzichte van»)",
} as const;

export const dutchSayingType = {
	question: "Which type of Dutch Saying is this?",
	proverb:
		"Proverb: a traditional Dutch proverb with no known author («Oost west, thuis best», «Wie niet waagt, wie niet wint»)",
	wingedWord:
		"Winged Word: a quotation from a known writer, work, or historical figure used as a saying",
	attribution:
		"The Saying is a Winged Word, a line from a known source. Name its source as `Author, Work`, omitting the work if unknown.",
	attributionOutput:
		"Answer with the attribution alone as the JSON string, or null when no source is known.",
} as const;

export const dutchFormulaRole = {
	question:
		"Which conversational routine does this Dutch formula perform in the meaning its Emoji Description names?",
	options: {
		Greeting: "Greeting: opens an encounter («goedemorgen», «hoi»)",
		Farewell:
			"Farewell: closes an encounter or letter («tot ziens», «doei»)",
		Thanks: "Thanks: expresses gratitude («dank je wel», «bedankt»)",
		Apology: "Apology: excuses oneself or asks pardon («sorry», «pardon»)",
		Sympathy:
			"Sympathy: condoles or wishes someone well in misfortune («gecondoleerd», «beterschap»)",
		Request: "Request: asks someone to do something («alsjeblieft»)",
		Acknowledgment:
			"Acknowledgment: a fixed formula confirming receipt or agreement («akkoord», «prima»); plain «ja»/«nee» is none",
		Refusal:
			"Refusal: a fixed formula declining an offer or request; plain «nee» is none",
		Reaction:
			"Reaction: a fixed reply to a trigger («graag gedaan» after thanks)",
		Initiation: "Initiation: opens a turn or catches someone's attention",
		Transition:
			"Transition: moves a conversation to another topic or stage",
		None: "None: an exclamation of feeling, laughter, sound word, plain yes/no, or wish/congratulation",
	},
} as const;

export const dutchLicenceConfig = {
	markerForms: {
		NoPlural: "no plural: the noun is used in the singular only",
		PluralOnly: "no singular: the noun is used in the plural only",
	},
	dimensionParts: {
		plural: "the Dutch plural (meervoud)",
		preterite:
			"the singular past tense (onvoltooid verleden tijd enkelvoud, hij …)",
		preteritePlur:
			"the plural past tense (onvoltooid verleden tijd meervoud, wij …)",
		pastParticiple: "the past participle (voltooid deelwoord)",
	} satisfies Partial<Record<Dumrel.DimensionId, string>>,
	licencePolicy: {
		task: "`reading` names one Reading of a Dutch Lemma: `lemma` is its Canonical Form, `kind` its word class, and its `emojiDescription` names the Reading's one meaning. `markedSentence` marks one occurrence of it with <TARGET>…</TARGET>. Each question names one part of the paradigm (`part`) and lists candidate `forms`: some may belong to this meaning, others to another meaning.",
		takes: "Pick the option that lists exactly the forms Van Dale / Groene Boekje gives this meaning for `part`. Pick several forms only when the dictionary gives them as true alternatives of this one meaning.",
		conditioned:
			"Meanings of one Dutch word can inflect differently in plural («portier»: «portiers» vs «portieren»; «bank»: «banken») or past forms. Leave out every form kept to another meaning.",
		evidence:
			"The sentence shows which meaning is meant and nothing more: judge every form by what this meaning takes, whether or not the sentence uses it.",
	},
	licenceQuestion:
		"Which of `forms` does a Dutch dictionary give as the `part` of the meaning in `reading`?",
} as const;
