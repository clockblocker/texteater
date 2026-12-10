/**
 * Pure character-offset inline style utilities shared between the Scroll reader
 * (`Cmd+B` / `Cmd+I`) and the Convex translation backend.
 *
 * Styles (`bold`, `italic`) live as two independent normalized channels of
 * disjoint UTF-16 character intervals over `sentence.stitchedText`, snapped to
 * `Intl.Segmenter` grapheme-cluster boundaries (and whole-word boundaries on
 * Arabic so cursive shaping and `لا` ligatures never break).
 */

export type TextStyleKind = "bold" | "italic";

export type SentenceStyleSpan = {
	readonly start: number;
	readonly end: number;
	readonly style: TextStyleKind;
};

export type StyledTextRun = {
	readonly text: string;
	readonly start: number;
	readonly end: number;
	readonly bold: boolean;
	readonly italic: boolean;
};

/** Hard per-sentence cap on stored style spans to keep documents bounded. */
const MAX_STYLE_SPANS_PER_SENTENCE = 120;

const WHITESPACE_CHAR = /\s/u;
const ARABIC_WORD_BREAK = /[\s\p{P}\p{S}]/u;

const segmenterCache = new Map<string, Intl.Segmenter>();

function graphemeSegmenterFor(language?: string): Intl.Segmenter | null {
	if (typeof Intl === "undefined" || typeof Intl.Segmenter !== "function")
		return null;
	const key = language && language !== "other" ? language : "und";
	const cached = segmenterCache.get(key);
	if (cached) return cached;
	try {
		const created = new Intl.Segmenter(key, { granularity: "grapheme" });
		segmenterCache.set(key, created);
		return created;
	} catch {
		const fallback = segmenterCache.get("und");
		if (fallback) return fallback;
		const created = new Intl.Segmenter("und", { granularity: "grapheme" });
		segmenterCache.set("und", created);
		return created;
	}
}

function isArabicLanguage(language?: string): boolean {
	if (!language) return false;
	const normalized = language.toLowerCase();
	return normalized === "ar" || normalized.startsWith("ar-");
}

function clampOffset(offset: number, length: number): number {
	if (!Number.isFinite(offset)) return 0;
	return Math.max(0, Math.min(length, Math.trunc(offset)));
}

function trimWhitespaceBounds(
	text: string,
	rawStart: number,
	rawEnd: number,
): { readonly start: number; readonly end: number } | null {
	let start = clampOffset(rawStart, text.length);
	let end = clampOffset(rawEnd, text.length);
	while (start < end && WHITESPACE_CHAR.test(text[start] ?? "")) start += 1;
	while (end > start && WHITESPACE_CHAR.test(text[end - 1] ?? "")) end -= 1;
	return end > start ? { start, end } : null;
}

/**
 * Clamps and trims `[rawStart, rawEnd)` to non-whitespace prose, snaps both
 * ends outward to `Intl.Segmenter` grapheme-cluster boundaries (preventing
 * split Arabic *harakāt*, Hebrew *niqqud*, Russian combining accents, or
 * surrogate pairs), and on Arabic expands sub-word cuts to whole-word
 * boundaries so cursive shaping is never broken.
 */
export function snapStyleRange(
	text: string,
	rawStart: number,
	rawEnd: number,
	language?: string,
): { readonly start: number; readonly end: number } | null {
	const trimmed = trimWhitespaceBounds(text, rawStart, rawEnd);
	if (!trimmed) return null;

	let { start, end } = trimmed;

	if (isArabicLanguage(language)) {
		while (start > 0 && !ARABIC_WORD_BREAK.test(text[start - 1] ?? ""))
			start -= 1;
		while (end < text.length && !ARABIC_WORD_BREAK.test(text[end] ?? ""))
			end += 1;
	}

	const segmenter = graphemeSegmenterFor(language);
	if (segmenter) {
		let snappedStart = start;
		let snappedEnd = end;
		for (const seg of segmenter.segment(text)) {
			const segStart = seg.index;
			const segEnd = segStart + seg.segment.length;
			if (segStart <= start && start < segEnd) {
				snappedStart = segStart;
			}
			if (segStart < end && end <= segEnd) {
				snappedEnd = segEnd;
				break;
			}
		}
		start = snappedStart;
		end = snappedEnd;
	}

	return trimWhitespaceBounds(text, start, end);
}

function mergeIntervals(
	intervals: readonly { readonly start: number; readonly end: number }[],
	text: string,
): { readonly start: number; readonly end: number }[] {
	if (intervals.length === 0) return [];
	const sorted = [...intervals].sort((a, b) =>
		a.start !== b.start ? a.start - b.start : a.end - b.end,
	);
	const merged: { start: number; end: number }[] = [];
	for (const current of sorted) {
		const previous = merged.at(-1);
		if (!previous) {
			merged.push({ start: current.start, end: current.end });
			continue;
		}
		// Merge overlapping, adjacent, or whitespace-only-separated same-style runs
		// only when directly touching (preserve intentional separate styled words).
		if (current.start <= previous.end) {
			previous.end = Math.max(previous.end, current.end);
		} else {
			merged.push({ start: current.start, end: current.end });
		}
	}
	return merged
		.map((span) => trimWhitespaceBounds(text, span.start, span.end))
		.filter(
			(span): span is { readonly start: number; readonly end: number } =>
				span !== null,
		);
}

/**
 * Normalizes a Sentence's style spans: clamps/snaps to grapheme boundaries,
 * merges overlapping or touching spans within each channel (`bold`, `italic`),
 * sorts canonically, and enforces `MAX_STYLE_SPANS_PER_SENTENCE`.
 */
export function normalizeStyleSpans(
	spans: readonly SentenceStyleSpan[],
	text: string,
	language?: string,
): readonly SentenceStyleSpan[] {
	if (spans.length === 0 || text.length === 0) return [];
	const boldIntervals: { readonly start: number; readonly end: number }[] =
		[];
	const italicIntervals: { readonly start: number; readonly end: number }[] =
		[];
	for (const span of spans) {
		if (span.style !== "bold" && span.style !== "italic") continue;
		const snapped = snapStyleRange(text, span.start, span.end, language);
		if (!snapped) continue;
		if (span.style === "bold") boldIntervals.push(snapped);
		else italicIntervals.push(snapped);
	}
	const combined: SentenceStyleSpan[] = [
		...mergeIntervals(boldIntervals, text).map((interval) => ({
			...interval,
			style: "bold" as const,
		})),
		...mergeIntervals(italicIntervals, text).map((interval) => ({
			...interval,
			style: "italic" as const,
		})),
	];
	combined.sort((a, b) =>
		a.start !== b.start
			? a.start - b.start
			: a.end !== b.end
				? a.end - b.end
				: a.style.localeCompare(b.style),
	);
	return combined.slice(0, MAX_STYLE_SPANS_PER_SENTENCE);
}

function isOffsetCovered(
	intervals: readonly SentenceStyleSpan[],
	offset: number,
): boolean {
	for (const span of intervals) {
		if (span.start <= offset && offset < span.end) return true;
		if (span.start > offset) return false;
	}
	return false;
}

/**
 * Whether every non-whitespace character inside `[rangeStart, rangeEnd)` already
 * carries `style`. Drives both toggle direction (`Cmd+B`/`Cmd+I`) and active
 * state (`aria-pressed`) on the floating pill's B/I buttons.
 */
export function isStyleActiveInRange(
	spans: readonly SentenceStyleSpan[],
	rangeStart: number,
	rangeEnd: number,
	style: TextStyleKind,
	text: string,
	language?: string,
): boolean {
	const snapped = snapStyleRange(text, rangeStart, rangeEnd, language);
	if (!snapped) return false;
	const channel = spans
		.filter((span) => span.style === style)
		.sort((a, b) => a.start - b.start);
	if (channel.length === 0) return false;
	let sawProse = false;
	for (let index = snapped.start; index < snapped.end; index += 1) {
		if (WHITESPACE_CHAR.test(text[index] ?? "")) continue;
		sawProse = true;
		if (!isOffsetCovered(channel, index)) return false;
	}
	return sawProse;
}

/**
 * Adds (`active: true`) or removes (`active: false`) `style` across
 * `[rangeStart, rangeEnd)` and returns the normalized spans for the Sentence.
 */
export function applyStyleToRange(
	spans: readonly SentenceStyleSpan[],
	rangeStart: number,
	rangeEnd: number,
	style: TextStyleKind,
	active: boolean,
	text: string,
	language?: string,
): readonly SentenceStyleSpan[] {
	const snapped = snapStyleRange(text, rangeStart, rangeEnd, language);
	if (!snapped) return normalizeStyleSpans(spans, text, language);

	const otherChannel = spans.filter((span) => span.style !== style);
	const targetChannel = spans.filter((span) => span.style === style);

	if (active) {
		return normalizeStyleSpans(
			[
				...otherChannel,
				...targetChannel,
				{ start: snapped.start, end: snapped.end, style },
			],
			text,
			language,
		);
	}

	const subtracted: SentenceStyleSpan[] = [];
	for (const span of targetChannel) {
		if (span.end <= snapped.start || span.start >= snapped.end) {
			subtracted.push(span);
			continue;
		}
		if (span.start < snapped.start) {
			subtracted.push({ start: span.start, end: snapped.start, style });
		}
		if (span.end > snapped.end) {
			subtracted.push({ start: snapped.end, end: span.end, style });
		}
	}
	return normalizeStyleSpans(
		[...otherChannel, ...subtracted],
		text,
		language,
	);
}

/**
 * Toggles `style` over `[rangeStart, rangeEnd)` on one Sentence: turns it off
 * if every non-whitespace character in the range already has it, else on.
 */
export function toggleStyleRange(
	spans: readonly SentenceStyleSpan[],
	rangeStart: number,
	rangeEnd: number,
	style: TextStyleKind,
	text: string,
	language?: string,
): { readonly spans: readonly SentenceStyleSpan[]; readonly active: boolean } {
	const currentlyActive = isStyleActiveInRange(
		spans,
		rangeStart,
		rangeEnd,
		style,
		text,
		language,
	);
	const nextActive = !currentlyActive;
	return {
		spans: applyStyleToRange(
			spans,
			rangeStart,
			rangeEnd,
			style,
			nextActive,
			text,
			language,
		),
		active: nextActive,
	};
}

/**
 * Partitions one segment's text `[segmentStartOffset, segmentStartOffset + segmentText.length)`
 * into minimal runs carrying `{ bold, italic }`. Fast-paths to a single run when
 * no style span intersects this segment.
 */
export function sliceStyledRuns(
	segmentText: string,
	segmentStartOffset: number,
	spans: readonly SentenceStyleSpan[],
): readonly StyledTextRun[] {
	const segmentEndOffset = segmentStartOffset + segmentText.length;
	if (segmentText.length === 0) return [];
	if (spans.length === 0) {
		return [
			{
				text: segmentText,
				start: segmentStartOffset,
				end: segmentEndOffset,
				bold: false,
				italic: false,
			},
		];
	}

	const overlapping = spans.filter(
		(span) =>
			span.end > segmentStartOffset && span.start < segmentEndOffset,
	);
	if (overlapping.length === 0) {
		return [
			{
				text: segmentText,
				start: segmentStartOffset,
				end: segmentEndOffset,
				bold: false,
				italic: false,
			},
		];
	}

	const cuts = new Set<number>([segmentStartOffset, segmentEndOffset]);
	for (const span of overlapping) {
		cuts.add(Math.max(segmentStartOffset, span.start));
		cuts.add(Math.min(segmentEndOffset, span.end));
	}
	const orderedCuts = [...cuts].sort((a, b) => a - b);
	const runs: StyledTextRun[] = [];
	for (let index = 0; index < orderedCuts.length - 1; index += 1) {
		const start = orderedCuts[index];
		const end = orderedCuts[index + 1];
		if (start === undefined || end === undefined || end <= start) continue;
		let bold = false;
		let italic = false;
		for (const span of overlapping) {
			if (span.start <= start && end <= span.end) {
				if (span.style === "bold") bold = true;
				else italic = true;
			}
		}
		const text = segmentText.slice(
			start - segmentStartOffset,
			end - segmentStartOffset,
		);
		const previous = runs.at(-1);
		if (previous && previous.bold === bold && previous.italic === italic) {
			runs[runs.length - 1] = {
				...previous,
				end,
				text: previous.text + text,
			};
		} else {
			runs.push({ text, start, end, bold, italic });
		}
	}
	return runs;
}

/** Deterministic digest of active Sentence style spans for translation cache keys. */
export function styleSpansDigest(
	entries: readonly {
		readonly sentenceId: string;
		readonly spans: readonly SentenceStyleSpan[];
	}[],
): string {
	return entries
		.map(({ sentenceId, spans }) => {
			if (spans.length === 0) return "";
			const encoded = spans
				.map(
					(span) =>
						`${span.style === "bold" ? "b" : "i"}${span.start}-${span.end}`,
				)
				.join(",");
			return `${sentenceId}:${encoded}`;
		})
		.filter((part) => part.length > 0)
		.join(";");
}
