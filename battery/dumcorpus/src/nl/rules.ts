import type * as Dumling from "dumling/types";
import type { Rule } from "../corpus-types.js";

const nlLexeme = (...kinds: readonly Dumling.Kind<"nl", "Lexeme">[]) =>
	kinds.map((kind) => ({
		language: "nl" as const,
		family: "Lexeme" as const,
		kind,
	}));

const nlLocution = (...kinds: readonly Dumling.Kind<"nl", "Locution">[]) =>
	kinds.map((kind) => ({
		language: "nl" as const,
		family: "Locution" as const,
		kind,
	}));

/** Dutch classification Rules (ADR 0037, nl/ADR-0001..0010). */
export const dutchRules: readonly Rule[] = [
	{
		id: "nl/compositional-verbal-surface",
		statement:
			"A Dutch finite auxiliary (hebben, zijn, worden, zullen, krijgen, laten) folds into the main verb's Surface in auxiliary-first red order; conditional zou marks Past + future Yes, and subject-expletive het joins the verbal Surface.",
		adrs: ["nl/ADR-0001", "nl/ADR-0002", "nl/ADR-0007"],
		routes: nlLexeme("VERB", "AUX"),
		records: [
			"nl/het-regent-vandaag",
			"nl/wij-hebben-op-de-trein-gewacht",
			"nl/het-boek-wordt-door-haar-gelezen",
			"nl/zij-zou-morgen-komen",
		],
	},
	{
		id: "nl/separable-verb-and-te-infinitive",
		statement:
			"A Dutch separable verb's finite word and split-off particle form one VERB Attestation stored joined in base order (opbel); infinitival te stays a separate PART token outside the verb's members (op te bellen).",
		adrs: ["nl/ADR-0001", "nl/ADR-0007", "nl/ADR-0008"],
		routes: nlLexeme("VERB", "PART"),
		records: ["nl/ik-bel-haar-morgen-op", "nl/ik-probeer-hem-op-te-bellen"],
	},
	{
		id: "nl/noun-gender-and-article",
		statement:
			"A Dutch noun carries Core gender Com (de), Neut (het), mixed Com/Neut, or null for pluralia tantum; its Head owns de, het, or een via articleEvidence, and Surfaces mark number only.",
		adrs: ["ADR-0040", "nl/ADR-0008"],
		routes: nlLexeme("NOUN", "DET"),
		records: [
			"nl/zij-herinnert-zich-het-oude-huis",
			"nl/een-groot-huis-en-een-grote-hond",
			"nl/hij-heeft-zo-n-mooi-hondje",
		],
	},
	{
		id: "nl/diminutive-is-separate-neut-noun",
		statement:
			"Every Dutch diminutive (-je, -tje, -etje, -pje, -kje) is its own Lexeme NOUN Lemma with Core gender Neut rather than an inflectional Surface of its base noun.",
		adrs: ["nl/ADR-0004"],
		routes: nlLexeme("NOUN"),
		records: ["nl/hij-heeft-zo-n-mooi-hondje"],
	},
	{
		id: "nl/adjective-definite-gender-agreement",
		statement:
			"Dutch attributive ADJ Surfaces mark definite, gender, and number so bare indefinite neuter singular (een groot huis) is distinguished from inflected -e (het grote huis, een grote hond).",
		adrs: ["nl/ADR-0008"],
		routes: nlLexeme("ADJ"),
		records: [
			"nl/zij-herinnert-zich-het-oude-huis",
			"nl/een-groot-huis-en-een-grote-hond",
		],
	},
	{
		id: "nl/caseless-valency-and-reflexive",
		statement:
			"Dutch governors record caseless valency slots (Subject, DirectObject, IndirectObject, Preposition, and verbal Reflexive); lexical reflexives stay out of normalizedSurface and mark Required Reflexive Readings with 🪞.",
		adrs: ["ADR-0034", "ADR-0052", "nl/ADR-0009"],
		routes: nlLexeme("VERB", "ADJ", "NOUN"),
		records: [
			"nl/zij-herinnert-zich-het-oude-huis",
			"nl/wij-hebben-op-de-trein-gewacht",
		],
	},
	{
		id: "nl/weak-pronouns-and-syncretisms",
		statement:
			"Dutch full-word weak pronouns (je, me, we, ze, ie) are authored PRON pillar cells with Core variant Short; ambiguous referent-dependent forms (zij, ze, die, deze) use ADR 0046 Lemma Syncretisms.",
		adrs: ["ADR-0046", "nl/ADR-0005"],
		routes: nlLexeme("PRON"),
		records: ["nl/ik-bel-haar-morgen-op", "nl/ze-komen-s-morgens-wel-even"],
	},
	{
		id: "nl/closed-part-inventory",
		statement:
			"Dutch PART is closed and typed: niet (polarity Neg), infinitival te (partType Inf), and the authored modal/discourse particles (partType Mod: maar, eens, even, toch, wel, hoor, nou, gewoon, eigenlijk, immers, al, pas, nog, soms, dan, vast).",
		adrs: ["ADR-0021", "nl/ADR-0008"],
		routes: nlLexeme("PART"),
		records: [
			"nl/ik-probeer-hem-op-te-bellen",
			"nl/ze-komen-s-morgens-wel-even",
		],
	},
	{
		id: "nl/fusions-clitics-and-frozen-locutions",
		statement:
			"Multi-word Dutch contractions (zo'n = zo + 'n, da's = dat + is) are Fused members attested piece by piece, while frozen 's-adverbials ('s morgens) and ten/ter expressions stay unsplit as Locutions.",
		adrs: ["ADR-0035", "ADR-0039", "nl/ADR-0010"],
		routes: [
			...nlLexeme("ADV", "DET", "PRON", "VERB", "AUX", "NOUN"),
			...nlLocution("ADV", "ADP", "VERB"),
		],
		records: [
			"nl/hij-heeft-zo-n-mooi-hondje",
			"nl/ze-komen-s-morgens-wel-even",
		],
	},
];
