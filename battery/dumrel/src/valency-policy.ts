import type * as Dumling from "dumling/types";
import type {
	DutchValencyComplement,
	EnglishValencyComplement,
	HebrewValencyComplement,
} from "./generated/types.js";
import { lookupRoute, type RoutePolicy } from "./route-policy.js";
import type { GermanValencyComplement, ValencyComplement } from "./types.js";

type ComplementKind = ValencyComplement["kind"];
/** Each language's complement vocabulary; a language missing here takes no frame. */
type ComplementsByLanguage = {
	de: GermanValencyComplement;
	he: HebrewValencyComplement;
	en: EnglishValencyComplement;
	nl: DutchValencyComplement;
};
/** Every language's table, each keyed by that language's routes and holding its own complement kinds. */
export type ValencyPolicy = {
	readonly [L in keyof ComplementsByLanguage]: RoutePolicy<
		L,
		readonly ComplementsByLanguage[L]["kind"][]
	>;
};

const germanVerbComplements = [
	"Case",
	"Preposition",
	"Adverbial",
	"Predicative",
	"Clause",
	"Reflexive",
] as const;
const germanAdjectiveComplements = [
	"Case",
	"Preposition",
	"Adverbial",
	"Clause",
] as const;
const germanNounComplements = ["Preposition", "Clause"] as const;
const functionOrPreposition = [
	"Subject",
	"DirectObject",
	"Preposition",
] as const;
const positionOrPreposition = [
	"Subject",
	"DirectObject",
	"IndirectObject",
	"Preposition",
] as const;
const englishVerbComplements = [...positionOrPreposition, "Reflexive"] as const;
const dutchVerbComplements = [
	"Subject",
	"DirectObject",
	"IndirectObject",
	"Preposition",
	"Adverbial",
	"Predicative",
	"Clause",
	"Reflexive",
] as const;
const dutchAdjectiveComplements = [
	"Subject",
	"DirectObject",
	"IndirectObject",
	"Preposition",
	"Adverbial",
	"Clause",
] as const;
const dutchNounComplements = ["Preposition", "Clause"] as const;

/**
 * The complements each language × Family × Kind route lets its Valency Frame
 * hold, chosen per route the way ADR 0032 chooses Core Features. A route
 * missing here takes no frame. German verbs take every German kind; adjectives
 * all but Predicative and Reflexive. German nouns take governed prepositions (`Angst vor`)
 * and clauses, beside a preposition (`die Freude darauf, dass …`) or alone
 * (`der Versuch, etw zu tun`); their bare cases are attributes, not valency.
 * A Locution route takes the frame of the Lexeme route with its Kind (ADR
 * 0039): `Angst haben vor`. Hebrew mirrors the German choices with its own
 * complements: nouns take only governed prepositions, and it has no framed
 * Locution route yet. English makes the same choices with its own complements,
 * and only its verbs take a Reflexive (`pride oneself on`). Dutch mirrors
 * German's route coverage with caseless complements (`Subject`,
 * `DirectObject`, `IndirectObject`, `Preposition`, `Adverbial`, `Predicative`,
 * `Clause`, and verbal `Reflexive`; nl/ADR-0009). Hebrew takes no Reflexive:
 * HITPAEL is a binyan, not a pronoun (ADR 0052).
 */
const valencyPolicy = {
	de: {
		Lexeme: {
			VERB: germanVerbComplements,
			ADJ: germanAdjectiveComplements,
			NOUN: germanNounComplements,
		},
		Locution: {
			VERB: germanVerbComplements,
			ADJ: germanAdjectiveComplements,
			NOUN: germanNounComplements,
		},
	},
	he: {
		Lexeme: {
			VERB: functionOrPreposition,
			ADJ: functionOrPreposition,
			NOUN: ["Preposition"],
		},
	},
	en: {
		Lexeme: {
			VERB: englishVerbComplements,
			ADJ: positionOrPreposition,
			NOUN: ["Preposition"],
		},
		Locution: {
			VERB: englishVerbComplements,
			NOUN: ["Preposition"],
		},
	},
	nl: {
		Lexeme: {
			VERB: dutchVerbComplements,
			ADJ: dutchAdjectiveComplements,
			NOUN: dutchNounComplements,
		},
		Locution: {
			VERB: dutchVerbComplements,
			ADJ: dutchAdjectiveComplements,
			NOUN: dutchNounComplements,
		},
	},
} satisfies ValencyPolicy;

/** The complement kinds a Reading of this Lemma's route may hold; empty takes no frame. */
export function allowedComplementKinds(
	lemma: Dumling.LemmaRoute,
): readonly ComplementKind[] {
	return lookupRoute<readonly ComplementKind[]>(valencyPolicy, lemma) ?? [];
}
