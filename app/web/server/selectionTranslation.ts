import type { TranslateSelectionInput } from "dumgen";
import { translationLanguageValues } from "dumrel";
import type * as Dumrel from "dumrel/types";
import type { KnowledgePreferences } from "../shared/knowledge-preferences";
import type { SentenceStyleSpan } from "../shared/sentence-decorations";
import { escapeXmlText } from "../shared/translation-markup";

/** Maximum selected text length accepted for contextual selection translation. */
export const MAX_SELECTION_CHARS = 1_500;
/** How many preceding Sentences are read as surrounding context. */
export const CONTEXT_BEFORE_SENTENCES = 2;
/** How many following Sentences are read as surrounding context. */
export const CONTEXT_AFTER_SENTENCES = 1;
/** Maximum number of containing Sentences in one selection span. */
export const MAX_CONTAINING_SENTENCES = 12;
/** Soft character budget for preceding/following context neighbours. */
const MAX_BEFORE_CHARS = 800;
const MAX_AFTER_CHARS = 600;
/** Maximum visual `<r id="N">` anchors emitted inside `<target>` (6-language council cap). */
export const MAX_VISUAL_RESOLVED_ANCHORS = 6;
/** Maximum silent `senseHints` passed alongside `<target>` for disambiguation. */
export const MAX_SENSE_HINTS = 8;

export type PassageResolvedSpan = {
	readonly id: string;
	readonly start: number;
	readonly end: number;
};

export type PassageSentenceText = {
	readonly stitchedText: string;
	readonly paragraph?: number;
	/** Optional learner inline styles (`bold` / `italic`) within this Sentence. */
	readonly styles?: readonly SentenceStyleSpan[];
	/** Optional resolved-word `<r id="…">` character spans within this Sentence. */
	readonly resolvedSpans?: readonly PassageResolvedSpan[];
};

export type LocatedSelectionSpan = {
	readonly joined: string;
	readonly sentenceStarts: readonly number[];
	readonly rawStart: number;
	readonly rawEnd: number;
};

/**
 * The Dumrel translation languages enabled in a Visitor's Knowledge settings,
 * falling back to English if every translation language was unchecked.
 */
export function enabledTranslationLanguages(
	translations: KnowledgePreferences["translations"],
): readonly [Dumrel.TranslationLanguage, ...Dumrel.TranslationLanguage[]] {
	const enabled = translationLanguageValues.filter(
		(language) => translations[language],
	);
	const [first, ...rest] = enabled;
	return first !== undefined ? [first, ...rest] : ["en"];
}

function clampOffset(offset: number, length: number): number {
	if (!Number.isFinite(offset)) return 0;
	return Math.max(0, Math.min(length, Math.trunc(offset)));
}

/**
 * Locates the exact raw UTF-16 `[rawStart, rawEnd)` selection span inside the
 * joined containing Sentences (before any XML escaping or tag injection).
 */
export function locateSelectionSpan({
	sentences,
	startOffset,
	endOffset,
	selectedText,
}: {
	readonly sentences: readonly PassageSentenceText[];
	readonly startOffset: number;
	readonly endOffset: number;
	readonly selectedText: string;
}): LocatedSelectionSpan | null {
	const trimmedSelection = selectedText.trim();
	if (sentences.length === 0 || trimmedSelection.length === 0) return null;

	let joined = "";
	const sentenceStarts: number[] = [];
	for (let index = 0; index < sentences.length; index += 1) {
		const current = sentences[index];
		if (!current) continue;
		if (index > 0) {
			const previous = sentences[index - 1];
			joined +=
				previous?.paragraph !== undefined &&
				current.paragraph !== undefined &&
				previous.paragraph !== current.paragraph
					? "\n\n"
					: " ";
		}
		sentenceStarts.push(joined.length);
		joined += current.stitchedText;
	}

	const first = sentences[0];
	const last = sentences[sentences.length - 1];
	const lastStart = sentenceStarts[sentenceStarts.length - 1] ?? 0;
	if (!first || !last) return null;

	let rawStart = clampOffset(startOffset, first.stitchedText.length);
	let rawEnd = lastStart + clampOffset(endOffset, last.stitchedText.length);

	// Shrink around leading/trailing whitespace so `<target>` wraps only prose.
	while (rawStart < rawEnd && /\s/.test(joined[rawStart] ?? ""))
		rawStart += 1;
	while (rawEnd > rawStart && /\s/.test(joined[rawEnd - 1] ?? ""))
		rawEnd -= 1;

	const sliced = joined.slice(rawStart, rawEnd);
	const normalize = (value: string) => value.replace(/\s+/g, " ").trim();

	if (
		sliced.length === 0 ||
		normalize(sliced) !== normalize(trimmedSelection)
	) {
		const fallbackIndex = joined.indexOf(trimmedSelection);
		if (fallbackIndex === -1) return null;
		rawStart = fallbackIndex;
		rawEnd = fallbackIndex + trimmedSelection.length;
	}

	if (rawEnd <= rawStart) return null;
	return { joined, sentenceStarts, rawStart, rawEnd };
}

type RelativeRange = { readonly start: number; readonly end: number };
type RelativeResolvedRange = RelativeRange & { readonly id: string };
type XmlTagState = { r: string | null; b: boolean; i: boolean };

function clipSpanToTarget(
	start: number,
	end: number,
	maxLen: number,
	base: number,
	rawStart: number,
	targetLen: number,
): RelativeRange | null {
	const absStart = base + clampOffset(start, maxLen);
	const absEnd = base + clampOffset(end, maxLen);
	const relStart = Math.max(0, absStart - rawStart);
	const relEnd = Math.min(targetLen, absEnd - rawStart);
	return relEnd > relStart ? { start: relStart, end: relEnd } : null;
}

function collectTargetRanges(
	located: LocatedSelectionSpan,
	sentences: readonly PassageSentenceText[],
): {
	readonly boldSpans: RelativeRange[];
	readonly italicSpans: RelativeRange[];
	readonly resolvedSpans: RelativeResolvedRange[];
} {
	const { sentenceStarts, rawStart, rawEnd } = located;
	const targetLen = rawEnd - rawStart;
	const boldSpans: RelativeRange[] = [];
	const italicSpans: RelativeRange[] = [];
	const resolvedSpans: RelativeResolvedRange[] = [];

	for (let index = 0; index < sentences.length; index += 1) {
		const sentence = sentences[index];
		const base = sentenceStarts[index];
		if (!sentence || base === undefined) continue;
		const maxLen = sentence.stitchedText.length;

		for (const span of sentence.styles ?? []) {
			const clipped = clipSpanToTarget(
				span.start,
				span.end,
				maxLen,
				base,
				rawStart,
				targetLen,
			);
			if (!clipped) continue;
			(span.style === "bold" ? boldSpans : italicSpans).push(clipped);
		}
		for (const span of sentence.resolvedSpans ?? []) {
			const clipped = clipSpanToTarget(
				span.start,
				span.end,
				maxLen,
				base,
				rawStart,
				targetLen,
			);
			if (clipped) resolvedSpans.push({ id: span.id, ...clipped });
		}
	}

	return { boldSpans, italicSpans, resolvedSpans };
}

function orderedCutPoints(
	targetLen: number,
	...spanLists: readonly (readonly RelativeRange[])[]
): number[] {
	const cuts = new Set<number>([0, targetLen]);
	for (const list of spanLists) {
		for (const span of list) {
			cuts.add(span.start);
			cuts.add(span.end);
		}
	}
	return [...cuts].sort((a, b) => a - b);
}

function transitionXmlTags(state: XmlTagState, next: XmlTagState): string {
	let html = "";
	const closeAll = state.r !== next.r;
	const closeBold = closeAll || state.b !== next.b;
	const closeItalic = closeBold || (state.i && !next.i);

	if (closeItalic && state.i) {
		html += "</i>";
		state.i = false;
	}
	if (closeBold && state.b) {
		html += "</b>";
		state.b = false;
	}
	if (closeAll && state.r !== null) {
		html += "</r>";
		state.r = null;
	}

	if (next.r !== null && state.r === null) {
		html += `<r id="${next.r}">`;
		state.r = next.r;
	}
	if (next.b && !state.b) {
		html += "<b>";
		state.b = true;
	}
	if (next.i && !state.i) {
		html += "<i>";
		state.i = true;
	}
	return html;
}

/**
 * Serializes `[rawStart, rawEnd)` into strictly canonical, properly nested XML
 * (`<r id="…">` outermost → `<b>` middle → `<i>` innermost), escaping raw XML
 * syntax characters in prose so zero crossing tags or unescaped `<`/`&` can
 * ever reach Luna.
 */
function serializeTargetInnerXml(
	located: LocatedSelectionSpan,
	sentences: readonly PassageSentenceText[],
): string {
	const targetText = located.joined.slice(located.rawStart, located.rawEnd);
	const { boldSpans, italicSpans, resolvedSpans } = collectTargetRanges(
		located,
		sentences,
	);
	if (
		boldSpans.length === 0 &&
		italicSpans.length === 0 &&
		resolvedSpans.length === 0
	) {
		return escapeXmlText(targetText);
	}

	const cuts = orderedCutPoints(
		targetText.length,
		boldSpans,
		italicSpans,
		resolvedSpans,
	);
	const state: XmlTagState = { r: null, b: false, i: false };
	let out = "";

	for (let index = 0; index < cuts.length - 1; index += 1) {
		const start = cuts[index];
		const end = cuts[index + 1];
		if (start === undefined || end === undefined || end <= start) continue;
		const covers = (span: RelativeRange) =>
			span.start <= start && end <= span.end;
		const next: XmlTagState = {
			r: resolvedSpans.find(covers)?.id ?? null,
			b: boldSpans.some(covers),
			i: italicSpans.some(covers),
		};
		out += transitionXmlTags(state, next);
		out += escapeXmlText(targetText.slice(start, end));
	}

	out += transitionXmlTags(state, { r: null, b: false, i: false });
	return out;
}

/**
 * Wraps the Learner's selected span in `<target>…</target>` inside the joined
 * text of its containing Sentence(s). Escapes raw `&`, `<`, `>` everywhere and
 * serializes any per-Sentence learner styles (`<b>`/`<i>`) and resolved-word
 * anchors (`<r id="…">`) inside `<target>` in strictly nested canonical order.
 */
export function markSelectionInPassage({
	sentences,
	startOffset,
	endOffset,
	selectedText,
}: {
	readonly sentences: readonly PassageSentenceText[];
	readonly startOffset: number;
	readonly endOffset: number;
	readonly selectedText: string;
}): string | null {
	const located = locateSelectionSpan({
		sentences,
		startOffset,
		endOffset,
		selectedText,
	});
	if (!located) return null;
	const prefix = escapeXmlText(located.joined.slice(0, located.rawStart));
	const inner = serializeTargetInnerXml(located, sentences);
	const suffix = escapeXmlText(located.joined.slice(located.rawEnd));
	return `${prefix}<target>${inner}</target>${suffix}`;
}

function joinContext(
	sentences: readonly string[],
	maxChars: number,
	keepFromEnd: boolean,
): string | undefined {
	const cleaned = sentences
		.map((sentence) => sentence.trim())
		.filter((sentence) => sentence.length > 0);
	if (cleaned.length === 0) return undefined;

	const chosen: string[] = [];
	let total = 0;
	const ordered = keepFromEnd ? [...cleaned].reverse() : cleaned;
	for (const sentence of ordered) {
		const nextTotal = total + (chosen.length > 0 ? 1 : 0) + sentence.length;
		if (chosen.length > 0 && nextTotal > maxChars) break;
		chosen.push(sentence);
		total = nextTotal;
	}
	if (keepFromEnd) chosen.reverse();
	const combined = chosen.join(" ");
	if (combined.length <= maxChars) return combined;
	return keepFromEnd
		? combined.slice(combined.length - maxChars).trimStart()
		: combined.slice(0, maxChars).trimEnd();
}

/**
 * Formats preceding and following Sentences as tight plain-text context
 * neighbours for `translate.selection`. Preceding Sentences must be passed in
 * reading order.
 */
export function assembleSelectionNeighbours({
	before,
	after,
}: {
	readonly before: readonly string[];
	readonly after: readonly string[];
}): TranslateSelectionInput["neighbours"] {
	const beforeText = joinContext(before, MAX_BEFORE_CHARS, true);
	const afterText = joinContext(after, MAX_AFTER_CHARS, false);
	if (beforeText === undefined && afterText === undefined) return undefined;
	return {
		...(beforeText === undefined ? {} : { before: beforeText }),
		...(afterText === undefined ? {} : { after: afterText }),
	};
}
