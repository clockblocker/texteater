import type {
	AuthorGuideExample,
	ExampleSegment,
	ExampleToken,
	GuideExample,
	HighlightRole,
} from "./types.js";

/** Cursive / abjad scripts where sub-word `segments` are CI-banned (ADR 0058). */
const NO_SEGMENT_LANGUAGES = new Set<string>(["ar", "he"]);

/** Languages whose tokens join without spaces (`wordSeparation: "none"`). */
const NO_SPACE_LANGUAGES = new Set<string>(["ja"]);

const MARKER_TO_ROLE: Readonly<Record<string, HighlightRole>> = {
	"==": "trigger",
	"~~": "effect",
	"^^": "contrast",
};

/**
 * Strips Arabic vocalization diacritics (`harakāt` + dagger alif) while
 * preserving hamza carriers (`أ إ آ ؤ ئ`) to auto-derive `plainTarget` at
 * build time (ADR 0058). Never call on Hebrew (which requires explicit *ktiv
 * male* `plainTarget`).
 */
export function stripArabicDiacritics(text: string): string {
	return text.replace(/[\u064B-\u065F\u0670]/gu, "");
}

function normalizePieceText(text: string, language: string): string {
	return language === "ru" ? text.normalize("NFC") : text;
}

function appendChunkPieces(
	pieces: ExampleSegment[],
	chunk: string,
	language: string,
	role: HighlightRole | undefined,
): boolean {
	if (!chunk) return false;
	if (language !== "ja" || !chunk.includes("[")) {
		pieces.push({
			text: normalizePieceText(chunk, language),
			...(role ? { role } : {}),
		});
		return false;
	}
	const rubyRe = /([^\s[\]]+)\[([^\]]+)\]/gu;
	let last = 0;
	let foundRuby = false;
	for (const match of chunk.matchAll(rubyRe)) {
		const start = match.index ?? 0;
		if (start > last) {
			pieces.push({
				text: chunk.slice(last, start),
				...(role ? { role } : {}),
			});
		}
		const base = match[1] ?? "";
		const reading = match[2] ?? "";
		if (base) {
			foundRuby = true;
			pieces.push({
				text: base,
				...(reading ? { reading } : {}),
				...(role ? { role } : {}),
			});
		}
		last = start + match[0].length;
	}
	if (last < chunk.length) {
		pieces.push({
			text: chunk.slice(last),
			...(role ? { role } : {}),
		});
	}
	return foundRuby;
}

function tryWholeWordMatch(
	rawWord: string,
	language: string,
): {
	readonly plain: string;
	readonly wholeRole?: HighlightRole;
} | null {
	const wholeMatch = /^(==|~~|\^\^)([^=~^]+)\1$/u.exec(rawWord);
	const marker = wholeMatch?.[1];
	const inner = wholeMatch?.[2];
	if (
		marker === undefined ||
		inner === undefined ||
		inner.includes("[") ||
		inner.includes("]")
	) {
		return null;
	}
	const role = MARKER_TO_ROLE[marker];
	return {
		plain: normalizePieceText(inner, language),
		...(role ? { wholeRole: role } : {}),
	};
}

/**
 * Parses inline highlight markers (`==...==`, `~~...~~`, `^^...^^`) and
 * optional Japanese kanji furigana (`漢字[かな]`) inside one word token.
 */
function parseInlineSegments(
	rawWord: string,
	language: string,
): {
	readonly plain: string;
	readonly wholeRole?: HighlightRole;
	readonly segments?: readonly ExampleSegment[];
} {
	const whole = tryWholeWordMatch(rawWord, language);
	if (whole) return whole;

	const pieces: ExampleSegment[] = [];
	let index = 0;
	let hasAnyMarkup = false;
	const markerRe = /(==|~~|\^\^)([\s\S]*?)\1/gu;
	for (const match of rawWord.matchAll(markerRe)) {
		const start = match.index ?? 0;
		if (start > index) {
			hasAnyMarkup =
				appendChunkPieces(
					pieces,
					rawWord.slice(index, start),
					language,
					undefined,
				) || hasAnyMarkup;
		}
		const marker = match[1];
		const role = marker ? MARKER_TO_ROLE[marker] : undefined;
		hasAnyMarkup = true;
		appendChunkPieces(pieces, match[2] ?? "", language, role);
		index = start + match[0].length;
	}
	if (index < rawWord.length) {
		hasAnyMarkup =
			appendChunkPieces(
				pieces,
				rawWord.slice(index),
				language,
				undefined,
			) || hasAnyMarkup;
	}

	const plain = pieces.map((piece) => piece.text).join("");
	if (!hasAnyMarkup) return { plain };

	const only = pieces[0];
	if (
		pieces.length === 1 &&
		only !== undefined &&
		only.reading === undefined
	) {
		return {
			plain,
			...(only.role ? { wholeRole: only.role } : {}),
		};
	}

	if (NO_SEGMENT_LANGUAGES.has(language)) {
		throw new Error(
			`Sub-word segments are forbidden for script "${language}" (ADR 0058): ${JSON.stringify(rawWord)}`,
		);
	}

	return { plain, segments: pieces };
}

/**
 * Compiles one authored DSL example into a static, script-safe `GuideExample`
 * (ADR 0058). Runs at build/snapshot time; Convex V8 isolates receive pre-parsed
 * JSON tokens and never execute this parser.
 */
export function compileGuideExample(
	language: string,
	example: AuthorGuideExample,
): GuideExample {
	const rawDsl = example.dsl.trim();
	if (rawDsl.length === 0) {
		throw new Error("GuideExample DSL cannot be empty.");
	}
	const rawWords = rawDsl.split(/\s+/u);
	const tokens: ExampleToken[] = rawWords.map((rawWord) => {
		const parsed = parseInlineSegments(rawWord, language);
		const morphHint = example.morphHints?.[parsed.plain];
		const pitch = example.pitches?.[parsed.plain];
		return {
			text: parsed.plain,
			...(parsed.wholeRole ? { role: parsed.wholeRole } : {}),
			...(parsed.segments ? { segments: parsed.segments } : {}),
			...(morphHint ? { morphHint } : {}),
			...(pitch ? { pitch } : {}),
		};
	});

	const joined = tokens
		.map((token) => token.text)
		.join(NO_SPACE_LANGUAGES.has(language) ? "" : " ");

	let plainTarget = example.plainTarget;
	if (language === "ar" && plainTarget === undefined) {
		plainTarget = stripArabicDiacritics(joined);
	}

	return {
		tokens,
		...(plainTarget !== undefined ? { plainTarget } : {}),
		...(example.translit !== undefined
			? { translit: example.translit }
			: {}),
		...(example.literal !== undefined ? { literal: example.literal } : {}),
		gloss: example.gloss,
		...(example.variety !== undefined ? { variety: example.variety } : {}),
		...(example.ungrammatical ? { ungrammatical: true } : {}),
		...(example.contrast
			? { contrast: compileGuideExample(language, example.contrast) }
			: {}),
	};
}
