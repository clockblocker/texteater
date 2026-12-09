/**
 * Closed-class identity for German uninflected function words, from the
 * #734 ruling (2026-09-29, issuecomment-5897200578): PART is nicht,
 * infinitive zu and the modal particles; focus and degree words and
 * sentence adverbs are ADV; answers are INTJ; aber is CCONJ in every
 * position. Since the 2026-10-29 ruling, a sense DWDS files under its
 * Adjektiv is ADJ however it is used (Rule de/adjective-stays-adj), so
 * wirklich, offenbar, wahrscheinlich, natürlich, ziemlich, recht and früh
 * route as open adjectives and are not listed here. The negation adverbs
 * (nie, niemals, keineswegs, …) are ADV outright: nicht is the ruling's only
 * negating PART. A piece whose spelling the ruling covers chooses among the uses
 * the ruling gives that spelling, and the use implies the route (Dumgen ADR
 * 0007's closed-class rule, extended to PART as #734 allows).
 *
 * dumcorpus authors the PART members (#747). This file holds only the
 * ruling's routing of each spelling and the criteria the judge weighs its
 * uses by; `tests/segment/de/kept-lists.test.ts` checks that every
 * spelling it routes to PART is an authored member.
 */
import type { RouteKey } from "./routes.js";
import type { Piece, Sentence } from "./sentence.js";

export type ClosedClassQuestion = {
	readonly instructions: (piece: string) => string;
	readonly criteria: Readonly<Record<string, string>>;
};

type Use = { readonly description: string; readonly route: RouteKey };

const modal = (example: string): Use => ({
	description: `A modal particle: unstressed, in the middle of the clause, adding the speaker's attitude rather than content; it cannot stand first or answer a question (${example})`,
	route: "Lexeme/PART",
});
const focus = (example: string): Use => ({
	description: `A focus word picking out one part of the sentence (${example})`,
	route: "Lexeme/ADV",
});
const adverb = (description: string): Use => ({
	description,
	route: "Lexeme/ADV",
});
const adjective = (description: string): Use => ({
	description,
	route: "Lexeme/ADJ",
});
const noun = (description: string): Use => ({
	description,
	route: "Lexeme/NOUN",
});
const verb = (description: string): Use => ({
	description,
	route: "Lexeme/VERB",
});
const answer = (example: string): Use => ({
	description: `An answer word replying to a question, also reported (${example})`,
	route: "Lexeme/INTJ",
});

/** The uses the #734 ruling gives each spelling. */
export const uses: Readonly<Record<string, Readonly<Record<string, Use>>>> = {
	ja: {
		modal: modal("Du kennst den Weg ja"),
		answer: answer("Kommst du? – Ja."),
		noun: noun(
			"The noun 'yes, consent', capitalized (ein klares Ja, sein Ja geben)",
		),
	},
	doch: {
		modal: modal("Komm doch herein"),
		answer: answer("Kommst du nicht? – Doch."),
		conjunction: {
			description:
				"A conjunction 'but, yet' joining two clauses or phrases (Er wollte kommen, doch der Zug fiel aus)",
			route: "Lexeme/CCONJ",
		},
		adverb: adverb(
			"Stressed 'after all, nevertheless' (Er ist doch gekommen; dann doch)",
		),
	},
	denn: {
		modal: modal("Kann er denn sterben?"),
		conjunction: {
			description:
				"A conjunction 'because, for' opening a main clause (Wir gehen, denn es wird spät)",
			route: "Lexeme/CCONJ",
		},
	},
	aber: {
		conjunction: {
			description:
				"The conjunction 'but, however', in any position of its clause (aber er kam; Bald aber lernte er)",
			route: "Lexeme/CCONJ",
		},
		modal: modal("Das ist aber schön!"),
		noun: noun(
			"The noun 'but, objection', capitalized (ohne Wenn und Aber, kein Aber)",
		),
	},
	halt: {
		modal: modal("Dann warten wir halt"),
		interjection: {
			description: "The exclamation 'stop!' (Halt!)",
			route: "Lexeme/INTJ",
		},
		noun: noun(
			"The noun 'hold, support, stop', capitalized (keinen Halt finden, ohne Halt, der nächste Halt)",
		),
		verb: verb(
			"The verb halten 'to hold, stop', imperative (Halt den Mund!, Halt das kurz!)",
		),
	},
	mal: {
		modal: modal(
			"Sieh mal; Komm mal her; Ich versuche es mal; Das ist nun mal so",
		),
		once: adverb(
			"Short for einmal: 'once, formerly, at some time' (Ich war mal dort; die mal regiert haben; wenn du mal Zeit hast), 'again/ever/for now' (noch mal, schon mal, erst mal), 'not even' (nicht mal), or alternating 'sometimes … sometimes' (mal …, mal …)",
		),
		multiplicative: adverb("'times' in multiplication (drei mal vier)"),
		noun: noun(
			"The noun 'time, occasion, mark', capitalized (jedes Mal, zum ersten Mal, dieses Mal)",
		),
		verb: verb(
			"The verb malen 'to paint, draw', imperative (Mal ein Bild!)",
		),
	},
	einmal: {
		modal: modal(
			"Sieh einmal; Komm doch einmal her; Ich möchte euch einmal etwas zeigen; Es ist nun einmal so",
		),
		adverb: adverb(
			"'once, one time, formerly, at some time' (Ich war einmal dort; noch einmal; schon einmal; erst einmal; nicht einmal)",
		),
	},
	eben: {
		modal: modal("Das ist eben so"),
		focus: focus("eben das meinte ich = precisely that"),
		temporal: adverb("'just now' (Sie ist eben gegangen)"),
		adjective: adjective("The adjective 'flat, even' (ein ebener Weg)"),
	},
	wohl: {
		modal: modal("Er wird wohl kommen = I suppose"),
		adverb: adverb(
			"'well' or 'probably' as its own content (Mir ist nicht wohl; wohl bekannt)",
		),
		noun: noun(
			"The noun 'well-being, good', capitalized (zum Wohl, für mein Wohl)",
		),
	},
	eigentlich: {
		modal: modal("Was wolltest du eigentlich?"),
		adjective: adjective(
			"The adjective 'actual, real', also commenting on the statement 'actually, in fact' (die eigentliche Arbeit; eigentlich müsste ich gehen)",
		),
	},
	bloß: {
		modal: modal("Wie konnte das bloß passieren?"),
		focus: focus("Er arbeitet bloß vormittags = only"),
		adjective: adjective("The adjective 'bare, mere' (mit bloßen Händen)"),
	},
	nur: {
		modal: modal("Was hat er nur?"),
		focus: focus("Sie braucht nur einen Schraubendreher = only"),
	},
	etwa: {
		modal: modal("Hast du etwa keinen Schlüssel?"),
		adverb: adverb(
			"'about, approximately' with a number or amount (etwa zehn Leute)",
		),
	},
	schon: {
		modal: modal("Das wird schon klappen"),
		temporal: adverb("'already' (Der Bus kam schon)"),
		focus: focus("schon der Gedanke = the mere thought"),
	},
	auch: {
		modal: modal("Wie heißt du auch gleich?"),
		focus: focus("Ich komme auch = too, also"),
	},
	vielleicht: {
		modal: modal("Das war vielleicht ein Spaß!"),
		adverb: adverb(
			"A sentence adverb 'perhaps, maybe' (Vielleicht kommt er)",
		),
	},
	einfach: {
		modal: modal("Das ist einfach toll"),
		adjective: adjective(
			"The adjective 'simple, simply' in its own sense (eine einfache Aufgabe; einfach erklärt)",
		),
	},
	ruhig: {
		modal: modal("Komm ruhig herein = feel free"),
		adjective: adjective("The adjective 'calm, quiet' (Er blieb ruhig)"),
	},
	zu: {
		infinitive: {
			description:
				"The infinitive marker before an infinitive, without um, ohne or statt (versucht zu schlafen)",
			route: "Lexeme/PART",
		},
		degree: adverb(
			"The degree word 'too' before an adjective or adverb (zu schnell)",
		),
		preposition: {
			description:
				"A preposition 'to, at' opening a phrase (zu Hause, zu ihm)",
			route: "Lexeme/ADP",
		},
	},
	ganz: {
		degree: adverb(
			"The degree word 'quite, fairly, completely' (ganz gut; ganz normal; ganz aufgegessen)",
		),
		adjective: adjective(
			"The adjective 'whole, entire, intact' (die ganze Stadt; das Glas blieb ganz)",
		),
	},
};

/** Spellings with one use only: the ruling decides them outright. */
export const fixed: Readonly<Record<string, RouteKey>> = {
	nicht: "Lexeme/PART",
	nein: "Lexeme/INTJ",
	sehr: "Lexeme/ADV",
	allzu: "Lexeme/ADV",
	gar: "Lexeme/ADV",
	sogar: "Lexeme/ADV",
	lediglich: "Lexeme/ADV",
	selbst: "Lexeme/ADV",
	noch: "Lexeme/ADV",
	erst: "Lexeme/ADV",
	// Negation adverbs: of the negators the ruling makes PART only nicht,
	// so nie and its kin are adverbs, however near nicht the judge hears
	// them (#1340).
	nie: "Lexeme/ADV",
	niemals: "Lexeme/ADV",
	nimmer: "Lexeme/ADV",
	nimmermehr: "Lexeme/ADV",
	nirgends: "Lexeme/ADV",
	nirgendwo: "Lexeme/ADV",
	keineswegs: "Lexeme/ADV",
	keinesfalls: "Lexeme/ADV",
	mitnichten: "Lexeme/ADV",
};

const spelling = (piece: Piece) => piece.word.toLowerCase();

const titleCased = /^\p{Lu}\p{Ll}/u;

/**
 * Whether a piece is capitalized mid-sentence (after another word, a comma or
 * a semicolon) rather than at a sentence, quote or clause-opening position:
 * in German orthography, a Title-cased word there is a noun or nominalization
 * (jedes Mal, ohne Halt, sein eigenes Selbst, kein Nein), not a closed-class
 * function word.
 */
function isMidSentenceCapitalized(
	piece: Piece,
	sentence: Sentence | undefined,
): boolean {
	if (!sentence || !titleCased.test(piece.word)) return false;
	for (let index = piece.segment - 1; index >= 0; index--) {
		const previous = sentence.segments[index];
		if (!previous || previous.kind === "Whitespace") continue;
		return (
			previous.kind !== "Punctuation" ||
			previous.text === "," ||
			previous.text === ";"
		);
	}
	return false;
}

export function closedClassQuestion(
	piece: Piece,
	sentence?: Sentence,
): ClosedClassQuestion | undefined {
	if (isMidSentenceCapitalized(piece, sentence)) return undefined;
	const options = uses[spelling(piece)];
	if (!options) return undefined;
	return {
		instructions: (ref) => `In \`sentence\`, which use of ${ref} is this?`,
		criteria: Object.fromEntries(
			Object.entries(options).map(([key, use]) => [key, use.description]),
		),
	};
}

/** The route a chosen use implies, or the fixed route of a one-use spelling. */
export function closedClassRoute(
	piece: Piece,
	choice: string | undefined,
	sentence?: Sentence,
): RouteKey | undefined {
	if (isMidSentenceCapitalized(piece, sentence)) return undefined;
	const word = spelling(piece);
	if (fixed[word]) return fixed[word];
	return choice === undefined ? undefined : uses[word]?.[choice]?.route;
}

export const hasFixedRoute = (piece: Piece, sentence?: Sentence) =>
	!isMidSentenceCapitalized(piece, sentence) &&
	fixed[spelling(piece)] !== undefined;

/** A Choice over a spelling's uses, as the shares of the routes they imply. */
export function closedClassRouteShares(
	piece: Piece,
	probabilities: Readonly<Record<string, number>>,
): Partial<Record<RouteKey, number>> {
	const options = uses[spelling(piece)] ?? {};
	const shares: Partial<Record<RouteKey, number>> = {};
	for (const [use, share] of Object.entries(probabilities)) {
		const route = options[use]?.route;
		if (route) shares[route] = (shares[route] ?? 0) + share;
	}
	return shares;
}
