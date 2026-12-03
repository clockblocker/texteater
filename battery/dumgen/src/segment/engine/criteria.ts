/**
 * Shared Dumcorpus Rule Choice criteria and piece-formatting helpers for the
 * unified `segment.inUnits` Rule Auditor & Symmetric Rescue engine.
 */
import { choice } from "../ask.js";
import type { EnginePiece, EngineSentence } from "./types.js";

export const DE_PERFECT_AUX_CRITERIA: Readonly<Record<string, string>> = {
	haben: "haben: in this sense the verb takes an accusative object, is reflexive, or names an activity or a lasting situation, and no change of place or state happens to its subject (Er hat das Geld ausgegeben; Sie hat die Tür geschlossen; Er hat sich verliebt; Sie hat lange geschlafen)",
	sein: "sein: in this sense the verb names a change of place or state that happens to its subject, with no accusative object, or it is sein, bleiben, werden, geschehen or passieren (Er ist gegangen; Sie ist eingeschlafen; Der Zug ist angekommen; Er ist geblieben; Es ist geschehen)",
	either: "Either, with this sense, and nothing decides between them (Er hat getanzt or Er ist durch den Saal getanzt)",
	other: "The piece is no participle of a verb",
};

export const NL_PERFECT_AUX_CRITERIA: Readonly<Record<string, string>> = {
	hebben: "hebben: in this sense the verb takes a direct object, is reflexive, or names an activity/lasting state with no change of place or state to its subject (Hij heeft het boek gelezen; Zij heeft de deur gesloten)",
	zijn: "zijn: in this sense the verb names a change of place or state happening to its subject with no direct object, or it is zijn, blijven, worden, gebeuren (Hij is vertrokken; De trein is aangekomen; Het is gebeurd)",
	either: "Either hebben or zijn fits with this sense",
	other: "The piece is not a past participle of a verb",
};

export const VERB_LASSEN_CRITERIA: Readonly<Record<string, string>> = {
	causative:
		"Causative lassen/laten: someone has the action of the infinitive carried out by others, and the clause names nobody who carries it out, in no form; a dative or sich for whom it is done may stand there (Wir lassen das Dach decken; Er hat sich einen Anzug nähen lassen)",
	modal: "The modal passive sich lassen, 'can be done': the subject undergoes the action of the infinitive, and sich stands with lassen (Die Tür lässt sich nicht schließen; Das lässt sich leicht erklären)",
	doer: "The clause names who carries out the action, as an accusative, a von/door-phrase or in another form, or lassen/laten lets or allows it (Sie lässt den Maler die Wand streichen; Er lässt die Kinder draußen spielen; Er ließ den Teller fallen)",
	other: "Not lassen/laten with this infinitive: the infinitive belongs to another verb, or lassen stands on its own (leave, stop)",
};

export const VERB_RECIPIENT_CRITERIA: Readonly<Record<string, string>> = {
	recipient:
		"The recipient passive: the subject receives what is done to it or for it, and the verb adds no meaning of its own; an active clause says the same with the subject as a dative/indirect object (Er bekam ein Buch geschenkt; Sie erhielt den Preis verliehen; Hij kreeg een boek aangeboden)",
	resultative:
		"The subject manages to bring something into the state the participle names (Er bekommt den Motor nicht gestartet: he can't get it started)",
	lexical:
		"The verb means get, receive or keep a thing, and the participle only describes that thing (Er erhielt das Paket beschädigt)",
	other: "The participle does not belong with this verb",
};

export const VERB_STATE_CRITERIA: Readonly<Record<string, string>> = {
	perfect:
		"A perfect: the clause reports the event of the participle's verb, and a simple past would say the same (Der Zug ist abgefahren: fuhr ab; Sie hat das Fenster geöffnet: öffnete; Zij zijn vertrokken)",
	state: "A state: the participle describes, like an adjective, the state the subject or object is in, and no simple past says the same (Das Geschäft ist sonntags geschlossen; Das Museum hat montags geschlossen; Sie ist mit Edelrost überzogen; De deur is gesloten)",
	open: "Either reading fits, and nothing in the sentence decides between them",
	other: "The piece is no participle that this verb combines with",
};

const VERB_EXPLETIVE_CRITERIA: Readonly<Record<string, string>> = {
	selected:
		"A subject es/het/it that the verb lexically selects and that refers to nothing (es gibt, es regnet, es geht um, es steht so mit ihr, wie geht es dir, het regent, sneeuwde het); weather or time with sein/zijn counts too (Es ist schon spät)",
	positional:
		"Only fills the first position, and the real subject stands later in the clause (Es fehlten zwei Stühle; Es wartete eine Überraschung auf uns)",
	anticipatory:
		"Stands for a dass/dat/that-, ob-, wenn- or infinitive clause that follows (Es ist wichtig, dass alle kommen)",
	referential:
		"Refers to a thing, person, fact or situation the text names or means (Das Auto? Es fährt wieder; Wij vinden het niet erg)",
	object: "Is an object of the verb, not its subject (Er hat es eilig; Wij vinden het erg)",
	other: "Does not go with this verb",
};

const VERB_REFLEXIVE_CRITERIA: Readonly<Record<string, string>> = {
	lexical:
		"The verb needs the reflexive in this sense: it refers back to the subject, and an ordinary object in its place would change the sense or make no sense (sich schämen, sich beeilen, sich weigern, sich irren, sich klar machen, zich herinneren)",
	free: "An ordinary object could stand in its place with the same sense of the verb: the subject only happens to act on itself (verteidigt sich: verteidigt ihn; rasiert sich: rasiert den Kunden)",
	dative: "A dative for whom something is done, or whose body it concerns (putzt sich die Zähne; zieht sich die Jacke an; kauft sich ein Buch)",
	reciprocal: "Each other (sie küssen sich: küssen einander)",
	other: "The pronoun does not belong with this verb",
};

export const GOVERNED_PREP_CRITERIA: Readonly<Record<string, string>> = {
	governed:
		"Governed: the word selects this very preposition in this sense, a prepositional complement as E-VALBU counts it. Its stand-in is da(r)-/er- with the preposition (darauf, davon, eraan), never dort/dorthin/there, and with another preposition the word would lose this sense or the sentence would break (denkt an ihre Mutter; achtet auf den Verkehr; abhängig von seinen Eltern; die Hoffnung auf Frieden; wachten op de trein; trots op haar werk; depend on)",
	fixed: "Fixed: the preposition is a fixed word of an idiom or collocation the word belongs to here, and an ordinary synonym would break it (auf dem Holzweg sein, zur Sprache bringen, rekening houden met)",
	place: "Place or direction: the word needs or allows a place, a direction or a level, an adverbial complement, and the preposition only says which one. Its stand-in is dort, dorthin, dahin or daher, and another preposition of place or direction fits with the same sense (schaut auf das Meer: schaut dorthin; legt den Schlüssel unter die Matte; wohnt in Rostock; blickt auf die Uhr; springt auf den Tisch)",
	adjunct:
		"Free adjunct: time, cause, purpose, manner, means, passive agent (von/durch/door/by), accompaniment, or the case/circumstance something holds in; the word does not ask for it, and it could be added to almost any clause (nach dem Konzert, seit Dienstag, wegen des Streiks, mit dem Fahrrad, durch einen Tunnel, op het station, tijdens de reis, voor haar)",
	elsewhere:
		"Elsewhere: another word of the sentence governs the preposition, it is part of a two-part preposition or circumposition (um … willen, von … an) or split pronominal adverb (er … aan), or the word takes no preposition at all",
	particle:
		"No preposition: it is the separable/phrasal particle of the verb standing apart from it, and has no noun phrase of its own (hört mit dem Rauchen auf, macht die Tür auf, belde haar op, look it up)",
};

export const LITERAL_IDIOM_CRITERIA: Readonly<Record<string, string>> = {
	literal:
		"Literal: the words mean what they say here, the action and the place or thing are real ones (greift dem Kind unter die Arme, um es hochzuheben; legt das Baby ins Bettchen)",
	none: "No idiom: the words form no established expression with this verb",
	idiom: "An idiom: an established expression whose meaning here is not the sum of its words (jemandem unter die Arme greifen 'help'; aus der Haut fahren; zur Verfügung stellen; in Anspruch nehmen; rekening houden met), also when one of its words is changed or played on",
};

export const FIXED_MEMBER_CRITERIA: Readonly<Record<string, string>> = {
	free: "A free part: a subject, object, complement or modifier that the expression only takes, where another word of its kind could stand in the same sense, das for es included (die Kosten in nahm die Kosten in Kauf; die Daten in stellen die Daten zur Verfügung)",
	literal:
		"The words are meant literally here, so no expression joins them (Holzweg in ging auf dem Holzweg durch den Wald)",
	none: "No established expression joins these words (Hut in kaufte einen Hut)",
	fixed: "A fixed part of one established expression with the other words, an idiom, support-verb collocation, fixed phrase or routine formula: the expression needs this very word, and an ordinary synonym or another word of its kind would break it (Kauf in nahm … in Kauf; Holzweg in war auf dem Holzweg; Verhältnis in im Verhältnis zu)",
};

export const SAYING_CRITERIA: Readonly<Record<string, string>> = {
	whole: "A complete proverb, famous quotation or aphorism that people cite as a saying, in exactly this wording (Morgenstund hat Gold im Mund; Wer nichts weiß, muss alles glauben)",
	fragment:
		"The start of such a saying or a changed wording of one, standing for it (Wer im Glashaus sitzt …; Aller Anfank ist schwer with a typo)",
	plus: "A saying together with other words around it, such as the clause that introduces or comments on it",
	maxim: "A general maxim about life, stated as a timeless truth in the style of an aphorism, even if you do not know its author",
	idiom: "An ordinary sentence that only uses an idiom or fixed phrase inside it (Er ließ die Katze aus dem Sack; Sie hat den Faden verloren), not a saying",
	none: "An ordinary statement, question or description, not a saying",
};

export function pieceGloss(piece: EnginePiece): string {
	const parts = [piece.text];
	if (piece.surface !== piece.text) {
		parts.push(`stands for "${piece.surface}"`);
	}
	if (piece.fusedWord) {
		parts.push(`part of the written word "${piece.fusedWord}"`);
	}
	return parts.join(", ");
}

export function pieceRef(piece: EnginePiece): string {
	return `\`pieces.p${piece.id}\` ("${piece.text}")`;
}

export function joinPieceRefs(
	sentence: EngineSentence,
	ids: readonly number[],
): string {
	return ids
		.map((id) => {
			const piece = sentence.pieces[id - 1];
			return piece ? pieceRef(piece) : `\`pieces.p${id}\``;
		})
		.join(", ");
}

export function wordingOfIds(
	sentence: EngineSentence,
	ids: readonly number[],
): string {
	const { pieces, segments } = sentence;
	const sorted = [...new Set(ids)].sort((a, b) => a - b);
	let text = "";
	for (const [position, id] of sorted.entries()) {
		const piece = pieces[id - 1];
		if (!piece) continue;
		const previous = pieces[(sorted[position - 1] ?? 0) - 1];
		if (previous && previous.id === piece.id - 1) {
			text += segments
				.slice(previous.segment + 1, piece.segment)
				.map((seg) => seg.text)
				.join("");
		} else if (previous) {
			text += " … ";
		}
		text += piece.text;
	}
	return text;
}

export function reflexiveAuditQuestion(dp: EnginePiece, hp: EnginePiece) {
	return choice(
		`In \`sentence\`, is the reflexive ${pieceRef(dp)} a lexically required part of the verb ${pieceRef(hp)}?`,
		VERB_REFLEXIVE_CRITERIA,
	);
}

export function expletiveAuditQuestion(dp: EnginePiece, hp: EnginePiece) {
	return choice(
		`In \`sentence\`, what is ${pieceRef(dp)} to the verb ${pieceRef(hp)}?`,
		VERB_EXPLETIVE_CRITERIA,
	);
}

export function governedPrepAuditQuestion(
	sentence: EngineSentence,
	dp: EnginePiece,
	hp: EnginePiece,
	snippet: readonly number[],
) {
	const opens =
		snippet.length > 1
			? ` ${pieceRef(dp)} may open "${wordingOfIds(sentence, snippet)}".`
			: "";
	return choice(
		`In \`sentence\`,${opens} Does ${pieceRef(hp)} govern the preposition ${pieceRef(dp)} here, or is ${pieceRef(dp)} free?`,
		GOVERNED_PREP_CRITERIA,
	);
}
