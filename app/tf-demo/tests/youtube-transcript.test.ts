import { describe, expect, test } from "bun:test";
import { parseScroll } from "dumgen";
import { api, internal } from "../convex/_generated/api";
import {
	buildYoutubeTranscriptScroll,
	cleanCaptionCueText,
} from "../server/youtubeTranscript";
import {
	activeSentenceIdAt,
	extractYoutubeVideoId,
	formatTimestampMs,
	youtubeWatchUrl,
} from "../shared/youtube";
import { createTestConvex } from "./support/convex";

describe("shared YouTube helpers", () => {
	test("extractYoutubeVideoId handles watch, short, embed, live, and youtu.be URLs and rejects invalid URLs", () => {
		expect(
			extractYoutubeVideoId(
				"https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s",
			),
		).toBe("dQw4w9WgXcQ");
		expect(
			extractYoutubeVideoId("https://m.youtube.com/watch?v=abcDEF123_-"),
		).toBe("abcDEF123_-");
		expect(
			extractYoutubeVideoId("https://youtu.be/dQw4w9WgXcQ?si=xyz"),
		).toBe("dQw4w9WgXcQ");
		expect(
			extractYoutubeVideoId("https://www.youtube.com/shorts/dQw4w9WgXcQ"),
		).toBe("dQw4w9WgXcQ");
		expect(
			extractYoutubeVideoId("https://www.youtube.com/live/dQw4w9WgXcQ"),
		).toBe("dQw4w9WgXcQ");
		expect(
			extractYoutubeVideoId("https://www.youtube.com/watch?v=too-short"),
		).toBeNull();
		expect(
			extractYoutubeVideoId("https://example.com/watch?v=dQw4w9WgXcQ"),
		).toBeNull();
		expect(extractYoutubeVideoId("javascript:alert(1)")).toBeNull();
	});

	test("formatTimestampMs and youtubeWatchUrl format playback offsets cleanly", () => {
		expect(formatTimestampMs(0)).toBe("0:00");
		expect(formatTimestampMs(14_900)).toBe("0:14");
		expect(formatTimestampMs(125_000)).toBe("2:05");
		expect(formatTimestampMs(3_661_000)).toBe("1:01:01");
		expect(youtubeWatchUrl("dQw4w9WgXcQ")).toBe(
			"https://www.youtube.com/watch?v=dQw4w9WgXcQ",
		);
		expect(youtubeWatchUrl("dQw4w9WgXcQ", 42_800)).toBe(
			"https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s",
		);
	});

	test("activeSentenceIdAt resolves exact spans and bridges brief inter-cue pauses", () => {
		const timed = [
			{ sentenceId: "s0", timeSpan: { startMs: 1_000, endMs: 4_000 } },
			{ sentenceId: "s1", timeSpan: { startMs: 4_400, endMs: 8_000 } },
			{ sentenceId: "s2", timeSpan: { startMs: 12_000, endMs: 15_000 } },
		];
		expect(activeSentenceIdAt(timed, 500)).toBeNull();
		expect(activeSentenceIdAt(timed, 1_000)).toBe("s0");
		expect(activeSentenceIdAt(timed, 4_250)).toBe("s0");
		expect(activeSentenceIdAt(timed, 5_500)).toBe("s1");
		expect(activeSentenceIdAt(timed, 10_000)).toBeNull();
		expect(activeSentenceIdAt(timed, 12_000)).toBe("s2");
	});
});

describe("buildYoutubeTranscriptScroll", () => {
	test("cleans entities and stage directions, stitches punctuated cues across boundaries, and keeps German abbreviations intact", () => {
		expect(cleanCaptionCueText("[Musik] Hallo &amp; willkommen! ♪")).toBe(
			"Hallo & willkommen!",
		);

		const built = buildYoutubeTranscriptScroll({
			videoId: "dQw4w9WgXcQ",
			title: "Wie funktioniert das Wetter?",
			cues: [
				{ startMs: 0, endMs: 1_200, text: "[Musik]" },
				{
					startMs: 1_500,
					endMs: 3_500,
					text: "Heute sprechen wir z. B. über",
				},
				{
					startMs: 3_600,
					endMs: 6_200,
					text: "das Wetter am 12. Mai in Berlin.",
				},
				{
					startMs: 6_400,
					endMs: 10_400,
					text: "Das ist spannend. Warum regnet es oft?",
				},
				{
					startMs: 14_000,
					endMs: 17_200,
					text: "Dr. Müller erklärt die Ursachen ausführlich.",
				},
			],
		});

		expect(built.ok).toBe(true);
		if (!built.ok) return;

		expect(built.sentences.map((s) => s.stitchedText)).toEqual([
			"Heute sprechen wir z. B. über das Wetter am 12. Mai in Berlin.",
			"Das ist spannend.",
			"Warum regnet es oft?",
			"Dr. Müller erklärt die Ursachen ausführlich.",
		]);
		expect(built.sentences[0]?.timeSpan).toEqual({
			startMs: 1_500,
			endMs: 6_200,
		});
		const [, s1, s2, s3] = built.sentences;
		if (!s1 || !s2 || !s3) throw new Error("Expected 4 sentences");
		// Intra-cue split interpolates timestamps proportionally inside [6400, 10400].
		expect(s1.timeSpan.startMs).toBe(6_400);
		expect(s2.timeSpan.endMs).toBe(10_400);
		expect(s1.timeSpan.endMs).toBeLessThanOrEqual(s2.timeSpan.startMs + 1);
		// A > 2.4s silence pause starts a fresh paragraph.
		expect(s3.paragraph).toBeGreaterThan(s2.paragraph);
		// ExtractedText conforms strictly to dumgen's `parseScroll` (including TimeSpan OriginalLocations).
		const parsed = parseScroll(built.extractedText);
		expect(parsed.kind).toBe("Scroll");
		expect(parsed.blocks.length).toBeGreaterThanOrEqual(2);
	});

	test("chunks unpunctuated auto-captions cleanly on speech pauses and word caps", () => {
		const built = buildYoutubeTranscriptScroll({
			videoId: "abcDEF123_-",
			title: "Nederlands gesprek",
			cues: [
				{
					startMs: 0,
					endMs: 2_000,
					text: "welkom iedereen vandaag praten we",
				},
				{
					startMs: 2_050,
					endMs: 4_000,
					text: "over het weer in amsterdam",
				},
				{
					startMs: 5_500,
					endMs: 7_500,
					text: "morgen blijft het meestal droog",
				},
				{
					startMs: 7_600,
					endMs: 9_600,
					text: "en later schijnt de zon weer",
				},
			],
		});
		expect(built.ok).toBe(true);
		if (!built.ok) return;
		expect(built.sentences).toHaveLength(2);
		expect(built.sentences[0]?.stitchedText).toBe(
			"welkom iedereen vandaag praten we over het weer in amsterdam",
		);
		expect(built.sentences[1]?.timeSpan).toEqual({
			startMs: 5_500,
			endMs: 9_600,
		});
	});
});

describe("Convex youtubeIntake & scrollViews projection", () => {
	test("stores a private Folio-backed YouTube Scroll with media + timeSpans, deduplicates re-clips, and preserves timeSpans across Folio saves", async () => {
		const t = createTestConvex();
		const cues = [
			{
				startMs: 1_000,
				endMs: 3_500,
				text: "Guten Tag und willkommen in Berlin.",
			},
			{
				startMs: 3_800,
				endMs: 6_900,
				text: "Heute besuchen wir das alte Museum am Fluss.",
			},
		];

		const first = await t.mutation(
			api.youtubeIntake.submitYoutubeTranscript,
			{
				visitorId: "visitor-yt-1",
				videoId: "dQw4w9WgXcQ",
				title: "Spaziergang durch Berlin",
				channelTitle: "Deutsch Lernen",
				captionTrack: "Deutsch",
				language: "de",
				cues,
				autoStartFirstFolio: false,
			},
		);
		expect(first).toEqual({
			status: "Accepted",
			scrollId: expect.any(String),
			title: "Spaziergang durch Berlin",
			sentenceCount: 2,
			deduplicated: false,
		});
		if (first.status !== "Accepted") return;

		// Re-clipping the same video for the same Visitor deduplicates cleanly.
		const duplicate = await t.mutation(
			api.youtubeIntake.submitYoutubeTranscript,
			{
				visitorId: "visitor-yt-1",
				videoId: "dQw4w9WgXcQ",
				title: "Spaziergang durch Berlin",
				language: "de",
				cues,
				autoStartFirstFolio: false,
			},
		);
		expect(duplicate).toEqual({
			status: "Accepted",
			scrollId: first.scrollId,
			title: "Spaziergang durch Berlin",
			sentenceCount: 2,
			deduplicated: true,
		});

		// Owner reads media metadata and paged timed Sentences; another Visitor cannot open it.
		const ownerView = await t.query(api.scrollViews.get, {
			scrollId: first.scrollId,
			visitorId: "visitor-yt-1",
		});
		expect(ownerView?.media).toEqual({
			kind: "youtube",
			videoId: "dQw4w9WgXcQ",
			channelTitle: "Deutsch Lernen",
			captionTrack: "Deutsch",
		});
		expect(ownerView?.originalUrl).toBe(
			"https://www.youtube.com/watch?v=dQw4w9WgXcQ",
		);
		expect(ownerView?.folios).toHaveLength(1);
		expect(ownerView?.pages).toHaveLength(1);

		const otherView = await t.query(api.scrollViews.get, {
			scrollId: first.scrollId,
			visitorId: "visitor-other",
		});
		expect(otherView).toBeNull();

		const page = await t.query(api.scrollViews.page, {
			scrollId: first.scrollId,
			visitorId: "visitor-yt-1",
			start: 0,
			end: 2,
		});
		expect(page?.map((s) => s.timeSpan)).toEqual([
			{ startMs: 1_000, endMs: 3_500 },
			{ startMs: 3_800, endMs: 6_900 },
		]);

		// Simulate a Folio window save: patching segments/units must preserve timeSpan.
		const firstSentence = page?.[0];
		const folioId = ownerView?.folios?.[0]?.folioId;
		if (!firstSentence || !folioId)
			throw new Error("Expected sentence & folio");
		await t.run(async (ctx) => {
			await ctx.db.patch(folioId, { state: "Processing", run: 1 });
		});
		await t.mutation(internal.folios.storeSave, {
			folioId,
			run: 1,
			shares: [
				{
					sentenceId: firstSentence.sentenceId,
					from: 0,
					segments: [
						{ kind: "ResolvableText", text: "Guten" },
						{ kind: "Whitespace", text: " " },
						{ kind: "ResolvableText", text: "Tag" },
						{ kind: "Whitespace", text: " " },
						{ kind: "ResolvableText", text: "und" },
						{ kind: "Whitespace", text: " " },
						{ kind: "ResolvableText", text: "willkommen" },
						{ kind: "Whitespace", text: " " },
						{ kind: "ResolvableText", text: "in" },
						{ kind: "Whitespace", text: " " },
						{ kind: "ResolvableText", text: "Berlin" },
						{ kind: "Punctuation", text: "." },
					],
					analysis: {
						language: "de",
						stitchedText: firstSentence.stitchedText,
						units: [
							{ segments: [0], route: "Unresolved" },
							{ segments: [2], route: "Unresolved" },
							{ segments: [4], route: "Unresolved" },
							{ segments: [6], route: "Unresolved" },
							{ segments: [8], route: "Unresolved" },
							{ segments: [10], route: "Unresolved" },
						],
					},
				},
			],
		});

		const afterSave = await t.query(api.scrollViews.page, {
			scrollId: first.scrollId,
			visitorId: "visitor-yt-1",
			start: 0,
			end: 2,
		});
		expect(afterSave?.[0]?.timeSpan).toEqual({
			startMs: 1_000,
			endMs: 3_500,
		});
		expect(afterSave?.[0]?.segments.length).toBe(12);
	});

	test("submitLink rejects pasted YouTube URLs with clipper guidance instead of fetching HTML", async () => {
		const t = createTestConvex();
		const res = await t.action(api.orchestration.submitLink, {
			visitorId: "visitor-yt-link",
			language: "de",
			link: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
		});
		expect(res).toEqual({
			status: "Rejected",
			message: expect.stringContaining("Textfresser Clipper"),
		});
	});
});
