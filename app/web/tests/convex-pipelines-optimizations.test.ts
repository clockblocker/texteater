import {
	afterEach,
	describe,
	expect,
	jest,
	setSystemTime,
	test,
} from "bun:test";
import { api, internal } from "../convex/_generated/api";
import type { ActionCtx } from "../convex/_generated/server";
import { findBreakdownText } from "../convex/model/breakdownTexts";
import { stripScrollAnalysisGraph } from "../convex/model/scrollAnalysisStripping";
import { replaceAccumulatedKnowledge } from "../convex/model/shadows";
import { STALE_PENDING_MS } from "../convex/pronounExplanations";
import { RATE_LIMITS } from "../convex/rateLimits";
import {
	replaceTtsSynthesizer,
	resetTtsSynthesizer,
} from "../convex/ttsActions";
import { youtubeBookSubmissionKey } from "../convex/youtubeIntake";
import type { StoredUnit } from "../server/storedSegments";
import { actionContext, createTestConvex, submitText } from "./support/convex";
import { insertReading, tableRows } from "./support/post-reset";

const FAKE_MP3 = new Uint8Array([0x49, 0x44, 0x33, 0x03, 0x00, 0x00]);

describe("Convex pipeline optimizations (#1410)", () => {
	afterEach(() => {
		setSystemTime();
		jest.useRealTimers();
		resetTtsSynthesizer();
	});

	test("analysisStripping paginates >256-sentence Scrolls and preserves scrollPayloads", async () => {
		const t = createTestConvex();
		const scrollId = await t.run(async (ctx) => {
			const id = await ctx.db.insert("scrolls", {
				language: "de",
				submissionKey: "long-scroll-270",
				sourceText: "Langer Text.",
			});
			await ctx.db.insert("scrollPayloads", {
				scrollId: id,
				extractedText: { kind: "Scroll", blocks: [] },
			});
			return id;
		});
		const orphan = await insertReading(t, "satz-270");
		await t.run(async (ctx) => {
			for (let position = 0; position < 270; position += 1) {
				const sentenceId = await ctx.db.insert("sentences", {
					segmentedSentenceId: `long-scroll-270#${position}`,
					scrollId,
					position,
					paragraph: 0,
					stitchedText: `Satz ${position}.`,
				});
				await ctx.db.insert("segments", {
					sentenceId,
					index: 0,
					kind: "ResolvableText",
					text: "Satz",
					...(position === 265
						? {
								attestationMembership: {
									attestationId: orphan.attestationId,
									orthography: "Standard" as const,
								},
							}
						: {}),
				});
			}
		});

		const result = await stripScrollAnalysisGraph(
			actionContext(t) as unknown as ActionCtx,
			scrollId,
		);
		expect(result.deletedReadings).toBe(1);
		expect(result.deletedLemmas).toBe(1);
		expect(await tableRows(t, "segments")).toEqual([]);
		expect(await tableRows(t, "sentences")).toHaveLength(270);
		expect(await tableRows(t, "scrollPayloads")).toHaveLength(1);
	});

	test("breakdownTexts beginSync replaces unclicked Breakdown Texts in 1 hop and guards concurrent clicked syncs", async () => {
		jest.useFakeTimers();
		const t = createTestConvex();
		const readingKey = "de:locution:verb:eine-rolle-spielen";
		await t.run(async (ctx) => {
			const lemmaId = await ctx.db.insert("lemmas", {
				lemmaKey: readingKey,
				language: "de",
				family: "Locution",
				kind: "VERB",
				canonicalForm: "eine Rolle spielen",
				foldedCanonicalForm: "eine rolle spielen",
				coreFeatures: {},
			});
			await ctx.db.insert("dictionaryLemmas", { lemmaId });
			const readingId = await ctx.db.insert("readings", {
				readingKey,
				lemmaId,
				emojiDescription: "🎭",
			});
			await ctx.db.insert("readingEntries", {
				readingId,
				record: {
					unitKind: "Reading",
					lemma: {
						unitKind: "Lemma",
						language: "de",
						family: "Locution",
						kind: "VERB",
						canonicalForm: "eine Rolle spielen",
						coreFeatures: {},
					},
					emojiDescription: "🎭",
					knowledge: {},
				},
			});
			await replaceAccumulatedKnowledge(ctx, readingKey, {
				breakdown: {
					constituents: [
						{
							letters: "Rolle",
							target: {
								language: "de",
								family: "Lexeme",
								kind: "NOUN",
								canonicalForm: "Rolle",
							},
						},
					],
				},
			});
		});

		const initial = await t.run((ctx) =>
			findBreakdownText(ctx, readingKey),
		);
		expect(initial).not.toBeNull();
		if (!initial) throw new Error("Expected initial Breakdown Text.");

		// Unclicked Breakdown Text updates in a single beginSync mutation.
		await t.run((ctx) =>
			replaceAccumulatedKnowledge(ctx, readingKey, {
				breakdown: {
					constituents: [
						{
							letters: "spielen",
							target: {
								language: "de",
								family: "Lexeme",
								kind: "VERB",
								canonicalForm: "spielen",
							},
						},
					],
				},
			}),
		);
		const fast = await t.mutation(internal.breakdownTexts.beginSync, {
			ownerReadingKey: readingKey,
		});
		expect(fast).toEqual({ kind: "Done" });
		const replaced = await t.run((ctx) =>
			findBreakdownText(ctx, readingKey),
		);
		expect(replaced?.scrollId).not.toBe(initial.scrollId);
		if (!replaced) throw new Error("Expected replaced Breakdown Text.");

		// Add analysis (attestation) to the Breakdown Text so beginSync claims a run.
		const child = await insertReading(t, "spielen-child");
		await t.run(async (ctx) => {
			const sentence = await ctx.db
				.query("sentences")
				.withIndex("by_scroll_id_and_position", (q) =>
					q.eq("scrollId", replaced.scrollId),
				)
				.first();
			if (!sentence) throw new Error("Expected breakdown sentence.");
			const segment = await ctx.db
				.query("segments")
				.withIndex("by_sentence_id_and_index", (q) =>
					q.eq("sentenceId", sentence._id),
				)
				.first();
			if (!segment) throw new Error("Expected breakdown segment.");
			await ctx.db.patch(segment._id, {
				attestationMembership: {
					attestationId: child.attestationId,
					orthography: "Standard",
				},
			});
		});

		// Change Constituents again so beginSync must strip the clicked Scroll.
		await t.run((ctx) =>
			replaceAccumulatedKnowledge(ctx, readingKey, {
				breakdown: {
					constituents: [
						{
							letters: "eine Rolle",
							target: {
								language: "de",
								family: "Lexeme",
								kind: "NOUN",
								canonicalForm: "Rolle",
							},
						},
					],
				},
			}),
		);

		const claimed = await t.mutation(internal.breakdownTexts.beginSync, {
			ownerReadingKey: readingKey,
		});
		expect(claimed).toEqual({
			kind: "Strip",
			scrollId: replaced.scrollId,
			runNumber: 1,
		});
		// Concurrent beginSync sees null while the run is live.
		expect(
			await t.mutation(internal.breakdownTexts.beginSync, {
				ownerReadingKey: readingKey,
			}),
		).toBeNull();
		// Stale finishSync with wrong runNumber is ignored.
		await t.mutation(internal.breakdownTexts.finishSync, {
			ownerReadingKey: readingKey,
			expectedScrollId: replaced.scrollId,
			runNumber: 99,
		});
		expect(
			(await t.run((ctx) => findBreakdownText(ctx, readingKey)))
				?.scrollId,
		).toBe(replaced.scrollId);
		// Matching runNumber completes the swap after stripping.
		await stripScrollAnalysisGraph(
			actionContext(t) as unknown as ActionCtx,
			replaced.scrollId,
			{ protectedReadingKeys: [readingKey] },
		);
		await t.mutation(internal.breakdownTexts.finishSync, {
			ownerReadingKey: readingKey,
			expectedScrollId: replaced.scrollId,
			runNumber: 1,
		});
		const finalBreakdown = await t.run((ctx) =>
			findBreakdownText(ctx, readingKey),
		);
		expect(finalBreakdown?.scrollId).not.toBe(replaced.scrollId);
	});

	test("scrollPayloads stores new extractedText out-of-line, falls back to legacy inline rows, and cleans up on discard", async () => {
		const t = createTestConvex();
		const extracted = {
			kind: "Scroll",
			blocks: [
				{
					kind: "Paragraph",
					inlines: [{ kind: "Run", text: "Hallo Welt." }],
				},
			],
		};
		const persisted = await t.mutation(
			internal.persistence.persistSubmittedScroll,
			{
				submissionKey: "payload-test-1",
				sourceText: "Hallo Welt.",
				language: "de",
				extractedText: extracted,
				sentences: [
					{
						segmentedSentenceId: "payload-test-1#0",
						position: 0,
						paragraph: 0,
						language: "de",
						stitchedText: "Hallo Welt.",
						segments: [
							{ kind: "ResolvableText", text: "Hallo" },
							{ kind: "Whitespace", text: " " },
							{ kind: "ResolvableText", text: "Welt" },
							{ kind: "Punctuation", text: "." },
						],
						units: [
							{ segments: [0], route: "Unresolved" },
							{ segments: [2], route: "Unresolved" },
						],
					},
				],
			},
		);

		const scrollDoc = await t.run((ctx) => ctx.db.get(persisted.scrollId));
		expect(scrollDoc?.extractedText).toBeUndefined();
		expect(await tableRows(t, "scrollPayloads")).toHaveLength(1);
		expect(
			await t.query(internal.persistence.storedExtractedText, {
				submissionKey: "payload-test-1",
				sourceText: "Hallo Welt.",
				language: "de",
			}),
		).toEqual(extracted);

		// Legacy scroll with inline extractedText and no scrollPayloads row still reads back.
		await t.run((ctx) =>
			ctx.db.insert("scrolls", {
				language: "de",
				submissionKey: "legacy-inline-1",
				sourceText: "Alt.",
				extractedText: extracted,
			}),
		);
		expect(
			await t.query(internal.persistence.storedExtractedText, {
				submissionKey: "legacy-inline-1",
				sourceText: "Alt.",
				language: "de",
			}),
		).toEqual(extracted);

		// textFiles.discardSectionBatch removes scrollPayloads rows alongside scrolls.
		const originalId = await t.run((ctx) =>
			ctx.storage.store(new Blob(["Buch"], { type: "text/plain" })),
		);
		const [sectionId] = await t.mutation(internal.textFiles.writeSections, {
			submissionKey: "book-discard-1",
			originalId,
			language: "de",
			sections: [{ title: "Buch", parent: null, order: 0 }],
		});
		if (!sectionId) throw new Error("Expected sectionId.");
		await t.mutation(internal.textFiles.writeScrolls, {
			language: "de",
			scrolls: [
				{
					sectionId,
					order: 0,
					submissionKey: "book-discard-1#0",
					sourceText: "Kapitel 1.",
					extractedText: extracted,
					sceneBreaks: [],
					sentences: [
						{
							position: 0,
							paragraph: 0,
							stitchedText: "Kapitel 1.",
						},
					],
				},
			],
		});
		expect(await tableRows(t, "scrollPayloads")).toHaveLength(2);
		expect(
			await t.mutation(internal.textFiles.discardSectionBatch, {
				sectionId,
			}),
		).toBe(false);
		expect(await tableRows(t, "scrollPayloads")).toHaveLength(1);
	});

	test("youtubeIntake skips partial books until finalized and enforces textSubmission rate limit", async () => {
		jest.useFakeTimers();
		const t = createTestConvex();
		const videoId = "dQw4w9WgXcQ";
		const bookKey = youtubeBookSubmissionKey("de", videoId);
		const media = { kind: "youtube" as const, videoId };

		// Unfinalized partial book (no submissionKey) must NOT dedupe.
		const sectionId = await t.mutation(
			internal.youtubeIntake.writeYoutubeBookSection,
			{ title: "Teilbuch", language: "de", media },
		);
		await t.mutation(internal.youtubeIntake.writeYoutubeBookScrollBatch, {
			visitorId: "visitor-yt",
			sectionId,
			bookSubmissionKey: bookKey,
			language: "de",
			media,
			autoStartFirstFolio: false,
			parts: [
				{
					order: 0,
					title: "Kapitel 1",
					sourceText: "Hallo Welt.",
					extractedText: { kind: "Scroll", blocks: [] },
					sceneBreaks: [],
					sentences: [
						{
							position: 0,
							paragraph: 0,
							stitchedText: "Hallo Welt.",
							timeSpan: { startMs: 0, endMs: 2_000 },
						},
					],
					partStartMs: 0,
					partEndMs: 2_000,
				},
			],
		});
		expect(
			await t.query(internal.youtubeIntake.findStoredYoutube, {
				visitorId: "visitor-yt",
				language: "de",
				videoId,
			}),
		).toBeNull();

		// Finalizing the last batch publishes submissionKey atomically.
		await t.mutation(internal.youtubeIntake.writeYoutubeBookScrollBatch, {
			visitorId: "visitor-yt",
			sectionId,
			bookSubmissionKey: bookKey,
			language: "de",
			media,
			autoStartFirstFolio: false,
			finalizeSubmissionKey: bookKey,
			parts: [
				{
					order: 1,
					title: "Kapitel 2",
					sourceText: "Bis bald.",
					extractedText: { kind: "Scroll", blocks: [] },
					sceneBreaks: [],
					sentences: [
						{
							position: 0,
							paragraph: 0,
							stitchedText: "Bis bald.",
							timeSpan: { startMs: 2_000, endMs: 4_000 },
						},
					],
					partStartMs: 2_000,
					partEndMs: 4_000,
				},
			],
		});
		const found = await t.query(internal.youtubeIntake.findStoredYoutube, {
			visitorId: "visitor-yt",
			language: "de",
			videoId,
		});
		expect(found?.kind).toBe("Section");

		// submitYoutubeTranscript enforces textSubmission rate limit; duplicates stay free.
		const visitorId = "visitor-yt-limit";
		const maxSubmissions = RATE_LIMITS.textSubmission.rate;
		const cues = [
			{ startMs: 0, endMs: 2_000, text: "Guten Tag aus Berlin." },
			{
				startMs: 2_500,
				endMs: 5_000,
				text: "Das Wetter ist heute wunderbar sonnig.",
			},
		];
		for (let i = 0; i < maxSubmissions; i += 1) {
			const vid = `ytRateLim${String(i).padStart(2, "0")}`;
			const res = await t.mutation(
				api.youtubeIntake.submitYoutubeTranscript,
				{
					visitorId,
					videoId: vid,
					cues,
					autoStartFirstFolio: false,
				},
			);
			expect(res.status).toBe("Accepted");
		}
		// Duplicate of an already stored video still succeeds without burning rate limit.
		const dup = await t.mutation(
			api.youtubeIntake.submitYoutubeTranscript,
			{
				visitorId,
				videoId: "ytRateLim00",
				cues,
				autoStartFirstFolio: false,
			},
		);
		expect(dup.status === "Accepted" && dup.deduplicated).toBe(true);
		// Fresh video past the per-visitor cap is rejected.
		const rejected = await t.mutation(
			api.youtubeIntake.submitYoutubeTranscript,
			{
				visitorId,
				videoId: "ytRateLim99",
				cues,
				autoStartFirstFolio: false,
			},
		);
		expect(rejected.status).toBe("Rejected");
	});

	test("ttsActions.synthesize coalesces concurrent cold calls via in-flight singleflight", async () => {
		const t1 = createTestConvex();
		const t2 = createTestConvex();
		let calls = 0;
		let enteredSynthesis: (() => void) | undefined;
		const entered = new Promise<void>((resolve) => {
			enteredSynthesis = resolve;
		});
		let release: (() => void) | undefined;
		const gate = new Promise<void>((resolve) => {
			release = resolve;
		});
		replaceTtsSynthesizer(async () => {
			calls += 1;
			enteredSynthesis?.();
			await gate;
			return { bytes: FAKE_MP3, mimeType: "audio/mpeg" };
		});

		const p1 = t1.action(api.ttsActions.synthesize, {
			visitorId: "visitor-tts-1",
			language: "de",
			scope: "citation",
			text: "Gleichzeitigkeit",
		});
		await entered;
		const p2 = t2.action(api.ttsActions.synthesize, {
			visitorId: "visitor-tts-2",
			language: "de",
			scope: "citation",
			text: "Gleichzeitigkeit",
		});
		// Flush t2's lookupCached so p2 attaches to p1's in-flight promise before release.
		await t2.run(async () => {});
		release?.();
		const [r1, r2] = await Promise.all([p1, p2]);

		expect(calls).toBe(1);
		expect(r1.kind).toBe("Ready");
		expect(r2.kind).toBe("Ready");
		if (r1.kind === "Ready" && r2.kind === "Ready") {
			expect(r1.url).toBe(r2.url);
			expect(
				[r1.cached, r2.cached].sort((a, b) => Number(a) - Number(b)),
			).toEqual([false, true]);
		}
	});

	test("pronounExplanations.forScroll projects stale Pending rows as Failed", async () => {
		const fixedNow = Date.parse("2026-01-01T12:00:00Z");
		setSystemTime(new Date(fixedNow));
		const t = createTestConvex();
		const route = (kind: string) =>
			({ language: "de", family: "Lexeme", kind }) as StoredUnit["route"];
		const submitted = await submitText(
			t,
			[
				["Er", " ", "lacht", "."],
				["Sie", " ", "lacht", "."],
			],
			{
				units: [
					[
						{ segments: [0], route: route("PRON") },
						{ segments: [2], route: route("VERB") },
					],
					[
						{ segments: [0], route: route("PRON") },
						{ segments: [2], route: route("VERB") },
					],
				],
			},
		);
		const [firstSentence, secondSentence] = submitted.sentenceIds;
		if (!firstSentence || !secondSentence) {
			throw new Error("Expected two sentences.");
		}
		await t.run(async (ctx) => {
			await ctx.db.insert("pronounExplanations", {
				scrollId: submitted.scrollId,
				sentenceId: firstSentence,
				pronounKey: "0",
				pronoun: [0],
				state: {
					kind: "Pending",
					run: 1,
					startedAt: fixedNow - STALE_PENDING_MS - 1_000,
				},
			});
			await ctx.db.insert("pronounExplanations", {
				scrollId: submitted.scrollId,
				sentenceId: secondSentence,
				pronounKey: "0",
				pronoun: [0],
				state: {
					kind: "Pending",
					run: 1,
					startedAt: fixedNow - 1_000,
				},
			});
		});

		const views = await t.query(api.pronounExplanations.forScroll, {
			scrollId: submitted.scrollId,
			visitorId: "visitor-pron",
		});
		const bySentence = new Map(views.map((v) => [v.sentenceId, v.state]));
		expect(bySentence.get(firstSentence)).toBe("Failed");
		expect(bySentence.get(secondSentence)).toBe("Pending");
	});
});
