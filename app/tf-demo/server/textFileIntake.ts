import {
	type ExtractedText,
	type Scroll,
	splitScroll,
	stitchedText,
} from "dumgen";
import {
	EPUB_MIME_TYPE,
	isEpubSubmission,
	MAX_TEXT_FILE_BYTES,
} from "../shared/text-file-limits";
import { extractBookFile } from "./extraction";
import {
	MAX_SCROLL_TEXT_BYTES,
	MAX_SECTIONS_PER_FILE,
	MAX_SENTENCES_PER_SCROLL,
} from "./textSubmissionLimits";

/**
 * A `.txt` or `.epub` Submission's write plan (#1191, #1197): Extraction reads
 * the file into its Sections and Scrolls, oversized EPUB Scrolls are cut at
 * block boundaries, and each Scroll is split into its Sentences in code and
 * stored unprocessed, so every Scroll reads as plain text at once. Nothing here
 * asks a model: a Folio is processed when the Learner asks for it (#1216). The
 * host writes the Sections first, then the Scrolls in batches (`scrollBatches`)
 * that keep each mutation inside Convex's limits.
 */

type Contents = ExtractedText["contents"];

/** A Section to write: its parent by index in the plan (`null` for the top) and its Codex order. */
type PlannedSection = {
	readonly title: string;
	readonly parent: number | null;
	readonly order: number;
};

/** One Sentence as stored before processing: no language, no Segments. */
type PlannedSentence = {
	readonly position: number;
	readonly paragraph: number;
	readonly stitchedText: string;
};

/** A Scroll to write, placed in a planned Section, with its Sentences. */
export type PlannedScroll = {
	readonly section: number;
	readonly order: number;
	/** Its own Heading's text; absent for front matter and size-cut pieces. */
	readonly title?: string;
	/** Its paragraphs as running text. */
	readonly sourceText: string;
	readonly extractedText: Scroll;
	/** The paragraphs a Scene Break stands before, in order. */
	readonly sceneBreaks: readonly number[];
	readonly sentences: readonly PlannedSentence[];
	/** What its text and Sentences weigh as Convex arguments, about. */
	readonly bytes: number;
};

export type TextFilePlan = {
	/** The top Section's title: the book's. */
	readonly title: string;
	/** Parent before child; the top Section first. */
	readonly sections: readonly PlannedSection[];
	/** In reading order. */
	readonly scrolls: readonly PlannedScroll[];
};

export type TextFilePlanResult =
	| { readonly kind: "Planned"; readonly plan: TextFilePlan }
	| { readonly kind: "Rejected"; readonly message: string };

const EMPTY_FILE_MESSAGE = "This file holds no text.";
const EXTRACTED_TEXT_TOO_LARGE_MESSAGE =
	"This file holds more than 16 MB of text.";
const LONG_SCROLL_MESSAGE =
	"A chapter in this file is too long to open as one text. Files with chapters of more than about 2,000 sentences aren't supported yet.";
const MANY_SECTIONS_MESSAGE =
	"This file has more parts than a book can list. Files with more than 2,000 parts aren't supported yet.";

const SIZE_CUT_TARGET = 20_000;
const SIZE_CUT_CEILING = 30_000;
const SIZE_CUT_SMALLEST_LAST = 5_000;

type ContentItem = Contents[number];
type ScrollBlock = Scroll["blocks"][number];

const encoder = new TextEncoder();
const utf8Bytes = (value: string) => encoder.encode(value).byteLength;

const runsText = (runs: readonly { readonly text: string }[]) =>
	runs
		.map(({ text }) => text)
		.join("")
		.replace(/\s+/gu, " ")
		.trim();

/**
 * A Scroll's paragraphs and Sentences, as `splitScroll` gives them, with
 * the paragraph each Scene Break stands before. Each stretch between Scene
 * Breaks is split on its own, so the indices count the same paragraphs.
 */
function splitWithSceneBreaks(scroll: Scroll) {
	const stretches: Scroll[] = [];
	let blocks: Scroll["blocks"][number][] = [];
	let heading = scroll.heading;
	for (const block of scroll.blocks) {
		if (block.kind !== "SceneBreak") {
			blocks.push(block);
			continue;
		}
		stretches.push({
			kind: "Scroll",
			...(heading ? { heading } : {}),
			blocks,
		});
		heading = undefined;
		blocks = [];
	}
	stretches.push({ kind: "Scroll", ...(heading ? { heading } : {}), blocks });
	const paragraphs: (readonly string[])[] = [];
	const breaks = new Set<number>();
	for (const [index, stretch] of stretches.entries()) {
		if (index > 0) breaks.add(paragraphs.length);
		for (const { sentences } of splitScroll(stretch).paragraphs)
			paragraphs.push(sentences);
	}
	return {
		paragraphs,
		sceneBreaks: [...breaks].filter(
			(paragraph) => paragraph > 0 && paragraph < paragraphs.length,
		),
	};
}

/** One Scroll as stored, or the reason it cannot be. */
function plannedScroll(
	scroll: Scroll,
	section: number,
	order: number,
): PlannedScroll | string {
	const { paragraphs, sceneBreaks } = splitWithSceneBreaks(scroll);
	const sentences: PlannedSentence[] = [];
	for (const [paragraph, texts] of paragraphs.entries())
		for (const text of texts) {
			const stitched = stitchedText(text);
			if (stitched.length > 0)
				sentences.push({
					position: sentences.length,
					paragraph,
					stitchedText: stitched,
				});
		}
	if (sentences.length > MAX_SENTENCES_PER_SCROLL) return LONG_SCROLL_MESSAGE;
	const sourceText = paragraphs.map((texts) => texts.join(" ")).join("\n\n");
	const textBytes = utf8Bytes(sourceText) + utf8Bytes(JSON.stringify(scroll));
	if (textBytes > MAX_SCROLL_TEXT_BYTES) return LONG_SCROLL_MESSAGE;
	const title = scroll.heading ? runsText(scroll.heading.runs) : "";
	return {
		section,
		order,
		...(title ? { title } : {}),
		sourceText,
		extractedText: scroll,
		sceneBreaks,
		sentences,
		bytes:
			textBytes +
			sentences.reduce(
				(sum, { stitchedText }) => sum + utf8Bytes(stitchedText) + 64,
				0,
			),
	};
}

function blockCharLength(block: ScrollBlock): number {
	if (block.kind === "SceneBreak") return 0;
	const runs = block.kind === "Heading" ? block.runs : block.inlines;
	return runs.reduce(
		(sum, inline) => sum + (inline.kind === "Run" ? inline.text.length : 1),
		0,
	);
}

function tidyCutBlocks(blocks: readonly ScrollBlock[]): ScrollBlock[] {
	const kept: ScrollBlock[] = [];
	for (const block of blocks) {
		const last = kept.at(-1);
		if (block.kind === "SceneBreak") {
			if (last !== undefined && last.kind !== "SceneBreak")
				kept.push(block);
			continue;
		}
		if (block.kind === "Heading" && last?.kind === "SceneBreak") kept.pop();
		kept.push(block);
	}
	while (
		kept.at(-1)?.kind === "SceneBreak" ||
		kept.at(-1)?.kind === "Heading"
	)
		kept.pop();
	return kept;
}

function scrollOverLimits(scroll: Scroll): boolean {
	const { paragraphs } = splitWithSceneBreaks(scroll);
	const sentences = paragraphs.reduce((sum, texts) => sum + texts.length, 0);
	if (sentences > MAX_SENTENCES_PER_SCROLL) return true;
	const sourceText = paragraphs.map((texts) => texts.join(" ")).join("\n\n");
	return (
		utf8Bytes(sourceText) + utf8Bytes(JSON.stringify(scroll)) >
		MAX_SCROLL_TEXT_BYTES
	);
}

/**
 * Cuts an oversized Scroll at block boundaries (preferring Scene Breaks and
 * Headings) into Scrolls within `#1190`'s target size and Convex's per-Scroll
 * caps. A titled Scroll wraps its pieces in a Section; an untitled one splices
 * them directly in place.
 */
function cutOversizedScroll(
	scroll: Scroll,
	forceSizeCut: boolean,
): readonly ContentItem[] {
	const totalChars = scroll.blocks.reduce(
		(sum, block) => sum + blockCharLength(block),
		0,
	);
	const needsCut =
		(forceSizeCut && totalChars > SIZE_CUT_CEILING) ||
		((totalChars > SIZE_CUT_TARGET ||
			scroll.blocks.length > MAX_SENTENCES_PER_SCROLL / 2) &&
			scrollOverLimits(scroll));
	if (!needsCut || scroll.blocks.length <= 1) return [scroll];

	const parts: { blocks: ScrollBlock[]; chars: number; atBreak: boolean }[] =
		[];
	let current: ScrollBlock[] = [];
	let chars = 0;
	const flush = (atBreak: boolean) => {
		if (current.length === 0) return;
		parts.push({ blocks: current, chars, atBreak });
		current = [];
		chars = 0;
	};
	for (const block of scroll.blocks) {
		if (block.kind === "SceneBreak") {
			if (chars >= SIZE_CUT_TARGET) flush(true);
			else current.push(block);
			continue;
		}
		const size = blockCharLength(block);
		if (
			current.length > 0 &&
			((block.kind === "Heading" && chars >= SIZE_CUT_TARGET) ||
				chars + size > SIZE_CUT_CEILING)
		)
			flush(false);
		current.push(block);
		chars += size;
		if (chars >= SIZE_CUT_TARGET) flush(false);
	}
	flush(false);

	const last = parts.at(-1);
	const previous = parts.at(-2);
	if (
		last !== undefined &&
		previous !== undefined &&
		last.chars < SIZE_CUT_SMALLEST_LAST &&
		previous.chars + last.chars <= SIZE_CUT_CEILING
	) {
		parts.pop();
		previous.blocks.push(
			...(previous.atBreak ? [{ kind: "SceneBreak" as const }] : []),
			...last.blocks,
		);
	}

	const cutScrolls = parts
		.map(
			(part): Scroll => ({
				kind: "Scroll",
				blocks: tidyCutBlocks(part.blocks),
			}),
		)
		.filter((part) => part.blocks.length > 0);
	if (cutScrolls.length <= 1) return [scroll];
	const title = scroll.heading ? runsText(scroll.heading.runs) : "";
	return title
		? [{ kind: "Section", title, contents: cutScrolls }]
		: cutScrolls;
}

function normalizeOversized(
	contents: Contents,
	forceSizeCut: boolean,
): ContentItem[] {
	const out: ContentItem[] = [];
	for (const item of contents) {
		if (item.kind === "Section") {
			const children = normalizeOversized(item.contents, forceSizeCut);
			if (children.length > 0)
				out.push({
					kind: "Section",
					title: item.title,
					contents: children,
				});
		} else {
			out.push(...cutOversizedScroll(item, forceSizeCut));
		}
	}
	return out;
}

/**
 * The write plan of an Extracted Text whose contents are one Section, as
 * `extractTextFile` or `extractEpub` gives it, or why it is turned away: no
 * Sentence at all, too much Extracted Text, a Scroll over a per-Scroll limit,
 * or too many Sections.
 */
export function planExtractedText(
	extracted: ExtractedText,
	options: {
		readonly splitOversized?: boolean;
		readonly sizeCutSingleScroll?: boolean;
	} = {},
): TextFilePlanResult {
	const [top] = extracted.contents;
	if (top?.kind !== "Section" || extracted.contents.length !== 1)
		throw new Error("A book file reads into exactly one Section.");
	const forceSizeCut =
		Boolean(options.sizeCutSingleScroll) &&
		top.contents.length === 1 &&
		top.contents[0]?.kind === "Scroll";
	const topContents = options.splitOversized
		? normalizeOversized(top.contents, forceSizeCut)
		: top.contents;
	const sections: PlannedSection[] = [];
	const scrolls: PlannedScroll[] = [];
	let totalTextBytes = 0;
	let rejection: string | undefined;
	const visit = (contents: Contents, section: number) => {
		for (const [order, item] of contents.entries()) {
			if (rejection !== undefined) return;
			if (item.kind === "Section") {
				sections.push({ title: item.title, parent: section, order });
				if (sections.length > MAX_SECTIONS_PER_FILE) {
					rejection = MANY_SECTIONS_MESSAGE;
					return;
				}
				visit(item.contents, sections.length - 1);
				continue;
			}
			const planned = plannedScroll(item, section, order);
			if (typeof planned === "string") {
				rejection = planned;
				return;
			}
			totalTextBytes += utf8Bytes(planned.sourceText);
			if (totalTextBytes > MAX_TEXT_FILE_BYTES) {
				rejection = EXTRACTED_TEXT_TOO_LARGE_MESSAGE;
				return;
			}
			scrolls.push(planned);
		}
	};
	sections.push({ title: top.title, parent: null, order: 0 });
	visit(topContents, 0);
	if (rejection !== undefined)
		return { kind: "Rejected", message: rejection };
	if (scrolls.every(({ sentences }) => sentences.length === 0))
		return { kind: "Rejected", message: EMPTY_FILE_MESSAGE };
	return {
		kind: "Planned",
		plan: { title: top.title, sections, scrolls },
	};
}

/** The write plan of a `.txt` or `.epub` file, read through `server/extraction.ts`. */
export function planTextFile(file: {
	readonly name: string;
	readonly bytes: Uint8Array;
	readonly mimeType?: string;
}): TextFilePlanResult {
	const mimeType =
		file.mimeType?.split(";")[0]?.trim().toLowerCase() ||
		(isEpubSubmission({ name: file.name }) ? EPUB_MIME_TYPE : "text/plain");
	const extracted = extractBookFile({
		mimeType,
		name: file.name,
		body: file.bytes,
	});
	if (extracted.kind === "Rejected") return extracted;
	return planExtractedText(extracted.text, {
		splitOversized: extracted.splitOversized,
		sizeCutSingleScroll: extracted.sizeCutSingleScroll,
	});
}

/**
 * What one Scroll-writing mutation may carry. Convex lets a mutation write
 * 16,000 documents and 16 MiB, but a deployment only about 4 MiB a second,
 * and a Scroll's stored documents and indexes weigh a few times its
 * arguments; a batch stays far inside both, and the host retries one the
 * write rate turns away.
 */
const SCROLL_BATCH_LIMITS = {
	sentences: 4_000,
	bytes: 1024 * 1024,
} as const;

/**
 * The Scrolls in reading order, cut into batches within
 * `SCROLL_BATCH_LIMITS`. A Scroll is never split; one over a limit alone
 * makes its own batch, which the per-Scroll limits keep writable.
 */
export function scrollBatches(
	scrolls: readonly PlannedScroll[],
	limits: {
		readonly sentences: number;
		readonly bytes: number;
	} = SCROLL_BATCH_LIMITS,
): PlannedScroll[][] {
	const batches: PlannedScroll[][] = [];
	let batch: PlannedScroll[] = [];
	let sentences = 0;
	let bytes = 0;
	for (const scroll of scrolls) {
		const weight = scroll.sentences.length + 1;
		if (
			batch.length > 0 &&
			(sentences + weight > limits.sentences ||
				bytes + scroll.bytes > limits.bytes)
		) {
			batches.push(batch);
			batch = [];
			sentences = 0;
			bytes = 0;
		}
		batch.push(scroll);
		sentences += weight;
		bytes += scroll.bytes;
	}
	if (batch.length > 0) batches.push(batch);
	return batches;
}
