import type { SentenceTimeSpan } from "../shared/youtube";
import {
	MAX_SCROLL_TEXT_BYTES,
	MAX_SENTENCES_PER_SCROLL,
} from "./textSubmissionLimits";

/**
 * Zero-dependency YouTube caption cue -> timed Sentence + ExtractedText builder.
 *
 * Kept dependency-free so the V8 isolate mutation `convex/youtubeIntake.ts`
 * can import it without bloating the Convex bundle (`convex-module-weight.test.ts`).
 */

export const MAX_YOUTUBE_RAW_CUES = 15_000;
const MIN_TRANSCRIPT_WORDS = 5;
const FALLBACK_CUE_DURATION_MS = 2_500;
const PUNCTUATED_PAUSE_SPLIT_MS = 1_500;
const UNPUNCTUATED_PAUSE_SPLIT_MS = 950;
const PARAGRAPH_PAUSE_MS = 2_400;
const SENTENCES_PER_PARAGRAPH = 4;
const MAX_PUNCTUATED_SENTENCE_CHARS = 240;
const MAX_UNPUNCTUATED_SENTENCE_WORDS = 18;
const MAX_UNPUNCTUATED_SENTENCE_CHARS = 140;
const MIN_WORDS_FOR_PAUSE_SPLIT = 4;

export type RawYoutubeCue = {
	readonly startMs: number;
	readonly endMs: number;
	readonly text: string;
};

type TimedTranscriptSentence = {
	readonly position: number;
	readonly paragraph: number;
	readonly stitchedText: string;
	readonly timeSpan: SentenceTimeSpan;
};

type ExtractedTimeSpanLocation = {
	readonly kind: "TimeSpan";
	readonly startMs: number;
	readonly endMs: number;
};

type ExtractedYoutubeRun = {
	readonly kind: "Run";
	readonly text: string;
	readonly locations: readonly [ExtractedTimeSpanLocation];
};

type ExtractedYoutubeParagraph = {
	readonly kind: "Paragraph";
	readonly inlines: readonly ExtractedYoutubeRun[];
};

type ExtractedYoutubeScroll = {
	readonly kind: "Scroll";
	readonly heading?: {
		readonly runs: readonly [
			{ readonly kind: "Run"; readonly text: string },
		];
	};
	readonly blocks: readonly ExtractedYoutubeParagraph[];
};

export type BuiltYoutubeTranscript =
	| {
			readonly ok: true;
			readonly title: string;
			readonly extractedText: ExtractedYoutubeScroll;
			readonly sentences: readonly TimedTranscriptSentence[];
	  }
	| { readonly ok: false; readonly message: string };

const COMMON_ABBREVIATIONS = new Set([
	"bzw",
	"ca",
	"d",
	"dr",
	"etc",
	"evtl",
	"ggf",
	"h",
	"hr",
	"inc",
	"jr",
	"mevr",
	"min",
	"mio",
	"mr",
	"mrd",
	"mrs",
	"ms",
	"nr",
	"prof",
	"s",
	"sek",
	"st",
	"str",
	"tel",
	"u",
	"usw",
	"v",
	"vgl",
	"z",
]);

const NAMED_ENTITIES: Readonly<Record<string, string>> = {
	amp: "&",
	lt: "<",
	gt: ">",
	quot: '"',
	apos: "'",
	nbsp: " ",
	ndash: "–",
	mdash: "—",
	hellip: "…",
};

const STAGE_DIRECTION_MARKER =
	/(?:^|\s)(?:\[[^\]\n]{1,40}\]|\((?:musik|music|applaus|applause|lachen|laughter|gelächter|muziek|gelach)\)|♪+)(?=\s|$)/giu;

const utf8Encoder = new TextEncoder();

function decodeCaptionEntities(text: string): string {
	return text.replace(
		/&(?:#x([0-9a-f]+)|#([0-9]+)|([a-z]+));/giu,
		(
			match,
			hex: string | undefined,
			dec: string | undefined,
			name: string | undefined,
		) => {
			if (hex) {
				const code = Number.parseInt(hex, 16);
				return code > 0 && code <= 0x10ffff
					? String.fromCodePoint(code)
					: match;
			}
			if (dec) {
				const code = Number.parseInt(dec, 10);
				return code > 0 && code <= 0x10ffff
					? String.fromCodePoint(code)
					: match;
			}
			if (name) {
				return NAMED_ENTITIES[name.toLowerCase()] ?? match;
			}
			return match;
		},
	);
}

/** Cleans raw caption cue text: decodes entities, drops stage noise, collapses whitespace. */
export function cleanCaptionCueText(raw: string): string {
	return decodeCaptionEntities(raw)
		.replace(/\r?\n+/gu, " ")
		.replace(/♪/gu, " ")
		.replace(STAGE_DIRECTION_MARKER, " ")
		.replace(/\s+/gu, " ")
		.trim();
}

type NormalizedCue = {
	readonly startMs: number;
	readonly endMs: number;
	readonly text: string;
};

function normalizeCues(rawCues: readonly RawYoutubeCue[]): NormalizedCue[] {
	const cleaned: Array<{
		startMs: number;
		endMs: number;
		text: string;
	}> = [];
	for (const cue of rawCues) {
		if (!Number.isFinite(cue.startMs)) continue;
		const text = cleanCaptionCueText(cue.text);
		if (text.length === 0) continue;
		const startMs = Math.max(0, Math.round(cue.startMs));
		const rawEnd = Number.isFinite(cue.endMs)
			? Math.round(cue.endMs)
			: startMs;
		cleaned.push({ startMs, endMs: rawEnd, text });
	}
	cleaned.sort((a, b) => a.startMs - b.startMs);

	const normalized: NormalizedCue[] = [];
	for (let i = 0; i < cleaned.length; i += 1) {
		const current = cleaned[i];
		if (!current) continue;
		const next = cleaned[i + 1];
		// Skip exact duplicate rolling cues emitted by some ASR streams.
		const previous = normalized.at(-1);
		if (
			previous &&
			previous.text === current.text &&
			Math.abs(current.startMs - previous.startMs) < 150
		) {
			continue;
		}
		let endMs = current.endMs;
		if (endMs <= current.startMs) {
			endMs =
				next && next.startMs > current.startMs
					? Math.min(next.startMs, current.startMs + 8_000)
					: current.startMs + FALLBACK_CUE_DURATION_MS;
		}
		normalized.push({
			startMs: current.startMs,
			endMs,
			text: current.text,
		});
	}
	return normalized;
}

function countWords(text: string): number {
	return text.split(/\s+/u).filter(Boolean).length;
}

function isAbbreviationOrOrdinalEnd(textUpToDot: string): boolean {
	const trimmed = textUpToDot.trimEnd();
	if (!trimmed.endsWith(".")) return false;
	const beforeDot = trimmed.slice(0, -1);
	// Ordinal numbers like "am 12." or "3."
	if (/\d$/u.test(beforeDot)) return true;
	const lastWord = /[\p{L}]+$/u.exec(beforeDot)?.[0]?.toLowerCase();
	if (!lastWord) return false;
	if (lastWord.length === 1 && /\b[\p{L}]\.$/u.test(trimmed)) return true;
	return COMMON_ABBREVIATIONS.has(lastWord);
}

/**
 * Splits a single cue that contains multiple punctuated sentences,
 * interpolating each sub-sentence's `[startMs, endMs]` proportionally by length.
 */
function splitIntraCueSentences(cue: NormalizedCue): NormalizedCue[] {
	const boundary = /([.!?…]["”»')\]]*)(?:\s+)(?=[\p{Lu}\p{Lt}"„«'([0-9])/gu;
	const parts: string[] = [];
	let lastIndex = 0;
	for (const match of cue.text.matchAll(boundary)) {
		const end = (match.index ?? 0) + (match[1]?.length ?? 0);
		const candidate = cue.text.slice(lastIndex, end).trim();
		if (candidate.endsWith(".") && isAbbreviationOrOrdinalEnd(candidate)) {
			continue;
		}
		if (candidate.length > 0) {
			parts.push(candidate);
			lastIndex = (match.index ?? 0) + match[0].length;
		}
	}
	const tail = cue.text.slice(lastIndex).trim();
	if (tail.length > 0) parts.push(tail);
	if (parts.length <= 1) return [cue];

	const totalChars = parts.reduce((sum, part) => sum + part.length, 0);
	const totalDuration = Math.max(1, cue.endMs - cue.startMs);
	const result: NormalizedCue[] = [];
	let offsetChars = 0;
	for (let i = 0; i < parts.length; i += 1) {
		const part = parts[i];
		if (!part) continue;
		const startMs =
			i === 0
				? cue.startMs
				: cue.startMs +
					Math.round((offsetChars / totalChars) * totalDuration);
		offsetChars += part.length;
		const endMs =
			i === parts.length - 1
				? cue.endMs
				: Math.max(
						startMs + 1,
						cue.startMs +
							Math.round(
								(offsetChars / totalChars) * totalDuration,
							),
					);
		result.push({ startMs, endMs, text: part });
	}
	return result;
}

function endsWithSentencePunctuation(text: string): boolean {
	const trimmed = text.trimEnd();
	if (!/[.!?…]["”»')\]]*$/u.test(trimmed)) return false;
	const withoutQuotes = trimmed.replace(/["”»')\]]+$/u, "");
	if (
		withoutQuotes.endsWith(".") &&
		isAbbreviationOrOrdinalEnd(withoutQuotes)
	) {
		return false;
	}
	return true;
}

function transcriptHasPunctuation(cues: readonly NormalizedCue[]): boolean {
	let punctuated = 0;
	for (const cue of cues) {
		if (/[.!?]/u.test(cue.text)) punctuated += 1;
	}
	return punctuated >= Math.max(2, Math.floor(cues.length * 0.08));
}

type StitchedPiece = {
	readonly text: string;
	readonly startMs: number;
	readonly endMs: number;
	readonly paragraphBreakAfter: boolean;
};

function stitchCuesToSentences(
	cues: readonly NormalizedCue[],
): StitchedPiece[] {
	const punctuated = transcriptHasPunctuation(cues);
	const pieces: NormalizedCue[] = punctuated
		? cues.flatMap(splitIntraCueSentences)
		: [...cues];

	const result: StitchedPiece[] = [];
	let bufferText = "";
	let bufferStartMs = 0;
	let bufferEndMs = 0;

	const flush = (paragraphBreakAfter: boolean) => {
		const text = bufferText.trim();
		if (text.length === 0) return;
		result.push({
			text,
			startMs: bufferStartMs,
			endMs: Math.max(bufferStartMs, bufferEndMs),
			paragraphBreakAfter,
		});
		bufferText = "";
	};

	for (let i = 0; i < pieces.length; i += 1) {
		const piece = pieces[i];
		if (!piece) continue;
		const next = pieces[i + 1];

		if (bufferText.length === 0) {
			bufferText = piece.text;
			bufferStartMs = piece.startMs;
			bufferEndMs = piece.endMs;
		} else {
			bufferText = `${bufferText} ${piece.text}`;
			bufferEndMs = Math.max(bufferEndMs, piece.endMs);
		}

		const gapToNext = next ? next.startMs - bufferEndMs : 0;
		const words = countWords(bufferText);
		const longPause = gapToNext >= PARAGRAPH_PAUSE_MS;

		if (punctuated) {
			const hitPunctuation = endsWithSentencePunctuation(bufferText);
			const hitPause =
				gapToNext >= PUNCTUATED_PAUSE_SPLIT_MS &&
				words >= MIN_WORDS_FOR_PAUSE_SPLIT;
			const hitCharCap =
				bufferText.length >= MAX_PUNCTUATED_SENTENCE_CHARS;
			if (hitPunctuation || hitPause || hitCharCap) {
				flush(longPause);
			}
		} else {
			const hitPause =
				gapToNext >= UNPUNCTUATED_PAUSE_SPLIT_MS &&
				words >= MIN_WORDS_FOR_PAUSE_SPLIT;
			const hitLength =
				words >= MAX_UNPUNCTUATED_SENTENCE_WORDS ||
				bufferText.length >= MAX_UNPUNCTUATED_SENTENCE_CHARS;
			if (hitPause || hitLength) {
				flush(longPause);
			}
		}
	}
	flush(false);
	return result;
}

/**
 * Turns raw YouTube caption cues into timed Sentences and a `dumtext`-shaped
 * `Scroll` carrying `OriginalLocation` `{ kind: "TimeSpan", startMs, endMs }`.
 */
export function buildYoutubeTranscriptScroll(input: {
	readonly title?: string;
	readonly videoId: string;
	readonly cues: readonly RawYoutubeCue[];
}): BuiltYoutubeTranscript {
	if (input.cues.length > MAX_YOUTUBE_RAW_CUES) {
		return {
			ok: false,
			message:
				"This video transcript is too long to import into one text.",
		};
	}
	const normalized = normalizeCues(input.cues);
	const totalWords = normalized.reduce(
		(sum, cue) => sum + countWords(cue.text),
		0,
	);
	if (normalized.length === 0 || totalWords < MIN_TRANSCRIPT_WORDS) {
		return {
			ok: false,
			message:
				"No readable caption text was found for this YouTube video.",
		};
	}

	const stitched = stitchCuesToSentences(normalized);
	if (stitched.length === 0) {
		return {
			ok: false,
			message:
				"No readable caption text was found for this YouTube video.",
		};
	}
	if (stitched.length > MAX_SENTENCES_PER_SCROLL) {
		return {
			ok: false,
			message: `This video transcript has ${stitched.length} sentences (maximum ${MAX_SENTENCES_PER_SCROLL}).`,
		};
	}

	const sentences: TimedTranscriptSentence[] = [];
	const paragraphGroups: Array<TimedTranscriptSentence[]> = [];
	let paragraphIndex = 0;
	let currentGroup: TimedTranscriptSentence[] = [];

	for (let position = 0; position < stitched.length; position += 1) {
		const piece = stitched[position];
		if (!piece) continue;
		const sentence: TimedTranscriptSentence = {
			position,
			paragraph: paragraphIndex,
			stitchedText: piece.text,
			timeSpan: { startMs: piece.startMs, endMs: piece.endMs },
		};
		sentences.push(sentence);
		currentGroup.push(sentence);
		if (
			piece.paragraphBreakAfter ||
			currentGroup.length >= SENTENCES_PER_PARAGRAPH
		) {
			paragraphGroups.push(currentGroup);
			currentGroup = [];
			paragraphIndex += 1;
		}
	}
	if (currentGroup.length > 0) {
		paragraphGroups.push(currentGroup);
	}

	const cleanedTitle = input.title?.trim() || `YouTube (${input.videoId})`;
	const blocks: ExtractedYoutubeParagraph[] = paragraphGroups.map(
		(group) => ({
			kind: "Paragraph",
			inlines: group.map((sentence, idx) => ({
				kind: "Run",
				text:
					idx === 0
						? sentence.stitchedText
						: ` ${sentence.stitchedText}`,
				locations: [
					{
						kind: "TimeSpan",
						startMs: sentence.timeSpan.startMs,
						endMs: sentence.timeSpan.endMs,
					},
				],
			})),
		}),
	);

	const extractedText: ExtractedYoutubeScroll = {
		kind: "Scroll",
		heading: { runs: [{ kind: "Run", text: cleanedTitle }] },
		blocks,
	};

	const serializedBytes = utf8Encoder.encode(
		JSON.stringify(extractedText),
	).byteLength;
	if (serializedBytes > MAX_SCROLL_TEXT_BYTES) {
		return {
			ok: false,
			message: "This video transcript exceeds the maximum text size.",
		};
	}

	return {
		ok: true,
		title: cleanedTitle,
		extractedText,
		sentences,
	};
}
