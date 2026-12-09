/**
 * Standalone verbless noun phrases (Setzungsnominativ / Ausrufenominativ):
 * a heading, label, title or exclamation with no verb, no preceding
 * case governor and no trailing postposition or governing adjective
 * («Das Wiener Schnitzel!», «Ach je, das arme Kind!», «Das Radio? Geht's
 * wieder?»).
 *
 * Narrowing is per (number, gender): a case other than Nom is dropped
 * only when the phrase's cells also allow Nom for that same number and
 * gender, so an explicitly marked oblique exclamation («Schönen Abend!»,
 * «Keinen Schritt!», «Der Frau!») keeps its oblique cells intact.
 */

import type { Segment, Unit } from "../../../segment/segmented-sentence.js";
import type { PhraseCell } from "./paradigm.js";

const sentenceEnds: ReadonlySet<string> = new Set([".", "!", "?"]);
const enclosingPunctuation: ReadonlySet<string> = new Set([
	"„",
	"“",
	"”",
	"»",
	"«",
	'"',
	"‚",
	"‘",
	"'",
	"(",
	")",
]);
const openingDashes: ReadonlySet<string> = new Set(["–", "—", "-"]);
const clauseVerbs: ReadonlySet<string> = new Set(["VERB", "AUX", "Saying"]);
const heads: ReadonlySet<string> = new Set(["NOUN", "PROPN"]);
const phraseModifiers: ReadonlySet<string> = new Set([
	"ADJ",
	"ADV",
	"NUM",
	"DET",
]);
const leadingFocus: ReadonlySet<string> = new Set(["ADV", "PART"]);
const trailingNominals: ReadonlySet<string> = new Set([
	"NOUN",
	"PROPN",
	"PRON",
]);

const unitAt = (units: readonly Unit[], index: number) =>
	units.find(({ segments }) => segments.includes(index));

const kindOf = (unit: Unit | undefined) =>
	unit === undefined || unit.route === "Unresolved"
		? undefined
		: unit.route.kind;

/** Whether every ResolvableText Segment belongs to a routed unit. */
function fullyRouted(
	segments: readonly Segment[],
	units: readonly Unit[],
): boolean {
	if (units.length === 0) return false;
	for (let index = 0; index < segments.length; index++) {
		if (segments[index]?.kind !== "ResolvableText") continue;
		if (kindOf(unitAt(units, index)) === undefined) return false;
	}
	return true;
}

/**
 * The [start, end) span around [first, last] bounded by sentence-ending
 * punctuation (`.`, `!`, `?`).
 */
function sentenceSpan(
	segments: readonly Segment[],
	first: number,
	last: number,
): { readonly start: number; readonly end: number } {
	let start = 0;
	for (let index = first - 1; index >= 0; index--) {
		const segment = segments[index];
		if (segment?.kind === "Punctuation" && sentenceEnds.has(segment.text)) {
			start = index + 1;
			break;
		}
	}
	let end = segments.length;
	for (let index = last + 1; index < segments.length; index++) {
		const segment = segments[index];
		if (segment?.kind === "Punctuation" && sentenceEnds.has(segment.text)) {
			end = index;
			break;
		}
	}
	return { start, end };
}

/** Whether any VERB, AUX or Saying unit stands before `end`. */
function hasClauseVerbBefore(
	segments: readonly Segment[],
	units: readonly Unit[],
	end: number,
): boolean {
	for (let index = 0; index < end; index++) {
		if (segments[index]?.kind !== "ResolvableText") continue;
		const kind = kindOf(unitAt(units, index));
		if (kind !== undefined && clauseVerbs.has(kind)) return true;
	}
	return false;
}

/** Walks left over prenominal modifiers and an opening DET inside [spanStart, from). */
function expandPhraseStart(
	segments: readonly Segment[],
	units: readonly Unit[],
	from: number,
	spanStart: number,
): number {
	let start = from;
	for (let index = start - 1; index >= spanStart; index--) {
		const segment = segments[index];
		if (!segment || segment.kind === "Whitespace") continue;
		if (segment.kind === "Punctuation") {
			if (segment.text === ",") continue;
			break;
		}
		const unit = unitAt(units, index);
		const unitKind = kindOf(unit);
		if (!unit || unitKind === undefined || !phraseModifiers.has(unitKind))
			break;
		start = Math.min(start, ...unit.segments);
		index = start;
		if (unitKind === "DET") break;
	}
	return start;
}

/** Walks right from a prenominal modifier or DET to its head noun inside (from, spanEnd). */
function expandPhraseEnd(
	segments: readonly Segment[],
	units: readonly Unit[],
	from: number,
	spanEnd: number,
): number {
	for (let index = from + 1; index < spanEnd; index++) {
		const segment = segments[index];
		if (!segment || segment.kind === "Whitespace") continue;
		if (segment.kind === "Punctuation") {
			if (segment.text === ",") continue;
			break;
		}
		const unit = unitAt(units, index);
		const unitKind = kindOf(unit);
		if (!unit || unitKind === undefined) break;
		if (phraseModifiers.has(unitKind)) {
			index = Math.max(index, ...unit.segments);
			continue;
		}
		return heads.has(unitKind) ? Math.max(from, ...unit.segments) : from;
	}
	return from;
}

/** Expands [first, last] to the enclosing noun phrase within [spanStart, spanEnd). */
function phraseBounds(
	segments: readonly Segment[],
	units: readonly Unit[],
	first: number,
	last: number,
	kind: string | undefined,
	enclosing: Unit | undefined,
	spanStart: number,
	spanEnd: number,
): { readonly start: number; readonly end: number } {
	const baseStart = enclosing
		? Math.min(first, enclosing.segments[0] ?? first)
		: first;
	const baseEnd = enclosing
		? Math.max(last, enclosing.segments.at(-1) ?? last)
		: last;
	const start = expandPhraseStart(segments, units, baseStart, spanStart);
	const end =
		kind !== undefined && !trailingNominals.has(kind)
			? expandPhraseEnd(segments, units, baseEnd, spanEnd)
			: baseEnd;
	return { start, end };
}

type PrefixState = "clear" | "afterIntj" | "afterIntjComma";

function stepPrefixPunctuation(
	text: string,
	state: PrefixState,
	sawWord: boolean,
): PrefixState | undefined {
	if (enclosingPunctuation.has(text)) return state;
	if (!sawWord && openingDashes.has(text)) return state;
	if (text === ",") return state === "afterIntj" ? "afterIntjComma" : state;
	return undefined;
}

/**
 * What may stand before a standalone noun phrase in its span: nothing,
 * opening quotes or dialogue dash, leading focus particles (nur, auch),
 * or an interjection separated by a comma («Ach je, das arme Kind!»).
 * An interjection without a comma («Wie geht's ihr heute?», «Hallo Leute!»)
 * is rejected because it may govern or address what follows.
 */
function validPrefixBeforePhrase(
	segments: readonly Segment[],
	units: readonly Unit[],
	spanStart: number,
	npStart: number,
): boolean {
	let state: PrefixState = "clear";
	let sawWord = false;
	for (let index = spanStart; index < npStart; index++) {
		const segment = segments[index];
		if (!segment || segment.kind === "Whitespace") continue;
		if (segment.kind === "Punctuation") {
			const next = stepPrefixPunctuation(segment.text, state, sawWord);
			if (next === undefined) return false;
			state = next;
			continue;
		}
		sawWord = true;
		const kind = kindOf(unitAt(units, index));
		if (kind === "INTJ") {
			state = "afterIntj";
			continue;
		}
		if (
			kind === undefined ||
			!leadingFocus.has(kind) ||
			state === "afterIntj"
		)
			return false;
	}
	return state !== "afterIntj";
}

/**
 * What may follow a standalone noun phrase in its span: nothing, or
 * postnominal modifiers (prepositional phrases, genitive noun phrases)
 * and coordinated nominals, each closed by a nominal head. A bare
 * trailing ADP (postposition «entlang»), trailing ADJ («wert»), trailing
 * ADV («hoch») or request particle («bitte») leaves `needsNominal` set
 * or returns false.
 */
function validSuffixAfterPhrase(
	segments: readonly Segment[],
	units: readonly Unit[],
	npEnd: number,
	spanEnd: number,
): boolean {
	let needsNominal = false;
	for (let index = npEnd + 1; index < spanEnd; index++) {
		const segment = segments[index];
		if (!segment || segment.kind === "Whitespace") continue;
		if (segment.kind === "Punctuation") {
			if (enclosingPunctuation.has(segment.text) || segment.text === ",")
				continue;
			return false;
		}
		const kind = kindOf(unitAt(units, index));
		if (kind === undefined) return false;
		if (trailingNominals.has(kind)) {
			needsNominal = false;
			continue;
		}
		if (kind === "ADP" || kind === "CCONJ" || phraseModifiers.has(kind)) {
			needsNominal = true;
			continue;
		}
		return false;
	}
	return !needsNominal;
}

/**
 * Whether the phrase around [first, last] is a standalone verbless
 * nominal phrase in a fully routed Sentence.
 */
export function isStandaloneNominative(
	segments: readonly Segment[],
	units: readonly Unit[],
	first: number,
	last: number,
	kind: string | undefined,
	enclosing: Unit | undefined,
): boolean {
	if (!fullyRouted(segments, units)) return false;
	const { start: spanStart, end: spanEnd } = sentenceSpan(
		segments,
		first,
		last,
	);
	if (hasClauseVerbBefore(segments, units, spanEnd)) return false;
	const { start: npStart, end: npEnd } = phraseBounds(
		segments,
		units,
		first,
		last,
		kind,
		enclosing,
		spanStart,
		spanEnd,
	);
	return (
		validPrefixBeforePhrase(segments, units, spanStart, npStart) &&
		validSuffixAfterPhrase(segments, units, npEnd, spanEnd)
	);
}

/**
 * Drops non-Nom cells for every (number, gender) pair that also has a
 * Nom cell, preserving oblique cells where Nom is morphologically ruled
 * out («Schönen Abend!», «Keinen Schritt!», «Der Frau!»).
 */
export function preferNominative(
	cells: readonly PhraseCell[],
): readonly PhraseCell[] {
	return cells.filter(
		(cell) =>
			cell.case === "Nom" ||
			!cells.some(
				(other) =>
					other.case === "Nom" &&
					other.number === cell.number &&
					other.gender === cell.gender,
			),
	);
}
