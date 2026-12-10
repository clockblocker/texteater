/**
 * Pure XML inline-markup utilities for `translate.selection`:
 * - `escapeXmlText` / `unescapeXmlText` keep literal `&`, `<`, `>` in source
 *   prose from colliding with `<target>`, `<r id="…">`, `<b>`, and `<i>`.
 * - `parseDecoratedTranslation` parses Luna's output with a fault-tolerant
 *   channel/stack tokenizer so crossed closing tags, unknown tags, or stray
 *   attributes never drop prose or leak raw markup into the UI.
 * - `stripTranslationMarkup` recovers clean plain text for clipboard copy and
 *   non-empty output validation.
 */

export type DecoratedTranslationRun = {
	readonly text: string;
	readonly bold: boolean;
	readonly italic: boolean;
	readonly resolvedIds: readonly string[];
};

const TARGET_OPEN = "<target>";
const TARGET_CLOSE = "</target>";

/** Escapes raw XML syntax characters in prose before wrapping inline tags. */
export function escapeXmlText(text: string): string {
	return text
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;");
}

/** Unescapes standard XML entities back to prose characters. */
export function unescapeXmlText(text: string): string {
	return text
		.replaceAll("&lt;", "<")
		.replaceAll("&gt;", ">")
		.replaceAll("&quot;", '"')
		.replaceAll("&apos;", "'")
		.replaceAll("&#39;", "'")
		.replaceAll("&amp;", "&");
}

/** Whether the `<target>…</target>` span contains learner `<b>` or `<i>` decorations. */
export function hasTargetStyleMarkup(markedPassage: string): boolean {
	const open = markedPassage.indexOf(TARGET_OPEN);
	if (open === -1) return false;
	const close = markedPassage.indexOf(
		TARGET_CLOSE,
		open + TARGET_OPEN.length,
	);
	if (close === -1) return false;
	const inner = markedPassage.slice(open + TARGET_OPEN.length, close);
	return /<(?:b|i|strong|em)\b/i.test(inner);
}

const TAG_TOKEN_PATTERN =
	/<(\/)?([a-zA-Z][a-zA-Z0-9_-]*)((?:\s+[^<>]*)?)\s*(\/)?>/g;
const RESOLVED_ID_ATTR_PATTERN =
	/\bid\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i;

type ParserState = {
	boldDepth: number;
	italicDepth: number;
	readonly resolvedStack: (string | null)[];
};

function sameIds(a: readonly string[], b: readonly string[]): boolean {
	if (a.length !== b.length) return false;
	for (let index = 0; index < a.length; index += 1) {
		if (a[index] !== b[index]) return false;
	}
	return true;
}

function activeResolvedIds(stack: readonly (string | null)[]): string[] {
	const ids: string[] = [];
	for (const entry of stack) {
		if (entry !== null && !ids.includes(entry)) ids.push(entry);
	}
	return ids;
}

function appendDecodedRun(
	runs: DecoratedTranslationRun[],
	raw: string,
	state: ParserState,
): void {
	if (raw.length === 0) return;
	const decoded = unescapeXmlText(raw);
	if (decoded.length === 0) return;
	const bold = state.boldDepth > 0;
	const italic = state.italicDepth > 0;
	const resolvedIds = activeResolvedIds(state.resolvedStack);
	const previous = runs.at(-1);
	if (
		previous &&
		previous.bold === bold &&
		previous.italic === italic &&
		sameIds(previous.resolvedIds, resolvedIds)
	) {
		runs[runs.length - 1] = { ...previous, text: previous.text + decoded };
		return;
	}
	runs.push({ text: decoded, bold, italic, resolvedIds });
}

function extractResolvedId(
	attrs: string,
	validResolvedIds?: ReadonlySet<string>,
): string | null {
	const idMatch = RESOLVED_ID_ATTR_PATTERN.exec(attrs);
	const id = (idMatch?.[1] ?? idMatch?.[2] ?? idMatch?.[3] ?? "").trim();
	if (id.length === 0) return null;
	if (validResolvedIds !== undefined && !validResolvedIds.has(id))
		return null;
	return id;
}

function applyTagToken(
	state: ParserState,
	tagName: string,
	attrs: string,
	isClosing: boolean,
	validResolvedIds?: ReadonlySet<string>,
): void {
	if (tagName === "b" || tagName === "strong") {
		state.boldDepth = isClosing
			? Math.max(0, state.boldDepth - 1)
			: state.boldDepth + 1;
		return;
	}
	if (tagName === "i" || tagName === "em") {
		state.italicDepth = isClosing
			? Math.max(0, state.italicDepth - 1)
			: state.italicDepth + 1;
		return;
	}
	if (tagName !== "r") return;
	if (isClosing) {
		state.resolvedStack.pop();
		return;
	}
	state.resolvedStack.push(extractResolvedId(attrs, validResolvedIds));
}

/**
 * Fault-tolerant single-pass parser for decorated selection translations.
 * Recognizes `<b>`/`<strong>`, `<i>`/`<em>`, and `<r id="…">` (allowing
 * discontinuous and nested `<r>` spans, e.g. two source units collapsing into
 * one target verb). Unknown XML-shaped tags are dropped without losing their
 * inner text; mathematical `<` like `a < b` is preserved verbatim.
 */
export function parseDecoratedTranslation(
	text: string,
	validResolvedIds?: ReadonlySet<string>,
): readonly DecoratedTranslationRun[] {
	if (text.length === 0) return [];

	const runs: DecoratedTranslationRun[] = [];
	const state: ParserState = {
		boldDepth: 0,
		italicDepth: 0,
		resolvedStack: [],
	};

	TAG_TOKEN_PATTERN.lastIndex = 0;
	let cursor = 0;
	let match: RegExpExecArray | null = TAG_TOKEN_PATTERN.exec(text);
	while (match !== null) {
		const start = match.index;
		if (start > cursor)
			appendDecodedRun(runs, text.slice(cursor, start), state);

		const isSelfClosing = match[4] === "/";
		if (!isSelfClosing) {
			applyTagToken(
				state,
				(match[2] ?? "").toLowerCase(),
				match[3] ?? "",
				match[1] === "/",
				validResolvedIds,
			);
		}

		cursor = start + match[0].length;
		match = TAG_TOKEN_PATTERN.exec(text);
	}

	if (cursor < text.length) appendDecodedRun(runs, text.slice(cursor), state);
	return runs;
}

/** Strips all inline translation markup (`<b>`, `<i>`, `<r>`, `<target>`) into clean plain text. */
export function stripTranslationMarkup(text: string): string {
	return parseDecoratedTranslation(text)
		.map((run) => run.text)
		.join("");
}
