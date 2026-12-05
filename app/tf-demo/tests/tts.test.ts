import { afterEach, describe, expect, test } from "bun:test";
import { api, internal } from "../convex/_generated/api";
import { RATE_LIMITS } from "../convex/rateLimits";
import {
	replaceTtsSynthesizer,
	resetTtsSynthesizer,
	type TtsSynthesisRequest,
} from "../convex/ttsActions";
import {
	isTtsLanguage,
	spokenCitationFor,
	ttsCacheKey,
	youglishHref,
	youglishLabel,
} from "../shared/spoken-citation";
import { parseSpeakOnClick } from "../src/lib/audio-preferences-atoms";
import { createTestConvex } from "./support/convex";

const FAKE_MP3_BYTES = new Uint8Array([0x49, 0x44, 0x33, 0x03, 0x00, 0x00]);

afterEach(() => {
	resetTtsSynthesizer();
});

describe("spokenCitationFor", () => {
	test("strips separable-prefix bars and unwraps optional reflexive parens", () => {
		expect(
			spokenCitationFor(
				{
					language: "de",
					family: "Lexeme",
					kind: "VERB",
					coreFeatures: { hasSepPrefix: "auf" },
				},
				"auf|passen",
			),
		).toBe("aufpassen");

		expect(
			spokenCitationFor(
				{
					language: "de",
					family: "Lexeme",
					kind: "VERB",
					coreFeatures: {},
				},
				"(sich) erinnern",
			),
		).toBe("sich erinnern");

		expect(
			spokenCitationFor(
				{
					language: "de",
					family: "Lexeme",
					kind: "VERB",
					coreFeatures: { hasSepPrefix: "vor" },
				},
				"(sich) vor|stellen",
			),
		).toBe("sich vorstellen");

		expect(
			spokenCitationFor(
				{
					language: "nl",
					family: "Lexeme",
					kind: "VERB",
					coreFeatures: { hasSepPrefix: "op" },
				},
				"op|bellen",
			),
		).toBe("opbellen");

		expect(
			spokenCitationFor(
				{
					language: "nl",
					family: "Lexeme",
					kind: "VERB",
					coreFeatures: {},
				},
				"(zich) vervelen",
			),
		).toBe("zich vervelen");
	});

	test("prepends German and Dutch definite articles for single-gender Lexeme/NOUN without double-prepending", () => {
		expect(
			spokenCitationFor(
				{
					language: "de",
					family: "Lexeme",
					kind: "NOUN",
					coreFeatures: { gender: "Masc" },
				},
				"Baum",
			),
		).toBe("der Baum");

		expect(
			spokenCitationFor(
				{
					language: "de",
					family: "Lexeme",
					kind: "NOUN",
					coreFeatures: { gender: "Fem" },
				},
				"Bank",
			),
		).toBe("die Bank");

		expect(
			spokenCitationFor(
				{
					language: "de",
					family: "Lexeme",
					kind: "NOUN",
					coreFeatures: { gender: "Neut" },
				},
				"Haus",
			),
		).toBe("das Haus");

		// Already has article -> never double-prepend.
		expect(
			spokenCitationFor(
				{
					language: "de",
					family: "Lexeme",
					kind: "NOUN",
					coreFeatures: { gender: "Masc" },
				},
				"der Baum",
			),
		).toBe("der Baum");

		expect(
			spokenCitationFor(
				{
					language: "de",
					family: "Lexeme",
					kind: "NOUN",
					coreFeatures: { gender: "Fem" },
				},
				"Die Bank",
			),
		).toBe("Die Bank");

		// Multi-gender German noun has no single coreGender -> bare citation.
		expect(
			spokenCitationFor(
				{
					language: "de",
					family: "Lexeme",
					kind: "NOUN",
					coreFeatures: { gender: { mixed: ["Masc", "Neut"] } },
				},
				"Balg",
			),
		).toBe("Balg");

		// Dutch nouns: Com -> de, Neut -> het, no double-prepend.
		expect(
			spokenCitationFor(
				{
					language: "nl",
					family: "Lexeme",
					kind: "NOUN",
					coreFeatures: { gender: "Com" },
				},
				"fiets",
			),
		).toBe("de fiets");

		expect(
			spokenCitationFor(
				{
					language: "nl",
					family: "Lexeme",
					kind: "NOUN",
					coreFeatures: { gender: "Neut" },
				},
				"huis",
			),
		).toBe("het huis");

		expect(
			spokenCitationFor(
				{
					language: "nl",
					family: "Lexeme",
					kind: "NOUN",
					coreFeatures: { gender: "Neut" },
				},
				"het huis",
			),
		).toBe("het huis");

		// Non-NOUN kinds and Hebrew nouns never get German/Dutch articles.
		expect(
			spokenCitationFor(
				{
					language: "de",
					family: "Lexeme",
					kind: "PROPN",
					coreFeatures: { gender: "Neut" },
				},
				"Deutschland",
			),
		).toBe("Deutschland");

		expect(
			spokenCitationFor(
				{
					language: "he",
					family: "Lexeme",
					kind: "NOUN",
					coreFeatures: { gender: "Masc" },
				},
				"שלום",
			),
		).toBe("שלום");
	});
});

describe("youglishHref & youglishLabel", () => {
	test("builds YouGlish URLs for de, nl, he while stripping leading articles, reflexives, and prefix bars", () => {
		expect(youglishHref("Dämmerung", "de")).toBe(
			"https://youglish.com/pronounce/D%C3%A4mmerung/german",
		);
		expect(youglishHref("der Aufstieg", "de")).toBe(
			"https://youglish.com/pronounce/Aufstieg/german",
		);
		expect(youglishHref("der/das Balg", "de")).toBe(
			"https://youglish.com/pronounce/Balg/german",
		);
		expect(youglishHref("(sich) vor|stellen", "de")).toBe(
			"https://youglish.com/pronounce/vorstellen/german",
		);
		expect(youglishLabel("sich erinnern", "de")).toBe(
			"Hear erinnern on YouGlish",
		);

		expect(youglishHref("de fiets", "nl")).toBe(
			"https://youglish.com/pronounce/fiets/dutch",
		);
		expect(youglishHref("het huis", "nl")).toBe(
			"https://youglish.com/pronounce/huis/dutch",
		);
		expect(youglishHref("(zich) herinneren", "nl")).toBe(
			"https://youglish.com/pronounce/herinneren/dutch",
		);
		expect(youglishLabel("op|bellen", "nl")).toBe(
			"Hear opbellen on YouGlish",
		);

		expect(youglishHref("שלום", "he")).toBe(
			"https://youglish.com/pronounce/%D7%A9%D7%9C%D7%95%D7%9D/hebrew",
		);
		expect(youglishLabel("שלום", "he")).toBe("Hear שלום on YouGlish");

		expect(isTtsLanguage("de")).toBe(true);
		expect(isTtsLanguage("nl")).toBe(true);
		expect(isTtsLanguage("he")).toBe(true);
		expect(isTtsLanguage("en")).toBe(false);
	});
});

describe("parseSpeakOnClick", () => {
	test("defaults to false unless stored JSON is strictly true", () => {
		expect(parseSpeakOnClick(null)).toBe(false);
		expect(parseSpeakOnClick("false")).toBe(false);
		expect(parseSpeakOnClick("true")).toBe(true);
		expect(parseSpeakOnClick('"true"')).toBe(false);
		expect(parseSpeakOnClick("{bad")).toBe(false);
	});
});

describe("Convex shared TTS cache & synthesis", () => {
	test("synthesizes on cache miss, shares across Visitors, and serves hits without an API key", async () => {
		const t = createTestConvex();
		const requests: TtsSynthesisRequest[] = [];
		const savedGoogleKey = process.env.GOOGLE_CLOUD_TTS_API_KEY;
		const savedOpenaiKey = process.env.OPENAI_API_KEY;
		delete process.env.GOOGLE_CLOUD_TTS_API_KEY;
		delete process.env.OPENAI_API_KEY;
		replaceTtsSynthesizer(async (request) => {
			requests.push(request);
			return { bytes: FAKE_MP3_BYTES, mimeType: "audio/mpeg" };
		});

		try {
			const cacheKey = ttsCacheKey("de", "citation", "der Baum");
			const beforeHit = await t.query(internal.tts.lookupCached, {
				cacheKey,
			});
			expect(beforeHit).toBeNull();

			const first = await t.action(api.ttsActions.synthesize, {
				visitorId: "visitor-1",
				language: "de",
				scope: "citation",
				text: "  der   Baum  ",
			});
			expect(first).toEqual({
				kind: "Ready",
				url: expect.any(String),
				mimeType: "audio/mpeg",
				cached: false,
			});
			expect(requests).toHaveLength(1);
			expect(requests[0]).toMatchObject({
				provider: "openai",
				language: "de",
				scope: "citation",
				spokenText: "der Baum",
				model: "gpt-4o-mini-tts",
				voice: "coral",
			});

			const cachedHit = await t.query(internal.tts.lookupCached, {
				cacheKey,
			});
			expect(cachedHit).toMatchObject({
				url: first.kind === "Ready" ? first.url : "",
				mimeType: "audio/mpeg",
			});

			// Remove test synthesizer with both keys cleared: cache hit must still succeed.
			resetTtsSynthesizer();
			const second = await t.action(api.ttsActions.synthesize, {
				visitorId: "visitor-2",
				language: "de",
				scope: "citation",
				text: "der Baum",
			});
			expect(second).toEqual({
				kind: "Ready",
				url: first.kind === "Ready" ? first.url : "",
				mimeType: "audio/mpeg",
				cached: true,
			});
			expect(requests).toHaveLength(1);
		} finally {
			if (savedGoogleKey !== undefined) {
				process.env.GOOGLE_CLOUD_TTS_API_KEY = savedGoogleKey;
			}
			if (savedOpenaiKey !== undefined) {
				process.env.OPENAI_API_KEY = savedOpenaiKey;
			}
		}
	});

	test("rejects cache misses when neither TTS key is set without burning rate-limit tokens", async () => {
		const t = createTestConvex();
		resetTtsSynthesizer();
		const savedGoogleKey = process.env.GOOGLE_CLOUD_TTS_API_KEY;
		const savedOpenaiKey = process.env.OPENAI_API_KEY;
		delete process.env.GOOGLE_CLOUD_TTS_API_KEY;
		delete process.env.OPENAI_API_KEY;
		try {
			const limit = RATE_LIMITS.ttsSynthesis.rate;
			for (let index = 0; index < limit + 2; index += 1) {
				const result = await t.action(api.ttsActions.synthesize, {
					visitorId: "visitor-unconfigured",
					language: "nl",
					scope: "citation",
					text: `het huis ${index}`,
				});
				expect(result).toEqual({
					kind: "Rejected",
					message: expect.stringContaining(
						"GOOGLE_CLOUD_TTS_API_KEY",
					),
				});
			}

			// Once configured, the visitor still has their full rate-limit budget.
			replaceTtsSynthesizer(async () => ({
				bytes: FAKE_MP3_BYTES,
				mimeType: "audio/mpeg",
			}));
			const firstConfigured = await t.action(api.ttsActions.synthesize, {
				visitorId: "visitor-unconfigured",
				language: "nl",
				scope: "citation",
				text: "het huis",
			});
			expect(firstConfigured).toMatchObject({
				kind: "Ready",
				cached: false,
			});
		} finally {
			if (savedGoogleKey !== undefined) {
				process.env.GOOGLE_CLOUD_TTS_API_KEY = savedGoogleKey;
			}
			if (savedOpenaiKey !== undefined) {
				process.env.OPENAI_API_KEY = savedOpenaiKey;
			}
		}
	});

	test("prefers Google Cloud TTS (WaveNet for citations, Chirp 3 HD for sentences) and falls back to OpenAI when unset", async () => {
		const t = createTestConvex();
		resetTtsSynthesizer();
		const savedGoogleKey = process.env.GOOGLE_CLOUD_TTS_API_KEY;
		const savedOpenaiKey = process.env.OPENAI_API_KEY;
		const savedFetch = globalThis.fetch;
		const calls: Array<{
			url: string;
			headers: Record<string, string>;
			body: Record<string, unknown>;
		}> = [];
		const fakeBase64 = Buffer.from(FAKE_MP3_BYTES).toString("base64");

		globalThis.fetch = (async (input, init) => {
			const url =
				typeof input === "string"
					? input
					: input instanceof URL
						? input.href
						: input.url;
			const headers = Object.fromEntries(
				new Headers(init?.headers).entries(),
			);
			const body = JSON.parse(
				typeof init?.body === "string" ? init.body : "{}",
			) as Record<string, unknown>;
			calls.push({ url, headers, body });
			if (url.includes("texttospeech.googleapis.com")) {
				return new Response(
					JSON.stringify({ audioContent: fakeBase64 }),
					{
						status: 200,
						headers: { "content-type": "application/json" },
					},
				);
			}
			return new Response(FAKE_MP3_BYTES, {
				status: 200,
				headers: { "content-type": "audio/mpeg" },
			});
		}) as typeof fetch;

		try {
			// Both keys set -> Google Cloud TTS wins.
			process.env.GOOGLE_CLOUD_TTS_API_KEY = "goog-test-key";
			process.env.OPENAI_API_KEY = "sk-test-key";

			const citationRes = await t.action(api.ttsActions.synthesize, {
				visitorId: "visitor-google",
				language: "nl",
				scope: "citation",
				text: "de fiets",
			});
			expect(citationRes).toMatchObject({
				kind: "Ready",
				mimeType: "audio/mpeg",
				cached: false,
			});

			const sentenceRes = await t.action(api.ttsActions.synthesize, {
				visitorId: "visitor-google",
				language: "de",
				scope: "sentence",
				text: "Die Sonne scheint heute.",
			});
			expect(sentenceRes).toMatchObject({
				kind: "Ready",
				mimeType: "audio/mpeg",
				cached: false,
			});

			expect(calls).toHaveLength(2);
			expect(calls[0]).toMatchObject({
				url: "https://texttospeech.googleapis.com/v1/text:synthesize",
				headers: { "x-goog-api-key": "goog-test-key" },
				body: {
					input: { text: "de fiets" },
					voice: { languageCode: "nl-NL", name: "nl-NL-Wavenet-F" },
					audioConfig: { audioEncoding: "MP3" },
				},
			});
			expect(calls[1]).toMatchObject({
				url: "https://texttospeech.googleapis.com/v1/text:synthesize",
				headers: { "x-goog-api-key": "goog-test-key" },
				body: {
					input: { text: "Die Sonne scheint heute." },
					voice: {
						languageCode: "de-DE",
						name: "de-DE-Chirp3-HD-Aoede",
					},
					audioConfig: { audioEncoding: "MP3" },
				},
			});

			// Clear Google key -> falls back to OpenAI gpt-4o-mini-tts.
			delete process.env.GOOGLE_CLOUD_TTS_API_KEY;
			const fallbackRes = await t.action(api.ttsActions.synthesize, {
				visitorId: "visitor-google",
				language: "he",
				scope: "citation",
				text: "שלום",
			});
			expect(fallbackRes).toMatchObject({
				kind: "Ready",
				mimeType: "audio/mpeg",
				cached: false,
			});
			expect(calls).toHaveLength(3);
			expect(calls[2]).toMatchObject({
				url: "https://api.openai.com/v1/audio/speech",
				headers: { authorization: "Bearer sk-test-key" },
				body: {
					model: "gpt-4o-mini-tts",
					voice: "coral",
					input: "שלום",
					response_format: "mp3",
				},
			});

			const storedRows = await t.run(async (ctx) => {
				const rows = await ctx.db.query("ttsAudio").collect();
				const firstBlob = rows[0]
					? await ctx.storage.get(rows[0].storageId)
					: null;
				const bytes = firstBlob
					? Array.from(new Uint8Array(await firstBlob.arrayBuffer()))
					: [];
				return {
					meta: rows.map(({ scope, language, voice, model }) => ({
						scope,
						language,
						voice,
						model,
					})),
					bytes,
				};
			});
			expect(storedRows.bytes).toEqual(Array.from(FAKE_MP3_BYTES));
			expect(storedRows.meta).toEqual([
				{
					scope: "citation",
					language: "nl",
					voice: "nl-NL-Wavenet-F",
					model: "google-cloud-wavenet",
				},
				{
					scope: "sentence",
					language: "de",
					voice: "de-DE-Chirp3-HD-Aoede",
					model: "google-cloud-chirp3-hd",
				},
				{
					scope: "citation",
					language: "he",
					voice: "coral",
					model: "gpt-4o-mini-tts",
				},
			]);
		} finally {
			globalThis.fetch = savedFetch;
			if (savedGoogleKey === undefined)
				delete process.env.GOOGLE_CLOUD_TTS_API_KEY;
			else process.env.GOOGLE_CLOUD_TTS_API_KEY = savedGoogleKey;
			if (savedOpenaiKey === undefined) delete process.env.OPENAI_API_KEY;
			else process.env.OPENAI_API_KEY = savedOpenaiKey;
		}
	});

	test("validates visitorId, supported languages, and text length bounds", async () => {
		const t = createTestConvex();
		let calls = 0;
		replaceTtsSynthesizer(async () => {
			calls += 1;
			return { bytes: FAKE_MP3_BYTES, mimeType: "audio/mpeg" };
		});

		expect(
			await t.action(api.ttsActions.synthesize, {
				visitorId: "   ",
				language: "de",
				scope: "citation",
				text: "Baum",
			}),
		).toMatchObject({ kind: "Rejected" });

		expect(
			await t.action(api.ttsActions.synthesize, {
				visitorId: "visitor-1",
				language: "en",
				scope: "citation",
				text: "tree",
			}),
		).toMatchObject({ kind: "Rejected" });

		expect(
			await t.action(api.ttsActions.synthesize, {
				visitorId: "visitor-1",
				language: "de",
				scope: "citation",
				text: "   ",
			}),
		).toMatchObject({ kind: "Rejected" });

		expect(
			await t.action(api.ttsActions.synthesize, {
				visitorId: "visitor-1",
				language: "de",
				scope: "citation",
				text: "a".repeat(161),
			}),
		).toMatchObject({ kind: "Rejected" });

		expect(
			await t.action(api.ttsActions.synthesize, {
				visitorId: "visitor-1",
				language: "de",
				scope: "sentence",
				text: "a".repeat(801),
			}),
		).toMatchObject({ kind: "Rejected" });

		expect(calls).toBe(0);
	});

	test("enforces rate limits on misses while cache hits bypass the rate limiter", async () => {
		const t = createTestConvex();
		let calls = 0;
		replaceTtsSynthesizer(async () => {
			calls += 1;
			return { bytes: FAKE_MP3_BYTES, mimeType: "audio/mpeg" };
		});

		const limit = RATE_LIMITS.ttsSynthesis.rate;
		for (let index = 0; index < limit; index += 1) {
			const res = await t.action(api.ttsActions.synthesize, {
				visitorId: "visitor-1",
				language: "de",
				scope: "citation",
				text: `Wort ${index}`,
			});
			expect(res).toMatchObject({ kind: "Ready", cached: false });
		}
		expect(calls).toBe(limit);

		// Next cache miss is rejected by the per-visitor rate limit.
		const overLimit = await t.action(api.ttsActions.synthesize, {
			visitorId: "visitor-1",
			language: "de",
			scope: "citation",
			text: "Noch ein Wort",
		});
		expect(overLimit).toEqual({
			kind: "Rejected",
			message: expect.stringContaining("try again"),
		});
		expect(calls).toBe(limit);

		// Re-requesting an already-cached item succeeds even while rate-limited.
		const cachedHit = await t.action(api.ttsActions.synthesize, {
			visitorId: "visitor-1",
			language: "de",
			scope: "citation",
			text: "Wort 0",
		});
		expect(cachedHit).toMatchObject({ kind: "Ready", cached: true });
		expect(calls).toBe(limit);

		// Another Visitor has their own bucket.
		const otherVisitor = await t.action(api.ttsActions.synthesize, {
			visitorId: "visitor-2",
			language: "he",
			scope: "sentence",
			text: "שלום עולם.",
		});
		expect(otherVisitor).toMatchObject({ kind: "Ready", cached: false });
		expect(calls).toBe(limit + 1);
	});

	test("deduplicates concurrent storeCached writes by deleting the duplicate blob", async () => {
		const t = createTestConvex();
		const [firstBlobId, secondBlobId] = await t.run(async (ctx) => {
			const first = await ctx.storage.store(
				new Blob([FAKE_MP3_BYTES], { type: "audio/mpeg" }),
			);
			const second = await ctx.storage.store(
				new Blob([FAKE_MP3_BYTES], { type: "audio/mpeg" }),
			);
			return [first, second] as const;
		});

		const cacheKey = ttsCacheKey("de", "citation", "die Bank");
		const firstWrite = await t.mutation(internal.tts.storeCached, {
			cacheKey,
			language: "de",
			scope: "citation",
			spokenText: "die Bank",
			voice: "coral",
			model: "gpt-4o-mini-tts",
			storageId: firstBlobId,
			mimeType: "audio/mpeg",
		});
		expect(firstWrite.deduplicated).toBe(false);

		const secondWrite = await t.mutation(internal.tts.storeCached, {
			cacheKey,
			language: "de",
			scope: "citation",
			spokenText: "die Bank",
			voice: "coral",
			model: "gpt-4o-mini-tts",
			storageId: secondBlobId,
			mimeType: "audio/mpeg",
		});
		expect(secondWrite).toEqual({
			url: firstWrite.url,
			mimeType: "audio/mpeg",
			deduplicated: true,
		});

		await t.run(async (ctx) => {
			const rows = await ctx.db.query("ttsAudio").collect();
			expect(rows).toHaveLength(1);
			expect(rows[0]?.storageId).toBe(firstBlobId);
			expect(await ctx.storage.get(firstBlobId)).not.toBeNull();
			expect(await ctx.storage.get(secondBlobId)).toBeNull();
		});
	});

	test("resetDemoData deletes cached ttsAudio rows and their stored audio blobs", async () => {
		const t = createTestConvex();
		replaceTtsSynthesizer(async () => ({
			bytes: FAKE_MP3_BYTES,
			mimeType: "audio/mpeg",
		}));

		const synthesized = await t.action(api.ttsActions.synthesize, {
			visitorId: "visitor-1",
			language: "de",
			scope: "sentence",
			text: "Die Banken sind geöffnet.",
		});
		expect(synthesized).toMatchObject({ kind: "Ready", cached: false });

		const storedRow = await t.run(async (ctx) => {
			const rows = await ctx.db.query("ttsAudio").collect();
			expect(rows).toHaveLength(1);
			const row = rows[0];
			if (!row) throw new Error("Expected a stored ttsAudio row.");
			expect(await ctx.storage.get(row.storageId)).not.toBeNull();
			return row;
		});

		await t.action(internal.demoReset.resetDemoData, {});

		await t.run(async (ctx) => {
			expect(await ctx.db.query("ttsAudio").collect()).toEqual([]);
			expect(await ctx.storage.get(storedRow.storageId)).toBeNull();
		});
	});
});
