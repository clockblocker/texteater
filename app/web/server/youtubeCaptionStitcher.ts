/**
 * Zero-dependency YouTube caption cue cleaning, sentence boundary stitching,
 * and paragraph grouping (split out of `youtubeTranscript.ts`).
 */

const FALLBACK_CUE_DURATION_MS = 2_500;
const PUNCTUATED_PAUSE_SPLIT_MS = 1_800;
const PUNCTUATED_HARD_PAUSE_SPLIT_MS = 3_500;
const UNPUNCTUATED_PAUSE_SPLIT_MS = 950;
const PARAGRAPH_PAUSE_MS = 2_000;
const PARAGRAPH_SOFT_SENTENCES = 4;
const PARAGRAPH_SOFT_CHARS = 340;
const PARAGRAPH_MAX_SENTENCES = 6;
const PARAGRAPH_MAX_CHARS = 650;
const MAX_PUNCTUATED_SENTENCE_CHARS = 500;
const MAX_UNPUNCTUATED_SENTENCE_WORDS = 18;
const MAX_UNPUNCTUATED_SENTENCE_CHARS = 140;
const MIN_WORDS_FOR_PAUSE_SPLIT = 4;

export type RawYoutubeCue = {
	readonly startMs: number;
	readonly endMs: number;
	readonly text: string;
};

export type NormalizedCue = {
	readonly startMs: number;
	readonly endMs: number;
	readonly text: string;
};

export type StitchedSentence = {
	readonly text: string;
	readonly startMs: number;
	readonly endMs: number;
	/** Gap in ms from this sentence's end to the next sentence's start. */
	readonly gapAfterMs: number;
};

export type StitchedParagraph = {
	readonly sentences: readonly StitchedSentence[];
	readonly chars: number;
	readonly startMs: number;
	readonly endMs: number;
	readonly gapAfterMs: number;
};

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

const ROMAN_ORDINAL_PREFIX =
	/(?:^|\s)\p{Lu}[\p{L}-]+\s+(?:X{1,3}(?:IX|IV|V?I{0,3})|IX|IV|VI{0,3}|I{1,3}|V)$/u;
const MULTI_CHAR_ROMAN_ORDINAL =
	/(?:^|\s)(?:X{1,3}(?:IX|IV|V?I{0,3})|IX|IV|VI{1,3}|I{2,3})$/u;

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

export function countWords(text: string): number {
	return text.split(/\s+/u).filter(Boolean).length;
}

export function normalizeCues(
	rawCues: readonly RawYoutubeCue[],
): NormalizedCue[] {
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

function isAbbreviationOrOrdinalEnd(textUpToDot: string): boolean {
	const trimmed = textUpToDot.trimEnd();
	if (!trimmed.endsWith(".")) return false;
	const beforeDot = trimmed.slice(0, -1);
	// Arabic ordinals like "am 12." or "3." (never 4-digit years like "1961.")
	if (/(?:^|\s)\d{1,2}$/u.test(beforeDot)) return true;
	// Roman ordinals like "Konrad IV.", "Ludwig IV.", "Karl V.", "Kapitel II."
	if (
		ROMAN_ORDINAL_PREFIX.test(beforeDot) ||
		MULTI_CHAR_ROMAN_ORDINAL.test(beforeDot)
	) {
		return true;
	}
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

function startsLowercase(text: string): boolean {
	return /^[a-zäöüß]/u.test(text.trimStart());
}

function endsWithContinuingPunctuation(text: string): boolean {
	return /[,;:\-–—]$/u.test(text.trimEnd());
}

function shouldFlushStitchedSentence(input: {
	readonly bufferText: string;
	readonly gapToNext: number;
	readonly words: number;
	readonly nextText: string | undefined;
	readonly punctuated: boolean;
}): boolean {
	if (input.punctuated) {
		if (endsWithSentencePunctuation(input.bufferText)) return true;
		if (input.bufferText.length >= MAX_PUNCTUATED_SENTENCE_CHARS) {
			return true;
		}
		if (input.gapToNext >= PUNCTUATED_HARD_PAUSE_SPLIT_MS) return true;
		const continuesClause =
			(input.nextText ? startsLowercase(input.nextText) : false) ||
			endsWithContinuingPunctuation(input.bufferText);
		return (
			input.gapToNext >= PUNCTUATED_PAUSE_SPLIT_MS &&
			input.words >= MIN_WORDS_FOR_PAUSE_SPLIT &&
			!continuesClause
		);
	}
	const hitPause =
		input.gapToNext >= UNPUNCTUATED_PAUSE_SPLIT_MS &&
		input.words >= MIN_WORDS_FOR_PAUSE_SPLIT;
	const hitLength =
		input.words >= MAX_UNPUNCTUATED_SENTENCE_WORDS ||
		input.bufferText.length >= MAX_UNPUNCTUATED_SENTENCE_CHARS;
	return hitPause || hitLength;
}

function finalizeStitchedSpans(
	raw: readonly {
		readonly text: string;
		readonly startMs: number;
		readonly endMs: number;
	}[],
): StitchedSentence[] {
	const result: StitchedSentence[] = [];
	for (let i = 0; i < raw.length; i += 1) {
		const current = raw[i];
		if (!current) continue;
		const next = raw[i + 1];
		const clampedEndMs = next
			? Math.min(current.endMs, Math.max(current.startMs, next.startMs))
			: current.endMs;
		const gapAfterMs = next ? Math.max(0, next.startMs - clampedEndMs) : 0;
		result.push({
			text: current.text,
			startMs: current.startMs,
			endMs: clampedEndMs,
			gapAfterMs,
		});
	}
	return result;
}

export function stitchCuesToSentences(
	cues: readonly NormalizedCue[],
): StitchedSentence[] {
	const punctuated = transcriptHasPunctuation(cues);
	const pieces: NormalizedCue[] = punctuated
		? cues.flatMap(splitIntraCueSentences)
		: [...cues];

	const raw: Array<{ text: string; startMs: number; endMs: number }> = [];
	let bufferText = "";
	let bufferStartMs = 0;
	let bufferEndMs = 0;

	const flush = () => {
		const text = bufferText.trim();
		if (text.length === 0) return;
		raw.push({
			text,
			startMs: bufferStartMs,
			endMs: Math.max(bufferStartMs, bufferEndMs),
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
		if (
			shouldFlushStitchedSentence({
				bufferText,
				gapToNext,
				words: countWords(bufferText),
				nextText: next?.text,
				punctuated,
			})
		) {
			flush();
		}
	}
	flush();
	return finalizeStitchedSpans(raw);
}

export function groupIntoParagraphs(
	sentences: readonly StitchedSentence[],
): StitchedParagraph[] {
	const paragraphs: StitchedParagraph[] = [];
	let current: StitchedSentence[] = [];
	let chars = 0;

	const flush = () => {
		if (current.length === 0) return;
		const first = current[0];
		const last = current.at(-1);
		if (!first || !last) return;
		paragraphs.push({
			sentences: current,
			chars,
			startMs: first.startMs,
			endMs: last.endMs,
			gapAfterMs: last.gapAfterMs,
		});
		current = [];
		chars = 0;
	};

	for (const sentence of sentences) {
		current.push(sentence);
		chars += sentence.text.length + (current.length > 1 ? 1 : 0);
		const hitPause = sentence.gapAfterMs >= PARAGRAPH_PAUSE_MS;
		const hitSoftTarget =
			current.length >= PARAGRAPH_SOFT_SENTENCES &&
			chars >= PARAGRAPH_SOFT_CHARS;
		const hitHardCap =
			current.length >= PARAGRAPH_MAX_SENTENCES ||
			chars >= PARAGRAPH_MAX_CHARS;
		if (hitPause || hitSoftTarget || hitHardCap) {
			flush();
		}
	}
	flush();
	return paragraphs;
}
