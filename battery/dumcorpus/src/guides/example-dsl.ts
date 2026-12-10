import type {
	AuthorGuideExample,
	CompiledTargetSpan,
	ExampleSegment,
	ExampleToken,
	GuideExample,
	HighlightRole,
	MorphHint,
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

const GENDER_BRACE_TO_ROLE: Readonly<Record<string, HighlightRole>> = {
	"{m:": "masculine",
	"{f:": "feminine",
	"{n:": "neuter",
	"{c:": "common",
};

const COMBINING_MARK_START_RE = /^\p{Mn}/u;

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

/**
 * Parses an optional inline highlight inside a Japanese furigana reading
 * (`三[さん]本[==ぼ==ん]` -> `{ reading: "ぼん", readingMark: { start: 0, end: 1, role: "trigger" } }`).
 */
function parseRubyReading(rawReading: string): {
	readonly reading: string;
	readonly readingMark?: ExampleSegment["readingMark"];
} {
	const match = /(==|~~|\^\^)([\s\S]*?)\1/u.exec(rawReading);
	if (!match || match.index === undefined) {
		return { reading: rawReading };
	}
	const marker = match[1];
	const inner = match[2] ?? "";
	const role = marker ? MARKER_TO_ROLE[marker] : undefined;
	const prefix = rawReading.slice(0, match.index);
	const suffix = rawReading.slice(match.index + match[0].length);
	const reading = `${prefix}${inner}${suffix}`;
	if (!role || inner.length === 0) {
		return { reading };
	}
	return {
		reading,
		readingMark: {
			start: prefix.length,
			end: prefix.length + inner.length,
			role,
		},
	};
}

function buildRubySegment(
	base: string,
	rawReading: string,
	role: HighlightRole | undefined,
): ExampleSegment {
	const parsed = parseRubyReading(rawReading);
	return {
		text: base,
		...(parsed.reading ? { reading: parsed.reading } : {}),
		...(parsed.readingMark ? { readingMark: parsed.readingMark } : {}),
		...(role ? { role } : {}),
	};
}

/**
 * Splits a Japanese chunk into furigana-annotated segments.
 * Default ruby base matches Han/iteration chars (`[\p{Script=Han}々〆ヶ]+`) so
 * preceding kana (`お水[みず]`) stay plain; an explicit `|` delimiter overrides
 * the base (`お|兄さん[にいさん]`, `食|べ[た]`).
 */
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
	const rubyRe = /(?:\|([^\s|[\]]+)|([\p{Script=Han}々〆ヶ]+))\[([^\]]+)\]/gu;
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
		const base = match[1] ?? match[2] ?? "";
		if (base) {
			foundRuby = true;
			pieces.push(buildRubySegment(base, match[3] ?? "", role));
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
	const genderMatch = /^(\{[mfnc]:)([^{}]*)\}$/u.exec(rawWord);
	if (genderMatch) {
		const prefix = genderMatch[1];
		const inner = genderMatch[2] ?? "";
		if (inner.length === 0) {
			throw new Error(
				`Empty gender highlight in target DSL: ${JSON.stringify(rawWord)}`,
			);
		}
		if (
			!inner.includes("[") &&
			!inner.includes("]") &&
			!inner.includes("==") &&
			!inner.includes("~~") &&
			!inner.includes("^^")
		) {
			const role = prefix ? GENDER_BRACE_TO_ROLE[prefix] : undefined;
			return {
				plain: normalizePieceText(inner, language),
				...(role ? { wholeRole: role } : {}),
			};
		}
		return null;
	}

	const wholeMatch = /^(==|~~|\^\^)([^=~^]+)\1$/u.exec(rawWord);
	const marker = wholeMatch?.[1];
	const inner = wholeMatch?.[2];
	if (
		marker === undefined ||
		inner === undefined ||
		inner.includes("[") ||
		inner.includes("]") ||
		inner.includes("{") ||
		inner.includes("}")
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
 * Finds the matching closing `}` for a gender highlight (`{m:...}`, `{f:...}`,
 * `{n:...}`, `{c:...}`) outside `[...]` furigana brackets in Japanese.
 */
function findClosingBrace(
	rawWord: string,
	fromIndex: number,
	skipBrackets: boolean,
): number {
	let bracketDepth = 0;
	for (let i = fromIndex; i < rawWord.length; i++) {
		const ch = rawWord[i];
		if (skipBrackets) {
			if (ch === "[") {
				bracketDepth++;
				continue;
			}
			if (ch === "]" && bracketDepth > 0) {
				bracketDepth--;
				continue;
			}
		}
		if (bracketDepth === 0) {
			if (ch === "{") {
				throw new Error(
					`Unclosed or nested gender highlight in target DSL: ${JSON.stringify(rawWord)}`,
				);
			}
			if (ch === "}") {
				return i;
			}
		}
	}
	return -1;
}

/**
 * Finds the next outer highlight marker (`==`, `~~`, `^^`) outside `[...]`
 * furigana brackets in Japanese so `readingMark` inside `[==ぼ==ん]` never
 * breaks outer scanning.
 */
function findClosingMarker(
	rawWord: string,
	marker: string,
	fromIndex: number,
	skipBrackets: boolean,
): number {
	let bracketDepth = 0;
	for (let i = fromIndex; i < rawWord.length; i++) {
		const ch = rawWord[i];
		if (skipBrackets) {
			if (ch === "[") {
				bracketDepth++;
				continue;
			}
			if (ch === "]" && bracketDepth > 0) {
				bracketDepth--;
				continue;
			}
		}
		if (bracketDepth === 0 && rawWord.startsWith(marker, i)) {
			return i;
		}
	}
	return -1;
}

function tryMatchHighlightAt(
	rawWord: string,
	cursor: number,
	skipBrackets: boolean,
): {
	readonly text: string;
	readonly role: HighlightRole;
	readonly nextCursor: number;
} | null {
	const genderRole = GENDER_BRACE_TO_ROLE[rawWord.slice(cursor, cursor + 3)];
	if (genderRole !== undefined) {
		const close = findClosingBrace(rawWord, cursor + 3, skipBrackets);
		if (close === -1) {
			throw new Error(
				`Unclosed gender highlight in target DSL: ${JSON.stringify(rawWord)}`,
			);
		}
		const inner = rawWord.slice(cursor + 3, close);
		if (inner.length === 0) {
			throw new Error(
				`Empty gender highlight in target DSL: ${JSON.stringify(rawWord)}`,
			);
		}
		return { text: inner, role: genderRole, nextCursor: close + 1 };
	}

	const two = rawWord.slice(cursor, cursor + 2);
	const role = MARKER_TO_ROLE[two];
	if (role === undefined) return null;
	const close = findClosingMarker(rawWord, two, cursor + 2, skipBrackets);
	if (close === -1) return null;
	return {
		text: rawWord.slice(cursor + 2, close),
		role,
		nextCursor: close + 2,
	};
}

function scanOuterHighlights(
	rawWord: string,
	skipBrackets: boolean,
): readonly { readonly text: string; readonly role?: HighlightRole }[] {
	const chunks: { readonly text: string; readonly role?: HighlightRole }[] =
		[];
	let cursor = 0;
	let plainStart = 0;
	let bracketDepth = 0;
	while (cursor < rawWord.length) {
		const ch = rawWord[cursor];
		if (skipBrackets && ch === "[") {
			bracketDepth++;
			cursor++;
			continue;
		}
		if (skipBrackets && ch === "]" && bracketDepth > 0) {
			bracketDepth--;
			cursor++;
			continue;
		}
		const matched =
			bracketDepth === 0
				? tryMatchHighlightAt(rawWord, cursor, skipBrackets)
				: null;
		if (matched) {
			if (cursor > plainStart) {
				chunks.push({ text: rawWord.slice(plainStart, cursor) });
			}
			chunks.push({ text: matched.text, role: matched.role });
			cursor = matched.nextCursor;
			plainStart = cursor;
			continue;
		}
		cursor++;
	}
	if (plainStart < rawWord.length) {
		chunks.push({ text: rawWord.slice(plainStart) });
	}
	return chunks;
}

/**
 * Parses inline highlight markers (`==...==`, `~~...~~`, `^^...^^`),
 * grammatical gender markers (`{m:...}`, `{f:...}`, `{n:...}`, `{c:...}`),
 * and optional Japanese kanji furigana (`漢字[かな]`, `|任意[かな]`,
 * `本[==ぼ==ん]`) inside one word token.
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
	const chunks = scanOuterHighlights(rawWord, language === "ja");
	let hasAnyMarkup = false;
	for (const chunk of chunks) {
		if (chunk.role !== undefined) {
			hasAnyMarkup = true;
		}
		const foundRuby = appendChunkPieces(
			pieces,
			chunk.text,
			language,
			chunk.role,
		);
		if (foundRuby) {
			hasAnyMarkup = true;
		}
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

	for (const piece of pieces) {
		if (COMBINING_MARK_START_RE.test(piece.text)) {
			throw new Error(
				`Sub-word segment cannot start with a combining mark (${JSON.stringify(piece.text)}) in ${JSON.stringify(rawWord)} (ADR 0060)`,
			);
		}
	}

	return { plain, segments: pieces };
}

/**
 * Gloss-free target-language DSL compiler shared by `GuideExample` and
 * `ReferenceTable` cells / `calloutChips` (ADR 0060). Supports dash/placeholder
 * cells (`—`) without requiring a dummy gloss string.
 */
export function compileTargetTokens(
	language: string,
	dsl: string,
	options?: {
		readonly plain?: string;
		readonly morphHints?: Readonly<Record<string, MorphHint>>;
		readonly pitches?: Readonly<Record<string, string>>;
	},
): CompiledTargetSpan {
	const rawDsl = dsl.trim();
	if (rawDsl.length === 0) {
		throw new Error("Target DSL cannot be empty.");
	}
	const rawWords = rawDsl.split(/\s+/u);
	const tokens: ExampleToken[] = rawWords.map((rawWord) => {
		const parsed = parseInlineSegments(rawWord, language);
		const morphHint = options?.morphHints?.[parsed.plain];
		const pitch = options?.pitches?.[parsed.plain];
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

	let plain = options?.plain;
	if (language === "ar" && plain === undefined) {
		plain = stripArabicDiacritics(joined);
	}

	return {
		tokens,
		...(plain !== undefined ? { plain } : {}),
	};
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
	const compiled = compileTargetTokens(language, example.dsl, {
		...(example.plainTarget !== undefined
			? { plain: example.plainTarget }
			: {}),
		...(example.morphHints !== undefined
			? { morphHints: example.morphHints }
			: {}),
		...(example.pitches !== undefined ? { pitches: example.pitches } : {}),
	});

	return {
		tokens: compiled.tokens,
		...(compiled.plain !== undefined
			? { plainTarget: compiled.plain }
			: {}),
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
