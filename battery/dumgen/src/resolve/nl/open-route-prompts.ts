import { dutchEmojiDescriptionSchema } from "./reading.js";
import { dutchDraftPrompt } from "./reading-prompts.js";

export const dutchHeadwordSystemPrompt = [
	"You produce the Dutch dictionary headword (`canonicalForm`) and a draft Emoji Description (`emojiDescription`) for one Dutch unit marked `<TARGET>…</TARGET>` in `markedSentence`.",
	"Follow Dutch dictionary (Van Dale / Groene Boekje) citation conventions:",
	"- Common nouns (`NOUN`): lowercase singular form (`huis`, `hond`, `hondje`, `trein`); pluralia tantum keep their plural (`hersenen`, `kosten`). Diminutives (`hondje`, `meisje`, `kopje`) are their own Lemmas (`hondje`, NEVER `hond`).",
	"- Verbs (`VERB`): lowercase infinitive of the MAIN lexical verb (`wachten`, `lezen`, `komen`, `opbellen`, `herinneren`, `regenen`, `knippen`, `toesturen`). For compound/auxiliary verb units (`hebben gewacht`, `wordt gelezen`, `zou komen`, `krijgt toegestuurd`, `laat knippen`), ALWAYS return the main lexical verb (`wachten`, `lezen`, `komen`, `toesturen`, `knippen`), NEVER the auxiliary (`hebben`, `zijn`, `worden`, `zullen`, `krijgen`, `laten`). Separable verbs keep their prefix joined (`bel … op` → `opbellen`, `op te bellen` → `opbellen`, `opgebeld` → `opbellen`). NEVER include `zich`, `het`, or governed prepositions (`op`, `aan`) in a VERB's `canonicalForm` (`herinnert zich` → `herinneren`, `hebben op gewacht` → `wachten`).",
	'- For `Lexeme/VERB` only, also output `separablePrefix`: the separable prefix string (`"op"`, `"aan"`, `"mee"`, `"uit"`, ...) when the verb is separable (whether split like `bel … op` or joined like `opgebeld`/`opbellen`), or `null` when it is not separable (including inseparable prefixes `be-`, `er-`, `ge-`, `her-`, `ont-`, `ver-`).',
	"- Adjectives (`ADJ`): bare uninflected positive form (`grote` → `groot`, `oude` → `oud`, `groter` → `groot`, `moois` → `mooi`, `beste` → `goed`).",
	"- Proper nouns (`PROPN`): standard Dutch capitalized name without article (`Nederland`, `Rijn`, `Amsterdam`).",
	"- Locutions (`Locution/*`): dictionary citation form of the fixed expression (`'s morgens`, `rekening houden met`, `op tijd`).",
	"- Never include leading articles (`de`, `het`, `een`) in a NOUN/PROPN `canonicalForm`.",
	"",
	dutchDraftPrompt,
].join("\n");

export const dutchForeignHeadwordPrompt = [
	"You produce the exact foreign citation form (`canonicalForm`) for a non-Dutch span marked `<TARGET>…</TARGET>` in `markedSentence`.",
	"Preserve the source language's standard spelling and capitalization (`OK`, `rendez-vous`, `in situ`).",
].join("\n");

export const headwordOutputSchema = {
	type: "object",
	additionalProperties: false,
	required: ["emojiDescription", "canonicalForm"],
	properties: {
		emojiDescription: dutchEmojiDescriptionSchema,
		canonicalForm: {
			type: "string",
			minLength: 1,
			description: "The Dutch dictionary headword (Canonical Form).",
		},
	},
} as const;

export const verbHeadwordOutputSchema = {
	type: "object",
	additionalProperties: false,
	required: ["emojiDescription", "canonicalForm", "separablePrefix"],
	properties: {
		emojiDescription: dutchEmojiDescriptionSchema,
		canonicalForm: {
			type: "string",
			minLength: 1,
			description: "The Dutch verb infinitive (Canonical Form).",
		},
		separablePrefix: {
			type: ["string", "null"],
			description:
				"The separable prefix (e.g. 'op', 'aan', 'mee') if this Dutch verb is separable, else null.",
		},
	},
} as const;

export const foreignHeadwordOutputSchema = {
	type: "object",
	additionalProperties: false,
	required: ["canonicalForm"],
	properties: {
		canonicalForm: {
			type: "string",
			minLength: 1,
			description:
				"The foreign span's exact citation form in its source language.",
		},
	},
} as const;
