/** Shared YouTube identity, URL, chapter, and playback-time helpers. */

/** Returned when a Learner submits a YouTube URL directly instead of clipping from the browser. */
export const YOUTUBE_CLIPPER_REQUIRED_MESSAGE =
	"YouTube captions are read in your browser, not fetched from the server. Open the video on YouTube and use Textfresser Clipper to send it.";

const YOUTUBE_VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/u;

export type SentenceTimeSpan = {
	readonly startMs: number;
	readonly endMs: number;
};

export type YoutubeScrollMedia = {
	readonly kind: "youtube";
	readonly videoId: string;
	readonly channelTitle?: string;
	readonly captionTrack?: string;
	readonly durationMs?: number;
	/** For one Scroll inside a multi-part video book: this part's time span. */
	readonly partStartMs?: number;
	readonly partEndMs?: number;
};

export type YoutubeBookPartLink = {
	readonly scrollId: string;
	readonly title: string;
	readonly startMs: number;
	readonly endMs: number;
};

const YOUTUBE_HOSTS = new Set([
	"youtube.com",
	"www.youtube.com",
	"m.youtube.com",
	"music.youtube.com",
	"youtube-nocookie.com",
	"www.youtube-nocookie.com",
]);

/** Whether `value` is a syntactically valid 11-character YouTube video ID. */
export function isValidYoutubeVideoId(value: string): boolean {
	return YOUTUBE_VIDEO_ID_PATTERN.test(value);
}

/**
 * Extracts the 11-character YouTube video ID from standard watch, short,
 * embed, live, and `youtu.be` URLs, or returns `null` for any other URL.
 */
export function extractYoutubeVideoId(rawUrl: string): string | null {
	const trimmed = rawUrl.trim();
	if (trimmed.length === 0) return null;
	let parsed: URL;
	try {
		parsed = new URL(trimmed);
	} catch {
		return null;
	}
	if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
		return null;
	}
	const host = parsed.hostname.toLowerCase();
	if (host === "youtu.be") {
		const candidate = parsed.pathname.split("/").filter(Boolean)[0] ?? "";
		return isValidYoutubeVideoId(candidate) ? candidate : null;
	}
	if (!YOUTUBE_HOSTS.has(host)) return null;

	const segments = parsed.pathname.split("/").filter(Boolean);
	if (segments[0] === "watch") {
		const candidate = parsed.searchParams.get("v") ?? "";
		return isValidYoutubeVideoId(candidate) ? candidate : null;
	}
	if (
		(segments[0] === "shorts" ||
			segments[0] === "embed" ||
			segments[0] === "live" ||
			segments[0] === "v") &&
		segments[1]
	) {
		return isValidYoutubeVideoId(segments[1]) ? segments[1] : null;
	}
	return null;
}

/** Canonical watch URL for a YouTube video, optionally jumping to `startMs`. */
export function youtubeWatchUrl(videoId: string, startMs?: number): string {
	const base = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
	if (startMs === undefined || !Number.isFinite(startMs) || startMs < 1000) {
		return base;
	}
	return `${base}&t=${Math.floor(startMs / 1000)}s`;
}

/**
 * YouTube video thumbnail URL:
 * - `"mq"` (`320×180`): native bar-free 16:9 for compact Library rows.
 * - `"hq"` (`480×360`): higher-res hero cover; crop with `aspect-video object-cover object-center`.
 */
export function youtubeThumbnailUrl(
	videoId: string,
	quality: "mq" | "hq" = "mq",
): string {
	const file = quality === "hq" ? "hqdefault.jpg" : "mqdefault.jpg";
	return `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/${file}`;
}

/** Formats a millisecond offset as `m:ss` or `h:mm:ss` for reader timestamp pills. */
export function formatTimestampMs(ms: number): string {
	const totalSeconds = Math.max(0, Math.floor(ms / 1000));
	const hours = Math.floor(totalSeconds / 3600);
	const minutes = Math.floor((totalSeconds % 3600) / 60);
	const seconds = totalSeconds % 60;
	const paddedSeconds = seconds.toString().padStart(2, "0");
	if (hours > 0) {
		return `${hours}:${minutes.toString().padStart(2, "0")}:${paddedSeconds}`;
	}
	return `${minutes}:${paddedSeconds}`;
}

/** Formats a chapter or part span as `0:00–9:19`. */
export function formatTimeRangeMs(startMs: number, endMs: number): string {
	const safeEnd = Math.max(startMs, endMs);
	return `${formatTimestampMs(startMs)}–${formatTimestampMs(safeEnd)}`;
}

/** Formats a video's total duration concisely (`1h 35m`, `14 min`, `< 1 min`). */
export function formatDurationMs(ms: number): string {
	const totalMinutes = Math.floor(Math.max(0, ms) / 60_000);
	if (totalMinutes < 1) return "< 1 min";
	const hours = Math.floor(totalMinutes / 60);
	const minutes = totalMinutes % 60;
	if (hours === 0) return `${minutes} min`;
	return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
}

/**
 * Finds the Sentence whose `timeSpan` best matches `currentTimeMs`.
 * Matches `[startMs, endMs]` first, then tolerates brief inter-cue pauses up
 * to `GAP_BRIDGE_MS` so the highlight does not flicker between back-to-back lines.
 */
const GAP_BRIDGE_MS = 700;

export function activeSentenceIdAt(
	sentences: readonly {
		readonly sentenceId: string;
		readonly timeSpan?: SentenceTimeSpan;
	}[],
	currentTimeMs: number,
): string | null {
	if (!Number.isFinite(currentTimeMs) || currentTimeMs < 0) return null;
	let lastPreceding: {
		readonly sentenceId: string;
		readonly endMs: number;
	} | null = null;
	for (const sentence of sentences) {
		const span = sentence.timeSpan;
		if (!span) continue;
		if (currentTimeMs >= span.startMs && currentTimeMs <= span.endMs) {
			return sentence.sentenceId;
		}
		if (span.endMs < currentTimeMs) {
			lastPreceding = {
				sentenceId: sentence.sentenceId,
				endMs: span.endMs,
			};
		} else if (span.startMs > currentTimeMs) {
			if (
				lastPreceding &&
				currentTimeMs - lastPreceding.endMs <= GAP_BRIDGE_MS
			) {
				return lastPreceding.sentenceId;
			}
			return null;
		}
	}
	if (lastPreceding && currentTimeMs - lastPreceding.endMs <= GAP_BRIDGE_MS) {
		return lastPreceding.sentenceId;
	}
	return null;
}

/**
 * Finds which sibling chapter/part of a video book owns `currentTimeMs`.
 * Falls back to the nearest following or preceding part across inter-chapter
 * silences so scrubbing into a montage pause still points to the right part.
 */
export function findPartAtTime(
	parts: readonly YoutubeBookPartLink[],
	currentTimeMs: number,
): YoutubeBookPartLink | null {
	if (parts.length === 0 || !Number.isFinite(currentTimeMs)) return null;
	const ms = Math.max(0, currentTimeMs);
	for (const part of parts) {
		if (ms >= part.startMs && ms <= part.endMs) {
			return part;
		}
	}
	for (let i = 0; i < parts.length; i += 1) {
		const part = parts[i];
		if (!part) continue;
		if (ms < part.startMs) {
			const previous = parts[i - 1];
			if (!previous) return part;
			const distToPrev = ms - previous.endMs;
			const distToNext = part.startMs - ms;
			return distToNext <= distToPrev ? part : previous;
		}
	}
	return parts.at(-1) ?? null;
}
