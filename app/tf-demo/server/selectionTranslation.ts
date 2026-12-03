import type { TranslateSelectionInput } from "dumgen";
import { translationLanguageValues } from "dumrel";
import type * as Dumrel from "dumrel/types";
import type { KnowledgePreferences } from "../shared/knowledge-preferences";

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

export type PassageSentenceText = {
	readonly stitchedText: string;
	readonly paragraph?: number;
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

function escapeTargetTags(text: string): string {
	return text
		.replaceAll("<target>", "‹target›")
		.replaceAll("</target>", "‹/target›");
}

function clampOffset(offset: number, length: number): number {
	if (!Number.isFinite(offset)) return 0;
	return Math.max(0, Math.min(length, Math.trunc(offset)));
}

/**
 * Wraps the Learner's selected span in `<target>…</target>` inside the joined
 * text of its containing Sentence(s). Uses exact character offsets within the
 * first and last Sentences so repeated words or phrases mark the exact
 * occurrence selected; falls back to substring matching when offsets miss.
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
	const trimmedSelection = selectedText.trim();
	if (sentences.length === 0 || trimmedSelection.length === 0) return null;

	const safeSentences = sentences.map((sentence) => ({
		text: escapeTargetTags(sentence.stitchedText),
		paragraph: sentence.paragraph,
	}));

	let joined = "";
	const starts: number[] = [];
	for (let index = 0; index < safeSentences.length; index += 1) {
		const current = safeSentences[index];
		if (!current) continue;
		if (index > 0) {
			const previous = safeSentences[index - 1];
			joined +=
				previous?.paragraph !== undefined &&
				current.paragraph !== undefined &&
				previous.paragraph !== current.paragraph
					? "\n\n"
					: " ";
		}
		starts.push(joined.length);
		joined += current.text;
	}

	const first = safeSentences[0];
	const last = safeSentences[safeSentences.length - 1];
	const lastStart = starts[starts.length - 1] ?? 0;
	if (!first || !last) return null;

	let rawStart = clampOffset(startOffset, first.text.length);
	let rawEnd = lastStart + clampOffset(endOffset, last.text.length);

	// Shrink around leading/trailing whitespace so `<target>` wraps only prose.
	while (rawStart < rawEnd && /\s/.test(joined[rawStart] ?? ""))
		rawStart += 1;
	while (rawEnd > rawStart && /\s/.test(joined[rawEnd - 1] ?? ""))
		rawEnd -= 1;

	const sliced = joined.slice(rawStart, rawEnd);
	const normalize = (value: string) => value.replace(/\s+/g, " ").trim();
	const safeSelected = escapeTargetTags(trimmedSelection);

	if (sliced.length === 0 || normalize(sliced) !== normalize(safeSelected)) {
		const fallbackIndex = joined.indexOf(safeSelected);
		if (fallbackIndex === -1) return null;
		rawStart = fallbackIndex;
		rawEnd = fallbackIndex + safeSelected.length;
	}

	if (rawEnd <= rawStart) return null;
	return `${joined.slice(0, rawStart)}<target>${joined.slice(rawStart, rawEnd)}</target>${joined.slice(rawEnd)}`;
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
 * Formats preceding and following Sentences as tight context neighbours for
 * `translate.selection`. Preceding Sentences must be passed in reading order.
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
