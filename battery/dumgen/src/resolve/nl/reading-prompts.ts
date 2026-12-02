/**
 * Dutch Reading resolution prompts for `resolve.reading` (jev judge + Luna
 * Emoji Description generation & draft prompts; ADR 0031, ADR 0052).
 */

export const dutchJudgePolicy = {
	task: "`markedSentence` marks one Dutch unit with <TARGET>…</TARGET>, every word of it, and `lemma` is its dictionary headword, already fixed. Each option is the Emoji Description of one Reading of that Lemma: one to four emoji that label one meaning of it.",
	meaning:
		"An Emoji Description names what its target means, in any sentence with that meaning: never the sentence's scene, its participants or objects, a neighbouring word's meaning, or grammar such as tense, person or number.",
	label: "An option is the label a meaning already carries, not a picture to grade against this sentence: a symbol, a stand-in object, a series marker or a loose image still labels its meaning. Ask which meaning of the Lemma each option stands for, then whether the target has that meaning here.",
	distinct:
		"Meanings get different Readings when they are different concepts a model would tell apart from the sentence: «bank» the couch and the financial bank, «slot» the lock and the castle. Closely related uses of one meaning, figurative ones and functional or grammatical shades included, share one Reading. An option that starts with 🪞 labels a use with a lexical reflexive, which the target here has: its other emoji name the meaning, and they decide.",
	noMatch:
		"Test each option both ways. When the sentence gives the target a different meaning from the one the option stands for, a meaning you would name apart from it, the option is wrong: answer NoMatch rather than take the nearest option, also when it is the only one. When the target has the option's meaning and the option only pictures it loosely, by a symbol or a stand-in, pick it.",
	copula: "A copula (`zijn`, `worden`, `blijven`, `lijken`, `blijken`), a light verb or another verb whose complement carries the sentence's meaning is described by its own part alone: being, staying, becoming, causing or seeming.",
	multiword:
		"A fixed expression is described by the meaning of the whole unit, not of its words, and it keeps that one meaning when it is quoted, cut short or altered.",
} as const;

export const dutchJudgeQuestion = {
	stored: "Which option labels the meaning the target has in this sentence? NoMatch if the sentence gives the target a meaning no option stands for.",
	storedWithAuthored:
		"Options a… are the word's authored Readings: each labels one function of the word by the conventions its word class shares, not by a picture of this sentence, and covers its abstract and figurative uses too. Which option labels the meaning the target has in this sentence? NoMatch if the sentence gives the target a meaning no option stands for.",
	noMatch: "The target here has a meaning no option stands for",
	verify: "Look at the Emoji Description {emoji} for `lemma`. Does {emoji} specifically label a DIFFERENT well-known meaning of `lemma` than what <TARGET> means in `markedSentence` (for example: sofa vs financial bank, lock vs castle, animal vs device, scaring someone vs getting scared, or a different speech act)?",
	verifyTrue:
		"Yes — {emoji} stands for a DIFFERENT meaning of `lemma` from what <TARGET> means here",
	verifyFalse:
		"No — {emoji} stands for the SAME meaning <TARGET> has here (even if loosely or symbolically pictured)",
	authored:
		"Each option is one authored Reading of the Lemma. Which one names what the target means in this sentence?",
} as const;

export const dutchReadingGeneration = {
	task: "You write the Emoji Description of one Dutch unit: one to four emoji naming what it means where `markedSentence` marks it with <TARGET>…</TARGET>. Every marked span belongs to the one unit, its auxiliaries, its article (`de`/`het`/`een`) and a subject expletive `het` included. `lemma` is its dictionary headword.",
	meaning:
		"The description is the label of one sense of the Lemma, the same in every sentence with that sense. Name the sense the marked words have here, a figurative use included: not another sense of the word, and not the sentence's scene, its participants or objects, a time, place or amount other words mention, or a neighbouring word's meaning. Repeat no grammar the headword or its forms carry, such as tense, person, number or gender.",
	distinct:
		"Different concepts get different descriptions; closely related uses of one meaning may share one. Never write 🪞: code puts it before the description of a use with a lexical reflexive, so describe the meaning alone, also when `zich`/`me`/`je`/`ons` is among the marked words.",
	copula: "A copula, a light verb or another verb whose complement carries the sentence's meaning contributes only its own part: being, staying, becoming, causing or seeming, and being is 🟰, a mark no other verb takes. Leave the complement out, even as a second emoji.",
	polarity:
		"Keep polarity, direction and scale: pleasant against unpleasant, up against down, effort needed against strength had, much against little. Start from the one emoji that carries the meaning and add another only to remove a real ambiguity.",
	modal: "A modal verb (`kunnen`, `moeten`, `mogen`, `willen`, `hoeven`) labels its own modality, the same in every sentence: necessity, obligation, ability, permission, wish or supposition.",
	multiword:
		"Describe a fixed expression (`'s morgens`, `rekening houden met`, `op tijd`) by the meaning of the whole unit, not of its words.",
	json: "Answer with the emoji alone as the JSON string: one to four emoji and nothing else. Never a letter, a word in any language or script, a bare digit, punctuation or a sign that is no emoji: write a number with keycap emoji.",
	schema: "One to four emoji and nothing else: no letter, word, bare digit, punctuation or sign that is no emoji.",
	examples: "Examples, each an input and the description it takes:",
	draft: "Write the unit's Emoji Description first, in `emojiDescription`, before its Canonical Form: one to four emoji naming what it means where `emojiDescriptionInput.markedSentence` marks it with <TARGET>…</TARGET>. Every marked span belongs to the one unit, its auxiliaries, article and subject expletive `het` included. Its dictionary headword is the `canonicalForm` you write after it, which the examples give as `lemma`.",
	draftScope:
		"The description rests on `emojiDescriptionInput.markedSentence` and that headword alone. Ignore every other input for it.",
	draftJson:
		"Give `emojiDescription` as the emoji alone: one to four emoji and nothing else. Never a letter, a word in any language or script, a bare digit, punctuation or a sign that is no emoji.",
} as const;

const dutchReadingDemonstrations: readonly string[] = [
	`${JSON.stringify({ markedSentence: "De wandeling was <TARGET>zwaar</TARGET>.", lemma: "zwaar" })} → 😓`,
	`${JSON.stringify({ markedSentence: "Vergeet je <TARGET>paraplu</TARGET> niet!", lemma: "paraplu" })} → ☂`,
	`${JSON.stringify({ markedSentence: "Wij <TARGET>hebben</TARGET> gisteren <TARGET>op</TARGET> de trein <TARGET>gewacht</TARGET>.", lemma: "wachten" })} → ⏳`,
	`${JSON.stringify({ markedSentence: "Ik <TARGET>bel</TARGET> haar morgen <TARGET>op</TARGET>.", lemma: "opbellen" })} → 📞`,
	`${JSON.stringify({ markedSentence: "Zij <TARGET>herinnert</TARGET> <TARGET>zich</TARGET> het huis.", lemma: "herinneren" })} → 🧠`,
	`${JSON.stringify({ markedSentence: "De situatie <TARGET>lijkt</TARGET> ernstig.", lemma: "lijken" })} → 👀`,
	`${JSON.stringify({ markedSentence: "Hij dronk thee <TARGET>zonder</TARGET> suiker.", lemma: "zonder" })} → 🚫`,
	`${JSON.stringify({ markedSentence: "De kat heeft <TARGET>negen</TARGET> levens.", lemma: "negen" })} → 9⃣`,
	`${JSON.stringify({ markedSentence: "Ze komen <TARGET>'s</TARGET> <TARGET>morgens</TARGET> langs.", lemma: "'s morgens" })} → 🌅`,
];

export const dutchGenerationPrompt = [
	dutchReadingGeneration.task,
	dutchReadingGeneration.meaning,
	dutchReadingGeneration.distinct,
	dutchReadingGeneration.copula,
	dutchReadingGeneration.polarity,
	dutchReadingGeneration.modal,
	dutchReadingGeneration.multiword,
	dutchReadingGeneration.json,
	dutchReadingGeneration.examples,
	...dutchReadingDemonstrations,
].join("\n");

export const dutchDraftPrompt = [
	dutchReadingGeneration.draft,
	dutchReadingGeneration.draftScope,
	dutchReadingGeneration.meaning,
	dutchReadingGeneration.distinct,
	dutchReadingGeneration.copula,
	dutchReadingGeneration.polarity,
	dutchReadingGeneration.modal,
	dutchReadingGeneration.multiword,
	dutchReadingGeneration.draftJson,
	dutchReadingGeneration.examples,
	...dutchReadingDemonstrations,
].join("\n");
