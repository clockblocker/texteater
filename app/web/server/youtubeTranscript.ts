import { formatTimeRangeMs, type SentenceTimeSpan } from "../shared/youtube";
import {
	MAX_SCROLL_TEXT_BYTES,
	MAX_SENTENCES_PER_SCROLL,
} from "./textSubmissionLimits";
import {
	countWords,
	groupIntoParagraphs,
	normalizeCues,
	type RawYoutubeCue,
	type StitchedParagraph,
	type StitchedSentence,
	stitchCuesToSentences,
} from "./youtubeCaptionStitcher";

export type { RawYoutubeCue } from "./youtubeCaptionStitcher";

/**
 * Zero-dependency YouTube caption cue -> timed Sentence + Book/Scroll planner.
 *
 * Kept dependency-free so the V8 isolate mutation `convex/youtubeIntake.ts`
 * can import it without bloating the Convex bundle (`convex-module-weight.test.ts`).
 */

export const MAX_YOUTUBE_RAW_CUES = 25_000;
const MIN_TRANSCRIPT_WORDS = 5;
const SCENE_BREAK_PAUSE_MS = 7_000;

/** Thresholds above which an unchaptered video becomes a multi-part book Section. */
const SINGLE_SCROLL_MAX_CHARS = 11_000;
const SINGLE_SCROLL_MAX_DURATION_MS = 12 * 60_000;
const SINGLE_SCROLL_MAX_SENTENCES = 150;

/** Chapter sizing window when cutting a long unchaptered video into book parts. */
const PART_MIN_CHARS = 5_500;
const PART_TARGET_CHARS = 8_500;
const PART_MAX_CHARS = 12_500;
const PART_MIN_TAIL_CHARS = 3_200;

export type YoutubeChapter = {
	readonly title: string;
	readonly startMs: number;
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

type ExtractedYoutubeBlock =
	| {
			readonly kind: "Paragraph";
			readonly inlines: readonly ExtractedYoutubeRun[];
	  }
	| { readonly kind: "SceneBreak" };

type ExtractedYoutubeScroll = {
	readonly kind: "Scroll";
	readonly heading?: {
		readonly runs: readonly [
			{ readonly kind: "Run"; readonly text: string },
		];
	};
	readonly blocks: readonly ExtractedYoutubeBlock[];
};

export type PlannedYoutubeScrollPart = {
	readonly order: number;
	readonly title: string;
	readonly sourceText: string;
	readonly extractedText: ExtractedYoutubeScroll;
	readonly sceneBreaks: readonly number[];
	readonly sentences: readonly TimedTranscriptSentence[];
	readonly partStartMs: number;
	readonly partEndMs: number;
};

export type PlannedYoutubeTranscript =
	| {
			readonly ok: true;
			readonly kind: "Scroll";
			readonly title: string;
			readonly part: PlannedYoutubeScrollPart;
			readonly durationMs: number;
			readonly totalSentences: number;
	  }
	| {
			readonly ok: true;
			readonly kind: "Book";
			/** Top-level Section title (video title + channel when distinct). */
			readonly title: string;
			readonly parts: readonly PlannedYoutubeScrollPart[];
			readonly durationMs: number;
			readonly totalSentences: number;
	  }
	| { readonly ok: false; readonly message: string };

const utf8Encoder = new TextEncoder();

function buildPartFromParagraphs(input: {
	readonly order: number;
	readonly title: string;
	readonly paragraphs: readonly StitchedParagraph[];
}): PlannedYoutubeScrollPart | { readonly error: string } {
	const sentences: TimedTranscriptSentence[] = [];
	const blocks: ExtractedYoutubeBlock[] = [];
	const sceneBreaks: number[] = [];
	const paragraphTexts: string[] = [];

	for (let pIndex = 0; pIndex < input.paragraphs.length; pIndex += 1) {
		const para = input.paragraphs[pIndex];
		if (!para) continue;
		if (pIndex > 0) {
			const previous = input.paragraphs[pIndex - 1];
			if (previous && previous.gapAfterMs >= SCENE_BREAK_PAUSE_MS) {
				sceneBreaks.push(pIndex);
				blocks.push({ kind: "SceneBreak" });
			}
		}
		const runs: ExtractedYoutubeRun[] = [];
		const texts: string[] = [];
		for (let sIndex = 0; sIndex < para.sentences.length; sIndex += 1) {
			const stitched = para.sentences[sIndex];
			if (!stitched) continue;
			const position = sentences.length;
			sentences.push({
				position,
				paragraph: pIndex,
				stitchedText: stitched.text,
				timeSpan: { startMs: stitched.startMs, endMs: stitched.endMs },
			});
			texts.push(stitched.text);
			runs.push({
				kind: "Run",
				text: sIndex === 0 ? stitched.text : ` ${stitched.text}`,
				locations: [
					{
						kind: "TimeSpan",
						startMs: stitched.startMs,
						endMs: stitched.endMs,
					},
				],
			});
		}
		if (runs.length > 0) {
			blocks.push({ kind: "Paragraph", inlines: runs });
			paragraphTexts.push(texts.join(" "));
		}
	}

	if (sentences.length === 0) {
		return { error: "No readable caption text was found for this video." };
	}
	if (sentences.length > MAX_SENTENCES_PER_SCROLL) {
		return {
			error: `A video chapter has ${sentences.length} sentences (maximum ${MAX_SENTENCES_PER_SCROLL}).`,
		};
	}

	const extractedText: ExtractedYoutubeScroll = {
		kind: "Scroll",
		heading: { runs: [{ kind: "Run", text: input.title }] },
		blocks,
	};
	const sourceText = paragraphTexts.join("\n\n");
	const totalBytes =
		utf8Encoder.encode(sourceText).byteLength +
		utf8Encoder.encode(JSON.stringify(extractedText)).byteLength;
	if (totalBytes > MAX_SCROLL_TEXT_BYTES) {
		return {
			error: "A video chapter exceeds the maximum Scroll size.",
		};
	}

	const first = sentences[0];
	const last = sentences.at(-1);
	return {
		order: input.order,
		title: input.title,
		sourceText,
		extractedText,
		sceneBreaks,
		sentences,
		partStartMs: first?.timeSpan.startMs ?? 0,
		partEndMs: last?.timeSpan.endMs ?? 0,
	};
}

function paragraphSentenceCount(
	paragraphs: readonly StitchedParagraph[],
): number {
	let count = 0;
	for (const para of paragraphs) count += para.sentences.length;
	return count;
}

function scorePartBoundary(chars: number, gapAfterMs: number): number {
	const distanceRatio =
		Math.abs(chars - PART_TARGET_CHARS) / PART_TARGET_CHARS;
	const pauseBonus =
		gapAfterMs >= SCENE_BREAK_PAUSE_MS
			? 12 + Math.min(gapAfterMs / 1_000, 25) * 0.6
			: gapAfterMs >= 4_000
				? 6 + (gapAfterMs / 1_000) * 0.5
				: gapAfterMs / 1_500;
	return pauseBonus - distanceRatio * 5;
}

function pickPartCutIndex(
	paragraphs: readonly StitchedParagraph[],
	cursor: number,
	remainingChars: number,
): number {
	const sentenceCap = Math.floor(MAX_SENTENCES_PER_SCROLL * 0.7);
	let chars = 0;
	let sentences = 0;
	let bestIndex = -1;
	let bestScore = Number.NEGATIVE_INFINITY;
	let fallbackIndex = cursor;

	for (let i = cursor; i < paragraphs.length - 1; i += 1) {
		const para = paragraphs[i];
		if (!para) continue;
		chars += para.chars;
		sentences += para.sentences.length;

		const mustStop = chars >= PART_MAX_CHARS || sentences >= sentenceCap;
		if (chars >= PART_MIN_CHARS || mustStop) fallbackIndex = i;

		const tailChars = remainingChars - chars;
		if (
			chars >= PART_MIN_CHARS &&
			(tailChars >= PART_MIN_TAIL_CHARS || mustStop)
		) {
			const score = scorePartBoundary(chars, para.gapAfterMs);
			if (score > bestScore) {
				bestScore = score;
				bestIndex = i;
			}
		}
		if (mustStop) break;
	}
	return bestIndex !== -1 ? bestIndex : fallbackIndex;
}

/**
 * Splits a run of paragraphs into readable book-sized chapters, picking the
 * longest natural silence pause within `[PART_MIN_CHARS, PART_MAX_CHARS]` so
 * cuts align with real topic shifts and never exceed Convex Scroll limits.
 */
function cutParagraphsIntoParts(
	paragraphs: readonly StitchedParagraph[],
): StitchedParagraph[][] {
	const parts: StitchedParagraph[][] = [];
	const totalChars = paragraphs.reduce((sum, p) => sum + p.chars, 0);
	const tailSentenceCap = Math.floor(MAX_SENTENCES_PER_SCROLL * 0.75);
	let cursor = 0;
	let consumedChars = 0;

	while (cursor < paragraphs.length) {
		const remainingChars = totalChars - consumedChars;
		const remainingSentences = paragraphSentenceCount(
			paragraphs.slice(cursor),
		);
		if (
			remainingChars <= PART_MAX_CHARS &&
			remainingSentences <= tailSentenceCap
		) {
			parts.push(paragraphs.slice(cursor));
			break;
		}
		const cutAt = pickPartCutIndex(paragraphs, cursor, remainingChars);
		const slice = paragraphs.slice(cursor, cutAt + 1);
		parts.push(slice);
		consumedChars += slice.reduce((sum, p) => sum + p.chars, 0);
		cursor = cutAt + 1;
	}
	return parts;
}

function normalizeChapters(
	rawChapters: readonly YoutubeChapter[] | undefined,
): YoutubeChapter[] {
	if (!rawChapters || rawChapters.length < 2) return [];
	const cleaned = rawChapters
		.map((ch) => ({
			title: ch.title.replace(/\s+/gu, " ").trim(),
			startMs: Math.max(0, Math.round(ch.startMs)),
		}))
		.filter((ch) => ch.title.length > 0 && Number.isFinite(ch.startMs))
		.sort((a, b) => a.startMs - b.startMs);

	const deduped: YoutubeChapter[] = [];
	for (const ch of cleaned) {
		const prev = deduped.at(-1);
		if (prev && Math.abs(ch.startMs - prev.startMs) < 3_000) continue;
		deduped.push(ch);
	}
	return deduped.length >= 2 ? deduped : [];
}

function partitionByChapters(
	sentences: readonly StitchedSentence[],
	chapters: readonly YoutubeChapter[],
): Array<{ readonly title: string; readonly sentences: StitchedSentence[] }> {
	const groups: Array<{ title: string; sentences: StitchedSentence[] }> = [];
	const firstChapterStart = chapters[0]?.startMs ?? 0;

	const introSentences = sentences.filter(
		(s) => s.startMs < firstChapterStart,
	);
	if (introSentences.length > 0) {
		groups.push({ title: "Intro", sentences: introSentences });
	}

	for (let i = 0; i < chapters.length; i += 1) {
		const chapter = chapters[i];
		if (!chapter) continue;
		const nextChapter = chapters[i + 1];
		const bucket = sentences.filter(
			(s) =>
				s.startMs >= chapter.startMs &&
				(!nextChapter || s.startMs < nextChapter.startMs),
		);
		if (bucket.length > 0) {
			groups.push({ title: chapter.title, sentences: bucket });
		}
	}
	return groups;
}

/** Formats the top-level book title cleanly (`Title — Channel` when distinct). */
function formatYoutubeBookTitle(
	videoTitle: string | undefined,
	channelTitle: string | undefined,
	videoId: string,
): string {
	const base = videoTitle?.trim() || `YouTube (${videoId})`;
	const channel = channelTitle?.trim();
	if (!channel) return base;
	if (base.toLowerCase().includes(channel.toLowerCase())) return base;
	return `${base} — ${channel}`;
}

function buildChapteredBook(input: {
	readonly bookTitle: string;
	readonly stitched: readonly StitchedSentence[];
	readonly chapters: readonly YoutubeChapter[];
	readonly durationMs: number;
}): PlannedYoutubeTranscript | null {
	const partitioned = partitionByChapters(input.stitched, input.chapters);
	if (partitioned.length < 2) return null;

	const sentenceSplitThreshold = Math.floor(MAX_SENTENCES_PER_SCROLL * 0.75);
	const builtParts: PlannedYoutubeScrollPart[] = [];
	for (const chapter of partitioned) {
		const paragraphs = groupIntoParagraphs(chapter.sentences);
		const chapterChars = paragraphs.reduce((sum, p) => sum + p.chars, 0);
		const needsSplit =
			chapterChars > PART_MAX_CHARS * 1.5 ||
			chapter.sentences.length > sentenceSplitThreshold;
		const subSlices = needsSplit
			? cutParagraphsIntoParts(paragraphs)
			: [paragraphs];
		for (let sub = 0; sub < subSlices.length; sub += 1) {
			const slice = subSlices[sub];
			if (!slice || slice.length === 0) continue;
			const subTitle =
				subSlices.length > 1
					? `${chapter.title} (${sub + 1}/${subSlices.length})`
					: chapter.title;
			const built = buildPartFromParagraphs({
				order: builtParts.length,
				title: subTitle,
				paragraphs: slice,
			});
			if ("error" in built) {
				return { ok: false, message: built.error };
			}
			builtParts.push(built);
		}
	}
	if (builtParts.length < 2) return null;
	return {
		ok: true,
		kind: "Book",
		title: input.bookTitle,
		parts: builtParts,
		durationMs: input.durationMs,
		totalSentences: input.stitched.length,
	};
}

function buildSingleScrollPlan(input: {
	readonly bookTitle: string;
	readonly paragraphs: readonly StitchedParagraph[];
	readonly durationMs: number;
	readonly totalSentences: number;
}): PlannedYoutubeTranscript {
	const single = buildPartFromParagraphs({
		order: 0,
		title: input.bookTitle,
		paragraphs: input.paragraphs,
	});
	if ("error" in single) {
		return { ok: false, message: single.error };
	}
	return {
		ok: true,
		kind: "Scroll",
		title: input.bookTitle,
		part: single,
		durationMs: input.durationMs,
		totalSentences: input.totalSentences,
	};
}

function buildAutoSplitBook(input: {
	readonly bookTitle: string;
	readonly partSlices: readonly StitchedParagraph[][];
	readonly durationMs: number;
	readonly totalSentences: number;
}): PlannedYoutubeTranscript {
	const builtParts: PlannedYoutubeScrollPart[] = [];
	for (let i = 0; i < input.partSlices.length; i += 1) {
		const slice = input.partSlices[i];
		if (!slice || slice.length === 0) continue;
		const startMs = slice[0]?.startMs ?? 0;
		const endMs = slice.at(-1)?.endMs ?? startMs;
		const title = `Part ${i + 1} · ${formatTimeRangeMs(startMs, endMs)}`;
		const built = buildPartFromParagraphs({
			order: i,
			title,
			paragraphs: slice,
		});
		if ("error" in built) {
			return { ok: false, message: built.error };
		}
		builtParts.push(built);
	}
	return {
		ok: true,
		kind: "Book",
		title: input.bookTitle,
		parts: builtParts,
		durationMs: input.durationMs,
		totalSentences: input.totalSentences,
	};
}

/**
 * Turns raw YouTube caption cues (and optional YouTube chapters) into either
 * a single timed Scroll (short unchaptered videos) or a structured multi-part
 * Book (Section of timed chapter Scrolls) ready for Convex Intake.
 */
export function planYoutubeTranscript(input: {
	readonly videoId: string;
	readonly title?: string;
	readonly channelTitle?: string;
	readonly durationMs?: number;
	readonly chapters?: readonly YoutubeChapter[];
	readonly cues: readonly RawYoutubeCue[];
}): PlannedYoutubeTranscript {
	if (input.cues.length > MAX_YOUTUBE_RAW_CUES) {
		return {
			ok: false,
			message:
				"This video transcript is too long to import right now (over 25,000 caption cues).",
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

	const lastSentenceEndMs = stitched.at(-1)?.endMs ?? 0;
	const durationMs = Math.max(
		lastSentenceEndMs,
		input.durationMs && Number.isFinite(input.durationMs)
			? Math.round(input.durationMs)
			: 0,
	);
	const totalChars = stitched.reduce((sum, s) => sum + s.text.length + 1, 0);
	const bookTitle = formatYoutubeBookTitle(
		input.title,
		input.channelTitle,
		input.videoId,
	);
	const chapters = normalizeChapters(input.chapters);
	if (chapters.length >= 2) {
		const chaptered = buildChapteredBook({
			bookTitle,
			stitched,
			chapters,
			durationMs,
		});
		if (chaptered !== null) return chaptered;
	}

	const allParagraphs = groupIntoParagraphs(stitched);
	const fitsSingleScroll =
		totalChars <= SINGLE_SCROLL_MAX_CHARS &&
		durationMs <= SINGLE_SCROLL_MAX_DURATION_MS &&
		stitched.length <= SINGLE_SCROLL_MAX_SENTENCES;
	if (fitsSingleScroll) {
		return buildSingleScrollPlan({
			bookTitle,
			paragraphs: allParagraphs,
			durationMs,
			totalSentences: stitched.length,
		});
	}

	const partSlices = cutParagraphsIntoParts(allParagraphs);
	if (partSlices.length <= 1) {
		return buildSingleScrollPlan({
			bookTitle,
			paragraphs: allParagraphs,
			durationMs,
			totalSentences: stitched.length,
		});
	}
	return buildAutoSplitBook({
		bookTitle,
		partSlices,
		durationMs,
		totalSentences: stitched.length,
	});
}
