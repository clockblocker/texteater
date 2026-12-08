/**
 * Reviewed data for splitting one written word into several Segments
 * (Dumgen ADR 0004). Each language authors a table of closed entries: its
 * fusions, apostrophe clitics and abbreviations. A language's Segment stage
 * reads its table to cut them, and a host reads it for the surfaces.
 */

import {
	type AbbreviationEntry,
	type CliticEntry,
	cliticPosition,
	type FusionComponent,
	type FusionEntry,
	type FusionRole,
	type FusionTable,
	foldApostrophes,
	isSafeForBlindCut,
	surfaces,
} from "./fusion-table-types.js";
import type { WordSeparation } from "./segmented-sentence.js";

export {
	type AbbreviationEntry,
	type CliticEntry,
	type FusionRole,
	type FusionTable,
	foldApostrophes,
	isSafeForBlindCut,
	validateFusionTable,
} from "./fusion-table-types.js";

type FusionIndex = {
	readonly fusions: ReadonlyMap<string, FusionEntry>;
	readonly enclitics: ReadonlyMap<string, CliticEntry>;
	readonly proclitics: ReadonlyMap<string, CliticEntry>;
	readonly abbreviations: ReadonlyMap<string, AbbreviationEntry>;
	readonly abbreviationsByFirstChar: ReadonlyMap<
		string,
		readonly AbbreviationEntry[]
	>;
};

const fusionIndexCache = new WeakMap<FusionTable, FusionIndex>();

const capitalizedFirst = (table: FusionTable, text: string) =>
	text.charAt(0).toLocaleUpperCase(table.language) + text.slice(1);

function indexAbbreviations(table: FusionTable): {
	readonly abbreviations: ReadonlyMap<string, AbbreviationEntry>;
	readonly abbreviationsByFirstChar: ReadonlyMap<
		string,
		readonly AbbreviationEntry[]
	>;
} {
	const abbreviations = new Map<string, AbbreviationEntry>();
	const abbreviationsByFirstChar = new Map<string, AbbreviationEntry[]>();
	const addAbbreviation = (key: string, entry: AbbreviationEntry) => {
		if (!abbreviations.has(key)) abbreviations.set(key, entry);
	};
	const addBucket = (firstChar: string, entry: AbbreviationEntry) => {
		const bucket = abbreviationsByFirstChar.get(firstChar);
		if (bucket) bucket.push(entry);
		else abbreviationsByFirstChar.set(firstChar, [entry]);
	};
	const anyCase = table.abbreviationCase === "Any";
	for (const entry of table.abbreviations) {
		if (anyCase) {
			const folded = entry.text.toLocaleLowerCase(table.language);
			addAbbreviation(folded, entry);
			if (entry.dotOptional === true)
				addAbbreviation(
					entry.text.slice(0, -1).toLocaleLowerCase(table.language),
					entry,
				);
			addBucket(folded.charAt(0), entry);
			continue;
		}
		const upper = capitalizedFirst(table, entry.text);
		addAbbreviation(entry.text, entry);
		addAbbreviation(upper, entry);
		if (entry.dotOptional === true) {
			const undotted = entry.text.slice(0, -1);
			addAbbreviation(undotted, entry);
			addAbbreviation(capitalizedFirst(table, undotted), entry);
		}
		const first = entry.text.charAt(0);
		addBucket(first, entry);
		const upperFirst = upper.charAt(0);
		if (upperFirst !== first) addBucket(upperFirst, entry);
	}
	return { abbreviations, abbreviationsByFirstChar };
}

function indexOf(table: FusionTable): FusionIndex {
	const cached = fusionIndexCache.get(table);
	if (cached !== undefined) return cached;
	const fusions = new Map<string, FusionEntry>();
	for (const entry of table.fusions)
		if (!fusions.has(entry.form)) fusions.set(entry.form, entry);
	const enclitics = new Map<string, CliticEntry>();
	const proclitics = new Map<string, CliticEntry>();
	for (const entry of table.clitics) {
		const bucket =
			cliticPosition(entry) === "Proclitic" ? proclitics : enclitics;
		if (!bucket.has(entry.clitic)) bucket.set(entry.clitic, entry);
	}
	const index: FusionIndex = {
		fusions,
		enclitics,
		proclitics,
		...indexAbbreviations(table),
	};
	fusionIndexCache.set(table, index);
	return index;
}

/** Case-insensitive lookup of a fusion by its spelling; typographic apostrophes are normalized (`can’t`). */
function fusionEntry(
	table: FusionTable,
	form: string,
): FusionEntry | undefined {
	return indexOf(table).fusions.get(fold(table, form));
}

/**
 * The source letters of each piece of a fused word, cut by the lengths of
 * the authored spans. The authored spans are NFC; a combining mark stays with
 * the letter before it, so an NFD `fu\u0308rs` still cuts after `für`.
 */
function fusedWordPieces(entry: FusionEntry, text: string): readonly string[] {
	const characters = Array.from(text);
	let position = 0;
	return entry.components.map(({ span }, index) => {
		const start = position;
		if (index === entry.components.length - 1) position = characters.length;
		else
			for (let letter = 0; letter < Array.from(span).length; letter++) {
				position++;
				while (/^\p{M}$/u.test(characters[position] ?? "")) position++;
			}
		return characters.slice(start, position).join("");
	});
}

/**
 * A fused word as the Segments it splits into, each with the surface it
 * stands for when the table names one word (`Im` is `I` standing for `in` and
 * `m` standing for `dem`); undefined for any other word. Segmentation and
 * every host that splits a stored word use this one rule.
 */
export function fusedWordSegments(
	table: FusionTable,
	text: string,
):
	| readonly {
			readonly text: string;
			readonly surface?: string;
			readonly role: FusionRole;
	  }[]
	| undefined {
	const fusion = fusionEntry(table, text);
	if (!fusion) return undefined;
	const pieces = fusedWordPieces(fusion, text);
	return fusion.components.map((component, position) => {
		const [surface, ...others] = surfaces(component.surface);
		return {
			text: pieces[position] ?? "",
			...(surface !== undefined && others.length === 0
				? { surface }
				: {}),
			role: component.role,
		};
	});
}

/**
 * Written as authored, or with its first letter capitalized to open a
 * sentence; in any case where the table allows it.
 */
function spells(table: FusionTable, authored: string, written: string) {
	if (table.abbreviationCase === "Any")
		return (
			written.toLocaleLowerCase(table.language) ===
			authored.toLocaleLowerCase(table.language)
		);
	return (
		written === authored ||
		written ===
			authored.charAt(0).toLocaleUpperCase(table.language) +
				authored.slice(1)
	);
}

/**
 * Lookup of an abbreviation by its text, dots included; `Vgl.` finds `vgl.`,
 * and `Mr` finds a `Mr.` whose dot is optional.
 */
export function abbreviationEntry(
	table: FusionTable,
	text: string,
): AbbreviationEntry | undefined {
	const key =
		table.abbreviationCase === "Any"
			? text.toLocaleLowerCase(table.language)
			: text;
	return indexOf(table).abbreviations.get(key);
}

/**
 * The longest abbreviation the text starts with, as written there. An entry
 * that holds only before a numeral needs one next, with at most a space
 * between (`No. 5`, `No.5`); otherwise its letters are a plain word.
 */
export function leadingAbbreviation(
	table: FusionTable,
	text: string,
): string | undefined {
	const firstChar =
		table.abbreviationCase === "Any"
			? text.charAt(0).toLocaleLowerCase(table.language).charAt(0)
			: text.charAt(0);
	const candidates = indexOf(table).abbreviationsByFirstChar.get(firstChar);
	if (candidates === undefined) return undefined;
	let longest: string | undefined;
	for (const entry of candidates) {
		const written = text.slice(0, entry.text.length);
		if (
			spells(table, entry.text, written) &&
			(entry.followedBy !== "Numeral" ||
				/^ ?\p{N}/u.test(text.slice(written.length))) &&
			written.length > (longest?.length ?? 0)
		)
			longest = written;
	}
	return longest;
}

/** Lookup of a clitic Segment by its text (and optional position); typographic apostrophes are normalized. */
export function cliticEntry(
	table: FusionTable,
	text: string,
	position?: "Proclitic" | "Enclitic",
): CliticEntry | undefined {
	const key = foldApostrophes(text);
	const idx = indexOf(table);
	if (position === "Proclitic") return idx.proclitics.get(key);
	if (position === "Enclitic") return idx.enclitics.get(key);
	return idx.enclitics.get(key) ?? idx.proclitics.get(key);
}

/** A clitic the text starts with that stands free before the next word ('s Wetter, 'ne Frage). */
export function leadingFreeClitic(
	table: FusionTable,
	text: string,
): string | undefined {
	const written = text.match(/^[’‘´`'][\p{L}\p{M}]+/u)?.[0];
	const entry = written ? cliticEntry(table, written) : undefined;
	return entry && entry.attachment !== "Attached" ? written : undefined;
}

/**
 * One piece of a fused word as an Encounter holds it (ADR 0035): the
 * surfaces each piece can stand for, and which piece the Segment is. A host
 * keeps its own letters and authors no surface.
 */
export type FusedPiece = {
	readonly pieces: readonly {
		readonly span: string;
		readonly surfaces: readonly string[];
	}[];
	readonly component: number;
	/** The piece's role in a table fusion; undefined for a clitic's pieces. */
	readonly role?: FusionRole;
};

const fold = (table: FusionTable, text: string) =>
	foldApostrophes(text.normalize("NFC")).toLocaleLowerCase(table.language);

type SegmentText = {
	readonly kind: string;
	readonly text: string;
	readonly fusionGroup?: number;
};

function sameFusionSegment(
	left: SegmentText | undefined,
	right: SegmentText | undefined,
	wordSeparation: WordSeparation,
): boolean {
	if (left?.kind !== "ResolvableText" || right?.kind !== "ResolvableText")
		return false;
	if (left.fusionGroup !== undefined || right.fusionGroup !== undefined)
		return (
			left.fusionGroup !== undefined &&
			left.fusionGroup === right.fusionGroup
		);
	return wordSeparation === "whitespace";
}

type MatchedFusedRun = {
	readonly pieces: readonly {
		readonly span: string;
		readonly surfaces: readonly string[];
	}[];
	/** Maps each visible segment offset (`0..visibleLen-1`) to its true index in `pieces`. */
	readonly visibleToComponent: readonly number[];
	readonly fusion: FusionEntry | undefined;
};

/**
 * Matches a closed `FusionEntry` against visible `spans`, supporting zero-span
 * hidden components (e.g. Hebrew `ובבית` = `[ו, ב, ""(ה), בית]` against 3
 * visible spans `["ו", "ב", "בית"]`, mapping visible index `2` → component `3`, #1396).
 */
function matchFusionEntry(
	table: FusionTable,
	spans: readonly string[],
): MatchedFusedRun | undefined {
	const fusion = fusionEntry(table, spans.join(""));
	if (!fusion) return undefined;
	const visible: {
		readonly part: FusionComponent;
		readonly index: number;
	}[] = [];
	for (const [index, part] of fusion.components.entries()) {
		if (part.span.length > 0) visible.push({ part, index });
	}
	if (visible.length !== spans.length) return undefined;
	for (const [position, item] of visible.entries()) {
		if (fold(table, item.part.span) !== fold(table, spans[position] ?? ""))
			return undefined;
	}
	const visibleSpanByComponent = new Map<number, string>();
	for (const [position, item] of visible.entries()) {
		visibleSpanByComponent.set(
			item.index,
			spans[position] ?? item.part.span,
		);
	}
	return {
		pieces: fusion.components.map((part, componentIndex) => ({
			span: visibleSpanByComponent.get(componentIndex) ?? part.span,
			surfaces: surfaces(part.surface),
		})),
		visibleToComponent: visible.map(({ index }) => index),
		fusion,
	};
}

function cliticAllowsHost(
	table: FusionTable,
	entry: CliticEntry,
	host: string,
): boolean {
	if (entry.attachment === "Free") return false;
	if (entry.clitic === "'" && !/s$/iu.test(host)) return false;
	if (
		entry.hosts &&
		!entry.hosts.includes(
			foldApostrophes(host).toLocaleLowerCase(table.language),
		)
	)
		return false;
	return true;
}

/**
 * Validates chained `Proclitic* + Host + Enclitic*` runs (Stage-2 validation
 * for LLM- or morph-split words such as Hebrew `ובביתו`, Arabic `وبكتابهم`,
 * Finnish `enkä`, Japanese `食べてる`, Russian `скажи-ка`, German `geht's`, #1396).
 */
function matchChainedClitics(
	table: FusionTable,
	spans: readonly string[],
): MatchedFusedRun | undefined {
	if (spans.length < 2) return undefined;
	const idx = indexOf(table);
	for (let hostIndex = 0; hostIndex < spans.length; hostIndex += 1) {
		const host = spans[hostIndex];
		if (!host || !/[\p{L}\p{M}]/u.test(host)) continue;
		const matchedEntries: (CliticEntry | null)[] = [];
		let valid = true;
		for (let pos = 0; pos < spans.length; pos += 1) {
			if (pos === hostIndex) {
				matchedEntries.push(null);
				continue;
			}
			const span = spans[pos] ?? "";
			const bucket = pos < hostIndex ? idx.proclitics : idx.enclitics;
			const entry =
				bucket.get(foldApostrophes(span)) ??
				bucket.get(fold(table, span));
			if (!entry || !cliticAllowsHost(table, entry, host)) {
				valid = false;
				break;
			}
			matchedEntries.push(entry);
		}
		if (!valid) continue;
		return {
			pieces: spans.map((span, position) => {
				const entry = matchedEntries[position];
				return {
					span,
					surfaces: entry ? surfaces(entry.surface) : [],
				};
			}),
			visibleToComponent: spans.map((_, position) => position),
			fusion: undefined,
		};
	}
	return undefined;
}

/**
 * The run of ResolvableText Segments that holds the Segment at `index` in one
 * fusion, when it spells a table fusion piece by piece (`i` + `m`, or Hebrew
 * `ובבית` with a hidden zero-span component) or a chained `Proclitic* + Host +
 * Enclitic*` stack (`ובביתו`, `geht` + `'s`, `食べてる`).
 */
function fusedRunAt(
	table: FusionTable,
	segments: readonly SegmentText[],
	index: number,
	wordSeparation: WordSeparation = "whitespace",
): (MatchedFusedRun & { readonly start: number }) | undefined {
	if (segments[index]?.kind !== "ResolvableText") return undefined;
	let start = index;
	while (
		sameFusionSegment(segments[start - 1], segments[start], wordSeparation)
	)
		start -= 1;
	let end = index;
	while (sameFusionSegment(segments[end], segments[end + 1], wordSeparation))
		end += 1;
	if (start === end) return undefined;
	const spans = segments.slice(start, end + 1).map(({ text }) => text);
	const matched =
		matchFusionEntry(table, spans) ?? matchChainedClitics(table, spans);
	return matched ? { ...matched, start } : undefined;
}

/**
 * The fused word a Segment is a piece of: a fusion run of ResolvableText
 * Segments that spells a table fusion piece by piece (`i` + `m`, including
 * hidden zero-span components) or a chained `Proclitic* + Host + Enclitic*`
 * stack (`geht` + `'s`, `ובביתו`, `食べてる`). An unsplit fused word (`im`) is
 * one Segment and no piece.
 */
export function fusedPieceAt(
	table: FusionTable,
	segments: readonly SegmentText[],
	index: number,
	wordSeparation: WordSeparation = "whitespace",
): FusedPiece | undefined {
	const run = fusedRunAt(table, segments, index, wordSeparation);
	if (!run) return undefined;
	const visibleOffset = index - run.start;
	const component = run.visibleToComponent[visibleOffset];
	if (component === undefined) return undefined;
	const role = run.fusion?.components[component]?.role;
	return {
		pieces: run.pieces,
		component,
		...(role ? { role } : {}),
	};
}

/**
 * A standalone shortened spelling (ADR 0035), a free clitic ('ne) or an
 * abbreviation (z.B.), with the surfaces it stands for: 'ne is eine, z.B.
 * is zum Beispiel. Undefined for any other spelling.
 */
export function shorthandSurfaces(
	table: FusionTable,
	text: string,
): readonly string[] | undefined {
	const clitic = cliticEntry(table, text);
	if (clitic && clitic.attachment !== "Attached")
		return surfaces(clitic.surface);
	const abbreviation = abbreviationEntry(table, text);
	return abbreviation && surfaces(abbreviation.surface);
}

/**
 * Stage-0 deterministic cutting of an attached enclitic at the end of a word,
 * gated on `isSafeForBlindCut(entry)` (#1396). Typographic apostrophes are
 * normalized before matching, and the host is returned normalized; it has as
 * many characters as the written host. A bare apostrophe clitic (English
 * `boys'`) attaches only after an s, so a dropped letter (`goin'`) or a closing
 * quote stays with its word.
 */
export function splitClitic(
	table: FusionTable,
	word: string,
): { host: string; entry: CliticEntry } | undefined {
	const normalized = foldApostrophes(word);
	for (const entry of table.clitics) {
		if (
			cliticPosition(entry) !== "Enclitic" ||
			entry.attachment === "Free" ||
			!isSafeForBlindCut(entry)
		)
			continue;
		if (!normalized.endsWith(entry.clitic)) continue;
		const host = normalized.slice(0, -entry.clitic.length);
		if (!host || !/[\p{L}\p{M}]$/u.test(host)) continue;
		if (!cliticAllowsHost(table, entry, host)) continue;
		return { host, entry };
	}
	return undefined;
}

/**
 * Stage-0 deterministic cutting of an attached proclitic at the start of a
 * word, gated strictly on `isSafeForBlindCut(entry)` (#1396) so bare Semitic
 * proclitics (`ו`, `ב`, `מ`, ...) never false-cut ordinary words like `מכתב`.
 */
export function splitProclitic(
	table: FusionTable,
	word: string,
): { host: string; entry: CliticEntry } | undefined {
	const normalized = foldApostrophes(word);
	for (const entry of table.clitics) {
		if (
			cliticPosition(entry) !== "Proclitic" ||
			entry.attachment === "Free" ||
			!isSafeForBlindCut(entry)
		)
			continue;
		const clitic = foldApostrophes(entry.clitic);
		if (
			normalized.length <= clitic.length ||
			normalized
				.slice(0, clitic.length)
				.toLocaleLowerCase(table.language) !==
				clitic.toLocaleLowerCase(table.language)
		)
			continue;
		const host = normalized.slice(clitic.length);
		if (!host || !/^[\p{L}\p{M}]/u.test(host)) continue;
		if (!cliticAllowsHost(table, entry, host)) continue;
		return { host, entry };
	}
	return undefined;
}
