import { messageOf } from "common-utils";
import { type Infer, v } from "convex/values";
import { MAX_IDENTIFIER_LENGTH } from "../server/identifiers";
import {
	isTtsLanguage,
	normalizeTtsText,
	type TtsLanguage,
	type TtsScope,
	ttsCacheKey,
} from "../shared/spoken-citation";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { action, env } from "./_generated/server";
import { requireActionActorId } from "./model/actor";
import { ttsScopeValidator } from "./model/tables/tts";

const OPENAI_SPEECH_URL = "https://api.openai.com/v1/audio/speech";
const TTS_MODEL = "gpt-4o-mini-tts";
const TTS_VOICE = "coral";
const DEFAULT_MIME_TYPE = "audio/mpeg";
const TTS_REQUEST_TIMEOUT_MS = 20_000;

const MAX_TEXT_LENGTH: Readonly<Record<TtsScope, number>> = {
	citation: 160,
	sentence: 800,
};

const NOT_CONFIGURED_MESSAGE =
	"Audio pronunciation is unavailable because no OpenAI API key is configured.";

const TTS_INSTRUCTIONS: Readonly<
	Record<TtsLanguage, Readonly<Record<TtsScope, string>>>
> = {
	de: {
		citation:
			"Pronounce this German dictionary citation clearly at a natural pace.",
		sentence: "Read this German sentence naturally and clearly.",
	},
	nl: {
		citation:
			"Pronounce this Dutch dictionary citation clearly at a natural pace.",
		sentence: "Read this Dutch sentence naturally and clearly.",
	},
	he: {
		citation:
			"Pronounce this Hebrew dictionary citation clearly at a natural pace.",
		sentence: "Read this Hebrew sentence naturally and clearly.",
	},
};

export type TtsSynthesisRequest = {
	readonly language: TtsLanguage;
	readonly scope: TtsScope;
	readonly spokenText: string;
	readonly voice: string;
	readonly model: string;
	readonly instructions: string;
};

type TtsSynthesisResponse = {
	readonly bytes: Uint8Array;
	readonly mimeType: string;
};

type TtsSynthesizer = (
	request: TtsSynthesisRequest,
) => Promise<TtsSynthesisResponse>;

let customSynthesizer: TtsSynthesizer | null = null;
const inFlightSyntheses = new Map<string, Promise<SynthesizeResult>>();

/** Replaces the OpenAI TTS call for offline tests; returns a restore callback. */
export function replaceTtsSynthesizer(synthesizer: TtsSynthesizer): () => void {
	const previous = customSynthesizer;
	customSynthesizer = synthesizer;
	return () => {
		customSynthesizer = previous;
	};
}

/** Restores the default OpenAI TTS synthesizer. */
export function resetTtsSynthesizer(): void {
	customSynthesizer = null;
	inFlightSyntheses.clear();
}

const synthesizeResultValidator = v.union(
	v.object({
		kind: v.literal("Ready"),
		url: v.string(),
		mimeType: v.string(),
		cached: v.boolean(),
	}),
	v.object({
		kind: v.literal("Rejected"),
		message: v.string(),
	}),
);

type SynthesizeResult = Infer<typeof synthesizeResultValidator>;

async function synthesizeWithOpenAI(
	request: TtsSynthesisRequest,
	apiKey: string,
): Promise<TtsSynthesisResponse> {
	const response = await fetch(OPENAI_SPEECH_URL, {
		method: "POST",
		headers: {
			Authorization: `Bearer ${apiKey}`,
			"Content-Type": "application/json",
		},
		body: JSON.stringify({
			model: request.model,
			voice: request.voice,
			input: request.spokenText,
			instructions: request.instructions,
			response_format: "mp3",
		}),
		signal: AbortSignal.timeout(TTS_REQUEST_TIMEOUT_MS),
	});
	if (!response.ok) {
		const detail = await response.text().catch(() => "");
		throw new Error(
			`OpenAI TTS request failed (${response.status})${detail ? `: ${detail.slice(0, 200)}` : ""}`,
		);
	}
	const buffer = await response.arrayBuffer();
	if (buffer.byteLength === 0) {
		throw new Error("OpenAI TTS returned an empty audio payload.");
	}
	const rawContentType = response.headers.get("content-type");
	const mimeType = rawContentType?.startsWith("audio/")
		? rawContentType.split(";")[0]?.trim() || DEFAULT_MIME_TYPE
		: DEFAULT_MIME_TYPE;
	return {
		bytes: new Uint8Array(buffer),
		mimeType,
	};
}

/**
 * Returns a signed URL for spoken citation or sentence audio, serving shared
 * cached audio immediately without consuming rate limit or requiring an API
 * key, and synthesizing via OpenAI on cache miss.
 */
export const synthesize = action({
	args: {
		visitorId: v.optional(v.string()),
		language: v.string(),
		scope: ttsScopeValidator,
		text: v.string(),
	},
	returns: synthesizeResultValidator,
	handler: async (ctx, args): Promise<SynthesizeResult> => {
		let actorId: string;
		try {
			actorId = await requireActionActorId(ctx, args.visitorId);
		} catch (error) {
			if (
				args.visitorId !== undefined &&
				(args.visitorId.trim().length === 0 ||
					args.visitorId.length > MAX_IDENTIFIER_LENGTH)
			) {
				return {
					kind: "Rejected",
					message: "A valid visitor identifier is required.",
				};
			}
			throw error;
		}

		if (!isTtsLanguage(args.language)) {
			return {
				kind: "Rejected",
				message: `Audio pronunciation is not supported for language "${args.language}".`,
			};
		}
		const language = args.language;

		const spokenText = normalizeTtsText(args.text);
		if (spokenText.length === 0) {
			return {
				kind: "Rejected",
				message: "Text to pronounce must not be empty.",
			};
		}

		const maxLength = MAX_TEXT_LENGTH[args.scope];
		if (spokenText.length > maxLength) {
			return {
				kind: "Rejected",
				message: `Text is too long for ${args.scope} audio (maximum ${maxLength} characters).`,
			};
		}

		const cacheKey = ttsCacheKey(language, args.scope, spokenText);
		const cached = await ctx.runQuery(internal.tts.lookupCached, {
			cacheKey,
		});
		if (cached) {
			return {
				kind: "Ready",
				url: cached.url,
				mimeType: cached.mimeType,
				cached: true,
			};
		}

		const pendingBeforeLimit = inFlightSyntheses.get(cacheKey);
		if (pendingBeforeLimit) {
			const result = await pendingBeforeLimit;
			return result.kind === "Ready"
				? { ...result, cached: true }
				: result;
		}

		const apiKey = env.OPENAI_API_KEY?.trim();
		const synthesizer: TtsSynthesizer | null = customSynthesizer
			? customSynthesizer
			: apiKey
				? (ttsRequest) => synthesizeWithOpenAI(ttsRequest, apiKey)
				: null;
		if (!synthesizer) {
			return { kind: "Rejected", message: NOT_CONFIGURED_MESSAGE };
		}

		const limit = await ctx.runMutation(
			internal.rateLimits.consumeTtsSynthesis,
			{ visitorId: actorId },
		);
		if (!limit.ok) {
			return { kind: "Rejected", message: limit.message };
		}

		const pendingAfterLimit = inFlightSyntheses.get(cacheKey);
		if (pendingAfterLimit) {
			const result = await pendingAfterLimit;
			return result.kind === "Ready"
				? { ...result, cached: true }
				: result;
		}

		const request: TtsSynthesisRequest = {
			language,
			scope: args.scope,
			spokenText,
			voice: TTS_VOICE,
			model: TTS_MODEL,
			instructions: TTS_INSTRUCTIONS[language][args.scope],
		};

		const work: Promise<SynthesizeResult> = (async () => {
			let synthesized: TtsSynthesisResponse;
			try {
				synthesized = await synthesizer(request);
			} catch (cause) {
				console.warn(`TTS synthesis failed: ${messageOf(cause)}`);
				return {
					kind: "Rejected" as const,
					message:
						"Audio pronunciation could not be generated right now.",
				};
			}

			if (synthesized.bytes.byteLength === 0) {
				return {
					kind: "Rejected" as const,
					message:
						"Audio pronunciation could not be generated right now.",
				};
			}

			const mimeType = synthesized.mimeType || DEFAULT_MIME_TYPE;
			let storageId: Id<"_storage"> | null = null;
			try {
				const bytes =
					synthesized.bytes.buffer instanceof ArrayBuffer
						? (synthesized.bytes as Uint8Array<ArrayBuffer>)
						: Uint8Array.from(synthesized.bytes);
				const blob = new Blob([bytes], { type: mimeType });
				storageId = await ctx.storage.store(blob);
				const stored = await ctx.runMutation(internal.tts.storeCached, {
					cacheKey,
					language,
					scope: args.scope,
					spokenText,
					voice: TTS_VOICE,
					model: TTS_MODEL,
					storageId,
					mimeType,
				});
				return {
					kind: "Ready" as const,
					url: stored.url,
					mimeType: stored.mimeType,
					cached: false,
				};
			} catch (cause) {
				if (storageId) {
					await ctx.storage.delete(storageId).catch(() => undefined);
				}
				console.warn(`TTS storage failed: ${messageOf(cause)}`);
				return {
					kind: "Rejected" as const,
					message:
						"Audio pronunciation could not be saved right now.",
				};
			}
		})();

		inFlightSyntheses.set(cacheKey, work);
		try {
			return await work;
		} finally {
			inFlightSyntheses.delete(cacheKey);
		}
	},
});
