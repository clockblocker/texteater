import {
	type ExpletiveSlot,
	expletiveSlotFromValency,
} from "../../../../shared/expletive-slot";
import {
	type ReflexiveSlot,
	reflexiveSlotOf,
} from "../../../../shared/reflexive-slot";
import type { NoteDataFor } from "../note/data";

/**
 * A Citation: how a Note prints a Reading, its Canonical Form with any
 * subject expletive and lexical reflexive its Valency Frame holds (ADR 0052).
 * Each language places them, so the presenter comes with its registry; a
 * renderer only joins the parts. A Lemma, a Shadow or a link target names
 * no Reading, so it shows the bare Canonical Form and needs no presenter.
 */
export type CitationPart =
	| { readonly kind: "Words"; readonly text: string }
	| {
			readonly kind: "Expletive";
			readonly text: string;
			/** The Reading takes an expletive or a personal subject: `(es) fehlen`. */
			readonly optional: boolean;
	  }
	| {
			readonly kind: "Reflexive";
			readonly text: string;
			/** The Reading takes its reflexive or leaves it out: `(sich) ausruhen`. */
			readonly optional: boolean;
	  };

/** What a Citation is printed from: a Reading's Lemma, emoji, Reflexive Slot, and Expletive Slot. */
export type CitedReading = {
	readonly lemma: {
		readonly canonicalForm: string;
		readonly language?: string;
		readonly kind?: string;
	};
	readonly emojiDescription?: string;
	readonly reflexive: ReflexiveSlot | null;
	readonly expletive?: ExpletiveSlot | null;
};

export type CitationPresenter = (
	reading: CitedReading,
) => readonly CitationPart[];

/** A Citation without a reflexive or expletive, for a language that places none yet. */
export const bareCitation: CitationPresenter = ({ lemma }) => [
	{ kind: "Words", text: lemma.canonicalForm },
];

/** One part as printed: an Optional expletive or reflexive in parentheses, `(es)`, `(sich)`. */
export function citationPartText(part: CitationPart): string {
	return (part.kind === "Reflexive" || part.kind === "Expletive") &&
		part.optional
		? `(${part.text})`
		: part.text;
}

/** A Citation as one run of text: `es geben`, `(es) fehlen`, `sich erinnern`, `(sich) ausruhen`. */
export function citationText(parts: readonly CitationPart[]): string {
	return parts.map(citationPartText).join(" ");
}

/** The Reading a Reading Note shows, cited by its Valency Frame and Expletive Slot. */
export function citedNoteReading(note: {
	readonly reading: {
		readonly lemma: {
			readonly canonicalForm: string;
			readonly language?: string;
			readonly kind?: string;
		};
		readonly emojiDescription: string;
	};
	readonly knowledge: Pick<NoteDataFor<"Reading">["knowledge"], "valency">;
	readonly expletive?: ExpletiveSlot | null;
}): CitedReading {
	return {
		lemma: note.reading.lemma,
		emojiDescription: note.reading.emojiDescription,
		reflexive: reflexiveSlotOf(
			note.knowledge.valency,
			note.reading.emojiDescription,
			note.reading.lemma.language,
		),
		expletive:
			note.expletive !== undefined
				? note.expletive
				: expletiveSlotFromValency(
						note.knowledge.valency,
						note.reading.lemma,
					),
	};
}
