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
	youglishLookup,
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

	test("prefers Reading displayForm for homograph TTS and produces distinct cache keys (#1393)", () => {
		const hebrewNoun = {
			language: "he",
			family: "Lexeme",
			kind: "NOUN",
			coreFeatures: { gender: "Masc" },
		};
		const bookSpoken = spokenCitationFor(hebrewNoun, "ספר", "סֵפֶר");
		const barberSpoken = spokenCitationFor(hebrewNoun, "ספר", "סַפָּר");
		expect(bookSpoken).toBe("סֵפֶר");
		expect(barberSpoken).toBe("סַפָּר");
		expect(ttsCacheKey("he", "citation", bookSpoken)).not.toBe(
			ttsCacheKey("he", "citation", barberSpoken),
		);
		expect(spokenCitationFor(hebrewNoun, "ספר", null)).toBe("ספר");
	});

	test("autoSpokenCitationForNote passes Reading displayForm into speak-on-click TTS (#1393)", async () => {
		const { autoSpokenCitationForNote } = await import(
			"../src/views/unit-reading-note-view"
		);
		const bookNote = {
			reading: {
				lemma: {
					language: "he",
					family: "Lexeme",
					kind: "NOUN",
					canonicalForm: "ספר",
					coreFeatures: {},
				},
				emojiDescription: "📖",
			},
			knowledge: {
				displayForm: "סֵפֶר",
				valency: [],
			},
		};
		const barberNote = {
			...bookNote,
			knowledge: {
				displayForm: "סַפָּר",
				valency: [],
			},
		};
		expect(autoSpokenCitationForNote(bookNote)).toEqual({
			language: "he",
			text: "סֵפֶר",
		});
		expect(autoSpokenCitationForNote(barberNote)).toEqual({
			language: "he",
			text: "סַפָּר",
		});
		expect(
			autoSpokenCitationForNote({
				...bookNote,
				knowledge: { valency: [] },
			}),
		).toEqual({
			language: "he",
			text: "ספר",
		});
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
		expect(youglishLookup("(sich) vor|stellen", "de")).toEqual({
			query: "vorstellen",
			languageName: "german",
		});
		expect(youglishLookup("het huis", "nl")).toEqual({
			query: "huis",
			languageName: "dutch",
		});
		expect(youglishLookup("שלום", "he")).toEqual({
			query: "שלום",
			languageName: "hebrew",
		});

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
		replaceTtsSynthesizer(async (request) => {
			requests.push(request);
			return { bytes: FAKE_MP3_BYTES, mimeType: "audio/mpeg" };
		});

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

		// Remove test synthesizer AND clear OPENAI_API_KEY: cache hit must still succeed.
		resetTtsSynthesizer();
		const savedKey = process.env.OPENAI_API_KEY;
		delete process.env.OPENAI_API_KEY;
		try {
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
		} finally {
			if (savedKey !== undefined) {
				process.env.OPENAI_API_KEY = savedKey;
			}
		}
		expect(requests).toHaveLength(1);
	});

	test("rejects cache misses when OPENAI_API_KEY is unset without burning rate-limit tokens", async () => {
		const t = createTestConvex();
		resetTtsSynthesizer();
		const savedKey = process.env.OPENAI_API_KEY;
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
					message: expect.stringContaining("OpenAI API key"),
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
			if (savedKey !== undefined) {
				process.env.OPENAI_API_KEY = savedKey;
			}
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

	test("resetAllData deletes cached ttsAudio rows and their stored audio blobs", async () => {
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

		await t.action(internal.dataReset.resetAllData, {});

		await t.run(async (ctx) => {
			expect(await ctx.db.query("ttsAudio").collect()).toEqual([]);
			expect(await ctx.storage.get(storedRow.storageId)).toBeNull();
		});
	});
});
