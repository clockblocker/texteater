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
import { ttsScopeValidator } from "./model/tables/tts";

const GOOGLE_CLOUD_TTS_URL =
	"https://texttospeech.googleapis.com/v1/text:synthesize";
const OPENAI_SPEECH_URL = "https://api.openai.com/v1/audio/speech";
const OPENAI_TTS_MODEL = "gpt-4o-mini-tts";
const OPENAI_TTS_VOICE = "coral";
const GOOGLE_WAVENET_MODEL = "google-cloud-wavenet";
const GOOGLE_CHIRP3_MODEL = "google-cloud-chirp3-hd";
const DEFAULT_MIME_TYPE = "audio/mpeg";
const TTS_REQUEST_TIMEOUT_MS = 20_000;

const MAX_TEXT_LENGTH: Readonly<Record<TtsScope, number>> = {
	citation: 160,
	sentence: 800,
};

const NOT_CONFIGURED_MESSAGE =
	"Audio pronunciation is unavailable because neither GOOGLE_CLOUD_TTS_API_KEY nor OPENAI_API_KEY is configured.";

type GoogleVoiceSpec = {
	readonly languageCode: string;
	readonly voice: string;
	readonly model: string;
};

/**
 * Hybrid Google Cloud Text-to-Speech voices:
 * - Single-word citations use WaveNet (4M chars/mo free, $4/1M after, fast).
 * - Full sentences use Chirp 3 HD (1M chars/mo free, natural prosody).
 */
const GOOGLE_VOICES: Readonly<
	Record<TtsLanguage, Readonly<Record<TtsScope, GoogleVoiceSpec>>>
> = {
	de: {
		citation: {
			languageCode: "de-DE",
			voice: "de-DE-Wavenet-G",
			model: GOOGLE_WAVENET_MODEL,
		},
		sentence: {
			languageCode: "de-DE",
			voice: "de-DE-Chirp3-HD-Aoede",
			model: GOOGLE_CHIRP3_MODEL,
		},
	},
	nl: {
		citation: {
			languageCode: "nl-NL",
			voice: "nl-NL-Wavenet-F",
			model: GOOGLE_WAVENET_MODEL,
		},
		sentence: {
			languageCode: "nl-NL",
			voice: "nl-NL-Chirp3-HD-Aoede",
			model: GOOGLE_CHIRP3_MODEL,
		},
	},
	he: {
		citation: {
			languageCode: "he-IL",
			voice: "he-IL-Wavenet-C",
			model: GOOGLE_WAVENET_MODEL,
		},
		sentence: {
			languageCode: "he-IL",
			voice: "he-IL-Chirp3-HD-Aoede",
			model: GOOGLE_CHIRP3_MODEL,
		},
	},
};

const OPENAI_TTS_INSTRUCTIONS: Readonly<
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

export type TtsProvider = "google" | "openai";

export type TtsSynthesisRequest = {
	readonly provider: TtsProvider;
	readonly language: TtsLanguage;
	readonly scope: TtsScope;
	readonly spokenText: string;
	readonly voice: string;
	readonly model: string;
	readonly languageCode?: string;
	readonly instructions?: string;
};

type TtsSynthesisResponse = {
	readonly bytes: Uint8Array;
	readonly mimeType: string;
};

type TtsSynthesizer = (
	request: TtsSynthesisRequest,
) => Promise<TtsSynthesisResponse>;

let customSynthesizer: TtsSynthesizer | null = null;

/** Replaces the TTS provider call for offline tests; returns a restore callback. */
export function replaceTtsSynthesizer(synthesizer: TtsSynthesizer): () => void {
	const previous = customSynthesizer;
	customSynthesizer = synthesizer;
	return () => {
		customSynthesizer = previous;
	};
}

/** Restores the default TTS synthesizer. */
export function resetTtsSynthesizer(): void {
	customSynthesizer = null;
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

function buildSynthesisRequest(
	provider: TtsProvider,
	language: TtsLanguage,
	scope: TtsScope,
	spokenText: string,
): TtsSynthesisRequest {
	if (provider === "google") {
		const spec = GOOGLE_VOICES[language][scope];
		return {
			provider,
			language,
			scope,
			spokenText,
			languageCode: spec.languageCode,
			voice: spec.voice,
			model: spec.model,
		};
	}
	return {
		provider,
		language,
		scope,
		spokenText,
		voice: OPENAI_TTS_VOICE,
		model: OPENAI_TTS_MODEL,
		instructions: OPENAI_TTS_INSTRUCTIONS[language][scope],
	};
}

function decodeBase64Audio(audioContent: string): Uint8Array {
	const normalized = audioContent.replace(/\s+/g, "");
	if (normalized.length === 0) {
		throw new Error("Google Cloud TTS returned an empty audio payload.");
	}
	const binary = atob(normalized);
	const bytes = new Uint8Array(binary.length);
	for (let index = 0; index < binary.length; index += 1) {
		bytes[index] = binary.charCodeAt(index);
	}
	return bytes;
}

async function synthesizeWithGoogleCloud(
	request: TtsSynthesisRequest,
	apiKey: string,
): Promise<TtsSynthesisResponse> {
	const response = await fetch(GOOGLE_CLOUD_TTS_URL, {
		method: "POST",
		headers: {
			"X-Goog-Api-Key": apiKey,
			"Content-Type": "application/json; charset=utf-8",
		},
		body: JSON.stringify({
			input: { text: request.spokenText },
			voice: {
				languageCode:
					request.languageCode ??
					GOOGLE_VOICES[request.language][request.scope].languageCode,
				name: request.voice,
			},
			audioConfig: {
				audioEncoding: "MP3",
			},
		}),
		signal: AbortSignal.timeout(TTS_REQUEST_TIMEOUT_MS),
	});
	if (!response.ok) {
		const detail = await response.text().catch(() => "");
		throw new Error(
			`Google Cloud TTS request failed (${response.status})${detail ? `: ${detail.slice(0, 200)}` : ""}`,
		);
	}
	const payload = (await response.json()) as { audioContent?: unknown };
	if (typeof payload.audioContent !== "string") {
		throw new Error("Google Cloud TTS response missed audioContent.");
	}
	return {
		bytes: decodeBase64Audio(payload.audioContent),
		mimeType: DEFAULT_MIME_TYPE,
	};
}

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

function validateSynthesizeArgs(args: {
	readonly visitorId: string;
	readonly language: string;
	readonly scope: TtsScope;
	readonly text: string;
}):
	| {
			readonly ok: true;
			readonly language: TtsLanguage;
			readonly spokenText: string;
	  }
	| { readonly ok: false; readonly message: string } {
	if (
		args.visitorId.trim().length === 0 ||
		args.visitorId.length > MAX_IDENTIFIER_LENGTH
	) {
		return {
			ok: false,
			message: "A valid visitor identifier is required.",
		};
	}

	if (!isTtsLanguage(args.language)) {
		return {
			ok: false,
			message: `Audio pronunciation is not supported for language "${args.language}".`,
		};
	}

	const spokenText = normalizeTtsText(args.text);
	if (spokenText.length === 0) {
		return { ok: false, message: "Text to pronounce must not be empty." };
	}

	const maxLength = MAX_TEXT_LENGTH[args.scope];
	if (spokenText.length > maxLength) {
		return {
			ok: false,
			message: `Text is too long for ${args.scope} audio (maximum ${maxLength} characters).`,
		};
	}

	return { ok: true, language: args.language, spokenText };
}

function resolveSynthesizer(): {
	readonly provider: TtsProvider;
	readonly synthesizer: TtsSynthesizer;
} | null {
	const googleApiKey = env.GOOGLE_CLOUD_TTS_API_KEY?.trim();
	const openaiApiKey = env.OPENAI_API_KEY?.trim();
	if (customSynthesizer) {
		return {
			provider: googleApiKey ? "google" : "openai",
			synthesizer: customSynthesizer,
		};
	}
	if (googleApiKey) {
		return {
			provider: "google",
			synthesizer: (ttsRequest) =>
				synthesizeWithGoogleCloud(ttsRequest, googleApiKey),
		};
	}
	if (openaiApiKey) {
		return {
			provider: "openai",
			synthesizer: (ttsRequest) =>
				synthesizeWithOpenAI(ttsRequest, openaiApiKey),
		};
	}
	return null;
}

/**
 * Returns a signed URL for spoken citation or sentence audio, serving shared
 * cached audio immediately without consuming rate limit or requiring an API
 * key. On cache miss, prefers Google Cloud Text-to-Speech (WaveNet for
 * citations, Chirp 3 HD for sentences) when `GOOGLE_CLOUD_TTS_API_KEY` is set
 * and falls back to OpenAI `gpt-4o-mini-tts` when `OPENAI_API_KEY` is set.
 */
export const synthesize = action({
	args: {
		visitorId: v.string(),
		language: v.string(),
		scope: ttsScopeValidator,
		text: v.string(),
	},
	returns: synthesizeResultValidator,
	handler: async (ctx, args): Promise<SynthesizeResult> => {
		const validated = validateSynthesizeArgs(args);
		if (!validated.ok) {
			return { kind: "Rejected", message: validated.message };
		}
		const { language, spokenText } = validated;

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

		const resolved = resolveSynthesizer();
		if (!resolved) {
			return { kind: "Rejected", message: NOT_CONFIGURED_MESSAGE };
		}

		const limit = await ctx.runMutation(
			internal.rateLimits.consumeTtsSynthesis,
			{ visitorId: args.visitorId },
		);
		if (!limit.ok) {
			return { kind: "Rejected", message: limit.message };
		}

		const request = buildSynthesisRequest(
			resolved.provider,
			language,
			args.scope,
			spokenText,
		);

		let synthesized: TtsSynthesisResponse;
		try {
			synthesized = await resolved.synthesizer(request);
		} catch (cause) {
			console.warn(`TTS synthesis failed: ${messageOf(cause)}`);
			return {
				kind: "Rejected",
				message:
					"Audio pronunciation could not be generated right now.",
			};
		}

		if (synthesized.bytes.byteLength === 0) {
			return {
				kind: "Rejected",
				message:
					"Audio pronunciation could not be generated right now.",
			};
		}

		const mimeType = synthesized.mimeType || DEFAULT_MIME_TYPE;
		let storageId: Id<"_storage"> | null = null;
		try {
			const blob = new Blob([Uint8Array.from(synthesized.bytes)], {
				type: mimeType,
			});
			storageId = await ctx.storage.store(blob);
			const stored = await ctx.runMutation(internal.tts.storeCached, {
				cacheKey,
				language,
				scope: args.scope,
				spokenText,
				voice: request.voice,
				model: request.model,
				storageId,
				mimeType,
			});
			return {
				kind: "Ready",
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
				kind: "Rejected",
				message: "Audio pronunciation could not be saved right now.",
			};
		}
	},
});
