import type { ValencyPack } from "../../src/languages/pack.js";

type ValencyPolicy = {
	readonly de: ValencyPack<"de">["policy"];
	readonly he: ValencyPack<"he">["policy"];
	readonly en: ValencyPack<"en">["policy"];
	readonly nl: ValencyPack<"nl">["policy"];
};

const valid = {
	de: { Lexeme: { VERB: ["Case"] }, Locution: { NOUN: ["Preposition"] } },
	he: { Lexeme: { NOUN: ["Preposition"] } },
	en: {},
	nl: { Lexeme: { VERB: ["Preposition", "Reflexive"] } },
} satisfies ValencyPolicy;

const misspelledKind = {
	de: {
		Locution: {
			// @ts-expect-error VREB is no German Locution Kind.
			VREB: ["Case"],
		},
	},
	he: {},
	en: {},
	nl: {},
} satisfies ValencyPolicy;

const misspelledFamily = {
	de: {
		// @ts-expect-error Lexem is no Family.
		Lexem: { VERB: ["Case"] },
	},
	he: {},
	en: {},
	nl: {},
} satisfies ValencyPolicy;

const missingRoute = {
	de: {},
	he: {
		// @ts-expect-error Hebrew has no Locution VERB route.
		Locution: { VERB: ["Preposition"] },
	},
	en: {},
	nl: {},
} satisfies ValencyPolicy;

const foreignComplement = {
	de: {},
	he: {},
	// @ts-expect-error Case is a German complement, not an English one.
	en: { Lexeme: { VERB: ["Case"] } },
	nl: {},
} satisfies ValencyPolicy;

void [valid, misspelledKind, misspelledFamily, missingRoute, foreignComplement];
