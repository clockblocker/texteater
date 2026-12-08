import { afterEach, describe, expect, test } from "bun:test";
import { api } from "../convex/_generated/api";
import { cleanCaptionCueText } from "../server/youtubeCaptionStitcher";
import {
	extractWatchPageChapters,
	fetchYoutubeTranscript,
	parseDescriptionChapters,
	parseYoutubeCaptionPayload,
} from "../server/youtubeFetch";
import {
	planYoutubeTranscript,
	type RawYoutubeCue,
} from "../server/youtubeTranscript";
import {
	activeSentenceIdAt,
	extractYoutubeVideoId,
	findPartAtTime,
	formatDurationMs,
	formatTimeRangeMs,
	formatTimestampMs,
	youtubeWatchUrl,
} from "../shared/youtube";
import { createTestConvex } from "./support/convex";

describe("shared YouTube helpers", () => {
	test("extractYoutubeVideoId parses watch, youtu.be, shorts, live, and embed URLs", () => {
		expect(
			extractYoutubeVideoId(
				"https://www.youtube.com/watch?v=0XjRRKaMnWI&t=42s",
			),
		).toBe("0XjRRKaMnWI");
		expect(extractYoutubeVideoId("https://youtu.be/0XjRRKaMnWI")).toBe(
			"0XjRRKaMnWI",
		);
		expect(
			extractYoutubeVideoId("https://m.youtube.com/shorts/0XjRRKaMnWI"),
		).toBe("0XjRRKaMnWI");
		expect(
			extractYoutubeVideoId("https://www.youtube.com/live/0XjRRKaMnWI"),
		).toBe("0XjRRKaMnWI");
		expect(
			extractYoutubeVideoId(
				"https://www.youtube-nocookie.com/embed/0XjRRKaMnWI",
			),
		).toBe("0XjRRKaMnWI");
		expect(
			extractYoutubeVideoId("https://example.com/watch?v=0XjRRKaMnWI"),
		).toBeNull();
		expect(
			extractYoutubeVideoId("https://www.youtube.com/watch?v=short"),
		).toBeNull();
	});

	test("formats timestamps, ranges, durations, and watch URLs", () => {
		expect(formatTimestampMs(0)).toBe("0:00");
		expect(formatTimestampMs(65_000)).toBe("1:05");
		expect(formatTimestampMs(5_717_000)).toBe("1:35:17");
		expect(formatTimeRangeMs(49_000, 559_000)).toBe("0:49–9:19");
		expect(formatDurationMs(45_000)).toBe("< 1 min");
		expect(formatDurationMs(14 * 60_000)).toBe("14 min");
		expect(formatDurationMs(5_717_000)).toBe("1h 35m");
		expect(youtubeWatchUrl("0XjRRKaMnWI", 0)).toBe(
			"https://www.youtube.com/watch?v=0XjRRKaMnWI",
		);
		expect(youtubeWatchUrl("0XjRRKaMnWI", 83_400)).toBe(
			"https://www.youtube.com/watch?v=0XjRRKaMnWI&t=83s",
		);
	});

	test("activeSentenceIdAt matches spans and bridges brief inter-cue gaps", () => {
		const sentences = [
			{ sentenceId: "s0", timeSpan: { startMs: 0, endMs: 2_500 } },
			{ sentenceId: "s1", timeSpan: { startMs: 3_000, endMs: 6_000 } },
			{ sentenceId: "s2", timeSpan: { startMs: 9_000, endMs: 12_000 } },
		];
		expect(activeSentenceIdAt(sentences, 1_000)).toBe("s0");
		expect(activeSentenceIdAt(sentences, 2_800)).toBe("s0");
		expect(activeSentenceIdAt(sentences, 4_500)).toBe("s1");
		expect(activeSentenceIdAt(sentences, 7_500)).toBeNull();
		expect(activeSentenceIdAt(sentences, 9_500)).toBe("s2");
	});

	test("findPartAtTime resolves exact parts and inter-part silence bridges", () => {
		const parts = [
			{ scrollId: "p1", title: "Part 1", startMs: 0, endMs: 600_000 },
			{
				scrollId: "p2",
				title: "Part 2",
				startMs: 614_000,
				endMs: 1_200_000,
			},
		];
		expect(findPartAtTime(parts, 300_000)?.scrollId).toBe("p1");
		expect(findPartAtTime(parts, 603_000)?.scrollId).toBe("p1");
		expect(findPartAtTime(parts, 611_000)?.scrollId).toBe("p2");
		expect(findPartAtTime(parts, 900_000)?.scrollId).toBe("p2");
	});
});

describe("YouTube caption parsing and book planning", () => {
	test("parses json3, timedtext format 3 XML, and legacy XML payloads", () => {
		const json3 = JSON.stringify({
			events: [
				{
					tStartMs: 0,
					dDurationMs: 2960,
					segs: [{ utf8: "Es war einmal." }],
				},
			],
		});
		expect(parseYoutubeCaptionPayload(json3)).toEqual([
			{ startMs: 0, endMs: 2960, text: "Es war einmal." },
		]);

		const xml3 =
			'<?xml version="1.0"?><timedtext format="3"><body><p t="3320" d="5540">Die Deutschen\ntrinken Bier.</p></body></timedtext>';
		expect(parseYoutubeCaptionPayload(xml3)).toEqual([
			{ startMs: 3320, endMs: 8860, text: "Die Deutschen trinken Bier." },
		]);

		const xml1 =
			'<transcript><text start="1.5" dur="2.5">Hallo Welt.</text></transcript>';
		expect(parseYoutubeCaptionPayload(xml1)).toEqual([
			{ startMs: 1500, endMs: 4000, text: "Hallo Welt." },
		]);
	});

	test("extracts chapters from watch-page JSON and description timestamps", () => {
		expect(
			parseDescriptionChapters(
				"Intro text\n0:00 Einleitung\n12:34 Deutsche Geschichte\n1:05:10 Fazit\n",
			),
		).toEqual([
			{ title: "Einleitung", startMs: 0 },
			{ title: "Deutsche Geschichte", startMs: 754_000 },
			{ title: "Fazit", startMs: 3_910_000 },
		]);

		const html =
			'{"chapterRenderer":{"title":{"simpleText":"Start"},"timeRangeStartMillis":0}},{"chapterRenderer":{"title":{"simpleText":"Ende"},"timeRangeStartMillis":120000}}';
		expect(extractWatchPageChapters(html)).toEqual([
			{ title: "Start", startMs: 0 },
			{ title: "Ende", startMs: 120_000 },
		]);
	});

	test("preserves Roman ordinals, abbreviations, and long German clauses without mid-sentence breaks", () => {
		expect(cleanCaptionCueText("Hallo &amp; [Musik] ♪ Welt")).toBe(
			"Hallo & Welt",
		);

		const cues: RawYoutubeCue[] = [
			{
				startMs: 0,
				endMs: 3_000,
				text: "Zum Beispiel z. B. Konrad IV.",
			},
			{
				startMs: 3_100,
				endMs: 6_500,
				text: "hatte gar keinen Bock auf seinen Job, und Ludwig IV.",
			},
			{
				startMs: 6_600,
				endMs: 8_200,
				text: "das Kind auch nicht.",
			},
			{
				startMs: 10_200,
				endMs: 16_000,
				text: "Während in anderen Ländern die Häuser nach ein paar Jahren zusammenfallen, weil sie aus Pappe, Stroh und Bastelkleber gebaut wurden, stehen in Deutschland noch sehr alte Fachwerkhäuser, denn wenn die Deutschen etwas bauen,",
			},
			{
				startMs: 18_100,
				endMs: 21_000,
				text: "dann wird es in der Regel auch wirklich lange halten.",
			},
			{
				startMs: 22_000,
				endMs: 25_000,
				text: "Die stehen seit 1961. Und am 12. Mai geht es weiter.",
			},
		];

		const planned = planYoutubeTranscript({
			videoId: "0XjRRKaMnWI",
			title: "Geschichte",
			channelTitle: "Jules",
			cues,
		});
		expect(planned.ok).toBe(true);
		if (!planned.ok || planned.kind !== "Scroll") {
			throw new Error("Expected a single Scroll for short clip");
		}
		expect(planned.part.sentences.map((s) => s.stitchedText)).toEqual([
			"Zum Beispiel z. B. Konrad IV. hatte gar keinen Bock auf seinen Job, und Ludwig IV. das Kind auch nicht.",
			"Während in anderen Ländern die Häuser nach ein paar Jahren zusammenfallen, weil sie aus Pappe, Stroh und Bastelkleber gebaut wurden, stehen in Deutschland noch sehr alte Fachwerkhäuser, denn wenn die Deutschen etwas bauen, dann wird es in der Regel auch wirklich lange halten.",
			"Die stehen seit 1961.",
			"Und am 12. Mai geht es weiter.",
		]);
	});

	test("cuts a long unchaptered video into a multi-part Book at natural pauses with Scene Breaks", () => {
		const cues: RawYoutubeCue[] = [];
		let cursorMs = 0;
		for (let i = 0; i < 240; i += 1) {
			const isBigBreak = i === 120;
			const isSceneBreak = i === 40 || i === 180;
			if (isBigBreak) cursorMs += 15_000;
			else if (isSceneBreak) cursorMs += 8_000;
			else cursorMs += 300;
			const startMs = cursorMs;
			const endMs = startMs + 3_200;
			cursorMs = endMs;
			cues.push({
				startMs,
				endMs,
				text: `Dies ist Satz Nummer ${i + 1} über die deutsche Kultur, Geschichte und den Alltag im Land.`,
			});
		}

		const planned = planYoutubeTranscript({
			videoId: "0XjRRKaMnWI",
			title: "Ein Video über Deutschland",
			channelTitle: "Jules",
			durationMs: cursorMs,
			cues,
		});
		expect(planned.ok).toBe(true);
		if (!planned.ok || planned.kind !== "Book") {
			throw new Error("Expected a multi-part Book for long video");
		}
		expect(planned.title).toBe("Ein Video über Deutschland — Jules");
		expect(planned.parts.length).toBeGreaterThanOrEqual(2);
		expect(planned.totalSentences).toBe(240);
		expect(planned.parts[0]?.title).toContain("Part 1");
		expect(planned.parts.some((part) => part.sceneBreaks.length > 0)).toBe(
			true,
		);
		// Monotonic part time spans.
		for (let i = 1; i < planned.parts.length; i += 1) {
			const prev = planned.parts[i - 1];
			const cur = planned.parts[i];
			expect(cur && prev && cur.partStartMs >= prev.partEndMs).toBe(true);
		}
	});

	test("uses explicit YouTube chapters when provided", () => {
		const cues: RawYoutubeCue[] = [
			{ startMs: 0, endMs: 4_000, text: "Willkommen zum Video." },
			{ startMs: 4_200, endMs: 8_000, text: "Zuerst die Geschichte." },
			{ startMs: 60_000, endMs: 65_000, text: "Jetzt kommt das Essen." },
			{
				startMs: 65_500,
				endMs: 70_000,
				text: "Brot und Käse sind wichtig.",
			},
		];
		const planned = planYoutubeTranscript({
			videoId: "0XjRRKaMnWI",
			title: "Deutschland",
			chapters: [
				{ title: "Geschichte", startMs: 0 },
				{ title: "Essen", startMs: 60_000 },
			],
			cues,
		});
		expect(planned.ok).toBe(true);
		if (!planned.ok || planned.kind !== "Book") {
			throw new Error("Expected chaptered Book");
		}
		expect(planned.parts.map((p) => p.title)).toEqual([
			"Geschichte",
			"Essen",
		]);
	});
});

let restoreFetch: (() => void) | undefined;
afterEach(() => {
	restoreFetch?.();
	restoreFetch = undefined;
});

function mockYoutubeNetwork(options: {
	readonly videoId: string;
	readonly title: string;
	readonly author: string;
	readonly lengthSeconds: number;
	readonly tracks: ReadonlyArray<{
		readonly languageCode: string;
		readonly kind?: string;
		readonly label: string;
		readonly cues: readonly RawYoutubeCue[];
	}>;
	readonly chapters?: ReadonlyArray<{
		readonly title: string;
		readonly startMs: number;
	}>;
}) {
	const previousFetch = globalThis.fetch;
	const calls: string[] = [];
	const chapterJson = (options.chapters ?? [])
		.map(
			(ch) =>
				`{"chapterRenderer":{"title":{"simpleText":${JSON.stringify(ch.title)}},"timeRangeStartMillis":${ch.startMs}}}`,
		)
		.join(",");
	const watchHtml = `<html><script>var x = {"INNERTUBE_API_KEY":"fake-key","visitorData":"fake-visitor"}; ${chapterJson}</script></html>`;

	const trackByUrl = new Map<string, readonly RawYoutubeCue[]>();
	const captionTracks = options.tracks.map((track, index) => {
		const baseUrl = `https://www.youtube.com/api/timedtext?v=${options.videoId}&lang=${track.languageCode}&idx=${index}`;
		trackByUrl.set(baseUrl, track.cues);
		return {
			baseUrl,
			languageCode: track.languageCode,
			...(track.kind ? { kind: track.kind } : {}),
			name: { simpleText: track.label },
		};
	});

	const fetchMock = (async (input: string | URL | Request) => {
		const href =
			typeof input === "string"
				? input
				: input instanceof URL
					? input.toString()
					: input.url;
		calls.push(href);
		if (href.startsWith("https://www.youtube.com/watch?v=")) {
			return new Response(watchHtml, { status: 200 });
		}
		if (href.startsWith("https://www.youtube.com/youtubei/v1/player")) {
			return new Response(
				JSON.stringify({
					playabilityStatus: { status: "OK" },
					videoDetails: {
						videoId: options.videoId,
						title: options.title,
						author: options.author,
						lengthSeconds: String(options.lengthSeconds),
					},
					captions: {
						playerCaptionsTracklistRenderer: { captionTracks },
					},
				}),
				{ status: 200 },
			);
		}
		for (const [baseUrl, cues] of trackByUrl) {
			if (href.startsWith(baseUrl)) {
				return new Response(
					JSON.stringify({
						events: cues.map((cue) => ({
							tStartMs: cue.startMs,
							dDurationMs: cue.endMs - cue.startMs,
							segs: [{ utf8: cue.text }],
						})),
					}),
					{ status: 200 },
				);
			}
		}
		return new Response("not found", { status: 404 });
	}) as typeof fetch;

	globalThis.fetch = fetchMock;
	restoreFetch = () => {
		globalThis.fetch = previousFetch;
	};
	return { fetchMock, calls };
}

describe("fetchYoutubeTranscript and Convex intake", () => {
	test("prefers manual captions over ASR and guides language switches", async () => {
		const { fetchMock } = mockYoutubeNetwork({
			videoId: "0XjRRKaMnWI",
			title: "Ein Video über Deutschland",
			author: "Jules",
			lengthSeconds: 120,
			tracks: [
				{
					languageCode: "de",
					kind: "asr",
					label: "Deutsch (auto)",
					cues: [{ startMs: 0, endMs: 2000, text: "auto text" }],
				},
				{
					languageCode: "de",
					label: "Deutsch",
					cues: [
						{
							startMs: 0,
							endMs: 2000,
							text: "Manuelle Untertitel.",
						},
					],
				},
			],
		});

		const de = await fetchYoutubeTranscript("0XjRRKaMnWI", "de", {
			fetch: fetchMock,
		});
		expect(de.ok).toBe(true);
		if (de.ok) {
			expect(de.isAutoGenerated).toBe(false);
			expect(de.captionTrack).toBe("Deutsch");
			expect(de.cues[0]?.text).toBe("Manuelle Untertitel.");
		}

		const nl = await fetchYoutubeTranscript("0XjRRKaMnWI", "nl", {
			fetch: fetchMock,
		});
		expect(nl.ok).toBe(false);
		if (!nl.ok) {
			expect(nl.message).toContain("German captions are available");
		}
	});

	test("submitLink imports a chaptered YouTube video as a synced Book Section with Codex, siblingParts, and dedupe", async () => {
		const { calls } = mockYoutubeNetwork({
			videoId: "0XjRRKaMnWI",
			title: "Ein Video über Deutschland",
			author: "Jules",
			lengthSeconds: 1800,
			chapters: [
				{ title: "Einleitung", startMs: 0 },
				{ title: "Deutsche Kultur", startMs: 600_000 },
			],
			tracks: [
				{
					languageCode: "de",
					label: "Deutsch",
					cues: [
						{
							startMs: 0,
							endMs: 3_000,
							text: "Es war einmal vor langer Zeit.",
						},
						{
							startMs: 3_500,
							endMs: 7_000,
							text: "Die Deutschen lieben Brot und Regeln.",
						},
						{
							startMs: 600_000,
							endMs: 605_000,
							text: "Was ist eigentlich deutsche Kultur?",
						},
						{
							startMs: 605_500,
							endMs: 610_000,
							text: "Sie besteht aus vielen kleinen Puzzleteilen.",
						},
					],
				},
			],
		});

		const t = createTestConvex();
		const first = await t.action(api.orchestration.submitLink, {
			link: "https://www.youtube.com/watch?v=0XjRRKaMnWI",
			visitorId: "visitor-1",
			language: "de",
		});
		expect(first.status).toBe("Accepted");
		if (first.status !== "Accepted" || !("sectionId" in first)) {
			throw new Error(
				`Expected Book Section result, got ${JSON.stringify(first)}`,
			);
		}
		expect(first.title).toBe("Ein Video über Deutschland — Jules");
		expect(first.partCount).toBe(2);

		// Library lists the video book Section with YouTube metadata.
		const library = await t.query(api.library.list, {
			visitorId: "visitor-1",
		});
		expect(library).toHaveLength(1);
		expect(library[0]).toMatchObject({
			kind: "Section",
			title: "Ein Video über Deutschland — Jules",
			mediaKind: "youtube",
			scrollCount: 2,
		});

		// Codex lists both chapters with excerpts and time ranges.
		const codex = await t.query(api.library.codex, {
			sectionId: first.sectionId,
			visitorId: "visitor-1",
		});
		expect(codex?.media?.videoId).toBe("0XjRRKaMnWI");
		expect(codex?.entries.map((e) => e.title)).toEqual([
			"Einleitung",
			"Deutsche Kultur",
		]);
		const firstEntry = codex?.entries[0];
		expect(firstEntry?.kind === "Scroll" && firstEntry.excerpt).toContain(
			"Es war einmal",
		);

		// Opening Part 1 returns media, pageTimeSpans, and siblingParts for cross-chapter sync.
		const part1View = await t.query(api.scrollViews.get, {
			scrollId: first.firstScrollId,
			visitorId: "visitor-1",
		});
		expect(part1View?.media).toMatchObject({
			kind: "youtube",
			videoId: "0XjRRKaMnWI",
			partStartMs: 0,
			partEndMs: 7_000,
		});
		expect(part1View?.siblingParts).toHaveLength(2);
		expect(part1View?.pageTimeSpans).toEqual([
			{ start: 0, end: 2, startMs: 0, endMs: 7_000 },
		]);

		// Re-submitting the same video deduplicates without hitting YouTube again.
		const callCountBeforeDedupe = calls.length;
		const second = await t.action(api.orchestration.submitLink, {
			link: "https://youtu.be/0XjRRKaMnWI",
			visitorId: "visitor-2",
			language: "de",
		});
		expect(second).toEqual(first);
		expect(calls.length).toBe(callCountBeforeDedupe);
	});

	test("submitYoutubeTranscript supports short Scroll clips and deduplicates", async () => {
		const t = createTestConvex();
		const res = await t.mutation(
			api.youtubeIntake.submitYoutubeTranscript,
			{
				visitorId: "visitor-1",
				videoId: "dQw4w9WgXcQ",
				title: "Kurzer Clip",
				channelTitle: "Testkanal",
				language: "de",
				autoStartFirstFolio: false,
				cues: [
					{ startMs: 0, endMs: 2_000, text: "Guten Tag aus Berlin." },
					{
						startMs: 2_500,
						endMs: 5_000,
						text: "Das Wetter ist heute wunderbar sonnig.",
					},
				],
			},
		);
		expect(res.status).toBe("Accepted");
		if (res.status !== "Accepted" || res.kind !== "Scroll") {
			throw new Error(
				`Expected Scroll result, got ${JSON.stringify(res)}`,
			);
		}
		expect(res.deduplicated).toBe(false);

		const dup = await t.mutation(
			api.youtubeIntake.submitYoutubeTranscript,
			{
				visitorId: "visitor-1",
				videoId: "dQw4w9WgXcQ",
				title: "Kurzer Clip",
				language: "de",
				autoStartFirstFolio: false,
				cues: [
					{ startMs: 0, endMs: 2_000, text: "Guten Tag aus Berlin." },
				],
			},
		);
		expect(dup).toMatchObject({
			status: "Accepted",
			kind: "Scroll",
			scrollId: res.scrollId,
			deduplicated: true,
		});
	});
});
