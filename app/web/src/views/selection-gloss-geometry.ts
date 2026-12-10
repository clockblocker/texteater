import { type Box, lineBoxes } from "@/views/pen-strokes";
import {
	escapeAttrValue,
	isEditableTarget,
	proseTextOf,
	resolveProsePoint,
	textOffsetWithin,
} from "@/views/selection-gloss-prose";

export { isTranslateSelectionShortcut } from "@/views/selection-gloss-prose";

/** One Sentence's UTF-16 slice covered by a captured reader selection. */
type CapturedSentenceSlice = {
	readonly sentenceId: string;
	readonly startOffset: number;
	readonly endOffset: number;
	readonly text: string;
	readonly language?: string;
};

export type CapturedSelection = {
	readonly range: Range;
	/** Per-`[data-sentence]` sub-ranges clamped strictly to prose (excludes gutter chrome). */
	readonly highlightRanges: readonly Range[];
	readonly startSentenceId: string;
	readonly endSentenceId: string;
	readonly startOffset: number;
	readonly endOffset: number;
	readonly selectedText: string;
	readonly dir: "ltr" | "rtl";
	/** Ordered per-Sentence UTF-16 slices covered by this selection (for styling & cache keys). */
	readonly sentenceSlices: readonly CapturedSentenceSlice[];
};

export type GlossPlacement = {
	readonly left: number;
	readonly top: number;
	readonly placement: "below" | "above";
	readonly caretLeft: number;
};

function elementOf(node: Node | null): Element | null {
	if (!node) return null;
	return node.nodeType === Node.ELEMENT_NODE
		? (node as Element)
		: node.parentElement;
}

function sentenceElementsInRange(
	root: HTMLElement,
	range: Range,
): HTMLElement[] {
	const all = root.querySelectorAll<HTMLElement>("[data-sentence]");
	const hit: HTMLElement[] = [];
	for (const sentence of all) {
		if (range.intersectsNode(sentence)) hit.push(sentence);
	}
	return hit;
}

/**
 * Restores a browser text selection across `[data-sentence]` elements using
 * exact prose UTF-16 offsets, keeping selection rock-solid after `Cmd+B` / `Cmd+I`
 * splits text nodes into `<strong>` / `<em>`.
 */
export function restoreReaderSelection(
	root: HTMLElement,
	startSentenceId: string,
	startOffset: number,
	endSentenceId: string,
	endOffset: number,
): CapturedSelection | null {
	const startEl = root.querySelector<HTMLElement>(
		`[data-sentence="${escapeAttrValue(startSentenceId)}"]`,
	);
	const endEl =
		startSentenceId === endSentenceId
			? startEl
			: root.querySelector<HTMLElement>(
					`[data-sentence="${escapeAttrValue(endSentenceId)}"]`,
				);
	if (!startEl || !endEl) return null;

	const startPoint = resolveProsePoint(startEl, startOffset, true);
	const endPoint = resolveProsePoint(endEl, endOffset, false);
	if (!startPoint || !endPoint) return null;

	try {
		const range = document.createRange();
		range.setStart(startPoint.node, startPoint.offset);
		range.setEnd(endPoint.node, endPoint.offset);
		const selection = window.getSelection();
		if (!selection) return null;
		selection.removeAllRanges();
		selection.addRange(range);
		return captureReaderSelection(root);
	} catch {
		return null;
	}
}

function clampRangeToSentence(
	sentenceEl: HTMLElement,
	range: Range,
): Range | null {
	try {
		const sub = document.createRange();
		if (sentenceEl.contains(range.startContainer)) {
			sub.setStart(range.startContainer, range.startOffset);
		} else {
			sub.setStart(sentenceEl, 0);
		}
		if (sentenceEl.contains(range.endContainer)) {
			sub.setEnd(range.endContainer, range.endOffset);
		} else {
			sub.setEnd(sentenceEl, sentenceEl.childNodes.length);
		}
		return sub.collapsed ? null : sub;
	} catch {
		return null;
	}
}

function proseRangesForSelection(
	root: HTMLElement,
	range: Range,
	startSentenceEl: HTMLElement,
	endSentenceEl: HTMLElement,
): {
	readonly highlightRanges: readonly Range[];
	readonly intersectedSentences: readonly HTMLElement[];
} {
	if (startSentenceEl === endSentenceEl) {
		const clamped = clampRangeToSentence(startSentenceEl, range);
		return {
			highlightRanges: clamped ? [clamped] : [range.cloneRange()],
			intersectedSentences: [startSentenceEl],
		};
	}
	const intersected = sentenceElementsInRange(root, range);
	const clamped: Range[] = [];
	const activeSentences: HTMLElement[] = [];
	for (const sentenceEl of intersected) {
		const sub = clampRangeToSentence(sentenceEl, range);
		if (sub) {
			clamped.push(sub);
			activeSentences.push(sentenceEl);
		}
	}
	return {
		highlightRanges: clamped.length > 0 ? clamped : [range.cloneRange()],
		intersectedSentences:
			activeSentences.length > 0
				? activeSentences
				: [startSentenceEl, endSentenceEl],
	};
}

function resolveSentenceEndpoints(
	root: HTMLElement,
	range: Range,
	startElement: Element,
	endElement: Element,
): {
	readonly startSentenceEl: HTMLElement;
	readonly endSentenceEl: HTMLElement;
	readonly startSentenceId: string;
	readonly endSentenceId: string;
} | null {
	const directStart = startElement.closest<HTMLElement>("[data-sentence]");
	const directEnd = endElement.closest<HTMLElement>("[data-sentence]");

	let startSentenceEl =
		directStart && root.contains(directStart) ? directStart : null;
	let endSentenceEl =
		directEnd && root.contains(directEnd) ? directEnd : null;

	if (!startSentenceEl || !endSentenceEl) {
		const intersected = sentenceElementsInRange(root, range);
		if (!startSentenceEl) startSentenceEl = intersected[0] ?? null;
		if (!endSentenceEl)
			endSentenceEl = intersected[intersected.length - 1] ?? null;
	}

	const startSentenceId = startSentenceEl?.dataset.sentence;
	const endSentenceId = endSentenceEl?.dataset.sentence;
	if (
		!startSentenceEl ||
		!endSentenceEl ||
		!startSentenceId ||
		!endSentenceId
	) {
		return null;
	}
	return { startSentenceEl, endSentenceEl, startSentenceId, endSentenceId };
}

function collectSentenceSlices(
	intersectedSentences: readonly HTMLElement[],
	startSentenceEl: HTMLElement,
	endSentenceEl: HTMLElement,
	range: Range,
): {
	readonly sentenceSlices: CapturedSentenceSlice[];
	readonly proseText: string;
} {
	const sentenceSlices: CapturedSentenceSlice[] = [];
	const selectedParts: string[] = [];

	for (const sentenceEl of intersectedSentences) {
		const sentenceId = sentenceEl.dataset.sentence;
		if (!sentenceId) continue;
		const fullText = proseTextOf(sentenceEl);
		const sliceStart =
			sentenceEl === startSentenceEl
				? textOffsetWithin(
						sentenceEl,
						range.startContainer,
						range.startOffset,
						"start",
					)
				: 0;
		const sliceEnd =
			sentenceEl === endSentenceEl
				? textOffsetWithin(
						sentenceEl,
						range.endContainer,
						range.endOffset,
						"end",
					)
				: fullText.length;
		if (sliceEnd <= sliceStart) continue;
		const lang = sentenceEl.getAttribute("lang") || undefined;
		sentenceSlices.push({
			sentenceId,
			startOffset: sliceStart,
			endOffset: sliceEnd,
			text: fullText,
			...(lang ? { language: lang } : {}),
		});
		const part = fullText.slice(sliceStart, sliceEnd).trim();
		if (part.length > 0) selectedParts.push(part);
	}
	return { sentenceSlices, proseText: selectedParts.join(" ") };
}

/**
 * Captures the current non-collapsed text selection inside `root` along with
 * its enclosing `[data-sentence]` IDs, per-sentence prose slices, and exact
 * badge-immune UTF-16 character offsets.
 */
export function captureReaderSelection(
	root: HTMLElement,
): CapturedSelection | null {
	const selection = window.getSelection();
	if (!selection || selection.rangeCount === 0 || selection.isCollapsed)
		return null;
	const rawSelectedText = selection.toString().trim();
	if (rawSelectedText.length === 0) return null;

	const range = selection.getRangeAt(0);
	const startElement = elementOf(range.startContainer);
	const endElement = elementOf(range.endContainer);
	if (!startElement || !endElement) return null;
	if (!root.contains(startElement) || !root.contains(endElement)) return null;
	if (isEditableTarget(startElement) || isEditableTarget(endElement))
		return null;

	const endpoints = resolveSentenceEndpoints(
		root,
		range,
		startElement,
		endElement,
	);
	if (!endpoints) return null;
	const { startSentenceEl, endSentenceEl, startSentenceId, endSentenceId } =
		endpoints;

	const { highlightRanges, intersectedSentences } = proseRangesForSelection(
		root,
		range,
		startSentenceEl,
		endSentenceEl,
	);
	const { sentenceSlices, proseText } = collectSentenceSlices(
		intersectedSentences,
		startSentenceEl,
		endSentenceEl,
		range,
	);

	const selectedText = proseText.length > 0 ? proseText : rawSelectedText;
	if (selectedText.trim().length === 0) return null;

	const firstSlice = sentenceSlices[0];
	const lastSlice = sentenceSlices[sentenceSlices.length - 1];
	const startOffset =
		firstSlice?.startOffset ??
		textOffsetWithin(
			startSentenceEl,
			range.startContainer,
			range.startOffset,
			"start",
		);
	const endOffset =
		lastSlice?.endOffset ??
		textOffsetWithin(
			endSentenceEl,
			range.endContainer,
			range.endOffset,
			"end",
		);

	const dir =
		getComputedStyle(startSentenceEl).direction === "rtl" ? "rtl" : "ltr";

	return {
		range: range.cloneRange(),
		highlightRanges,
		startSentenceId: firstSlice?.sentenceId ?? startSentenceId,
		endSentenceId: lastSlice?.sentenceId ?? endSentenceId,
		startOffset,
		endOffset,
		selectedText,
		dir,
		sentenceSlices,
	};
}

/** Captures a whole `[data-sentence]` element as a `CapturedSelection`. */
export function captureSentenceElement(
	sentenceEl: HTMLElement,
): CapturedSelection | null {
	const sentenceId = sentenceEl.dataset.sentence;
	const fullText = proseTextOf(sentenceEl);
	const selectedText = fullText.trim();
	if (!sentenceId || selectedText.length === 0) return null;
	const range = document.createRange();
	range.selectNodeContents(sentenceEl);
	const dir =
		getComputedStyle(sentenceEl).direction === "rtl" ? "rtl" : "ltr";
	const lang = sentenceEl.getAttribute("lang") || undefined;
	return {
		range,
		highlightRanges: [range],
		startSentenceId: sentenceId,
		endSentenceId: sentenceId,
		startOffset: 0,
		endOffset: fullText.length,
		selectedText,
		dir,
		sentenceSlices: [
			{
				sentenceId,
				startOffset: 0,
				endOffset: fullText.length,
				text: fullText,
				...(lang ? { language: lang } : {}),
			},
		],
	};
}

/** Stable identity key for a captured reader selection span. */
export function selectionSpanKey(selection: CapturedSelection): string {
	return `${selection.startSentenceId}:${selection.startOffset}:${selection.endSentenceId}:${selection.endOffset}:${selection.selectedText}`;
}

const GLOSS_GAP_PX = 8;
/** Extra vertical clearance for the floating Translate pill to avoid mobile OS selection handles/callouts. */
export const SELECTION_ACTION_GAP_PX = 16;
const EDGE_PAD_PX = 12;
const CARET_INSET_PX = 14;
const CARET_HALF_PX = 4;

/**
 * Anchors the Selection Gloss (or its floating Translate pill) to a selection's
 * merged per-line boxes: below the last line rect (where the eye finishes
 * reading a multi-line span and below mobile OS callouts), flipping above the
 * first line rect when near the scroller bottom or a resting Deck. Returns null
 * once the selection scrolls out of `scrollerRect`.
 */
export function placeSelectionGloss({
	rawRects,
	scrollerRect,
	columnRect,
	deckTop,
	glossSize,
	viewportWidth,
	dir,
	gapPx = GLOSS_GAP_PX,
}: {
	readonly rawRects: readonly Box[];
	readonly scrollerRect: Box;
	readonly columnRect: Box;
	readonly deckTop: number | null;
	readonly glossSize: { readonly width: number; readonly height: number };
	readonly viewportWidth: number;
	readonly dir: "ltr" | "rtl";
	readonly gapPx?: number;
}): GlossPlacement | null {
	const lines = lineBoxes(rawRects);
	const firstLine = lines[0];
	const lastLine = lines[lines.length - 1];
	if (!firstLine || !lastLine) return null;

	if (
		lastLine.bottom < scrollerRect.top ||
		firstLine.top > scrollerRect.bottom
	)
		return null;

	const availableBottom =
		deckTop !== null
			? Math.min(scrollerRect.bottom, deckTop - gapPx)
			: scrollerRect.bottom;

	const belowTop = lastLine.bottom + gapPx;
	const aboveTop = firstLine.top - gapPx - glossSize.height;
	const fitsBelow = belowTop + glossSize.height <= availableBottom;
	const fitsAbove = aboveTop >= scrollerRect.top + EDGE_PAD_PX;
	const placement: "below" | "above" =
		fitsBelow || !fitsAbove ? "below" : "above";

	const top =
		placement === "below"
			? Math.min(
					belowTop,
					Math.max(
						EDGE_PAD_PX,
						scrollerRect.bottom - glossSize.height - EDGE_PAD_PX,
					),
				)
			: Math.max(scrollerRect.top + EDGE_PAD_PX, aboveTop);

	const anchorLine = placement === "below" ? lastLine : firstLine;
	const desiredLeft =
		dir === "rtl" ? anchorLine.right - glossSize.width : anchorLine.left;

	const minLeft = Math.max(EDGE_PAD_PX, columnRect.left);
	const maxRight = Math.min(viewportWidth - EDGE_PAD_PX, columnRect.right);
	const maxLeft = Math.max(minLeft, maxRight - glossSize.width);
	const left = Math.max(minLeft, Math.min(desiredLeft, maxLeft));

	const anchorSpan = Math.min(anchorLine.right - anchorLine.left, 160);
	const anchorFocusX =
		dir === "rtl"
			? anchorLine.right - anchorSpan / 2
			: anchorLine.left + anchorSpan / 2;
	const caretLeft = Math.max(
		CARET_INSET_PX,
		Math.min(
			glossSize.width - CARET_INSET_PX - CARET_HALF_PX * 2,
			anchorFocusX - left - CARET_HALF_PX,
		),
	);

	return {
		left: Math.round(left),
		top: Math.round(top),
		placement,
		caretLeft: Math.round(caretLeft),
	};
}

const boxOf = ({ left, top, right, bottom }: Box): Box => ({
	left,
	top,
	right,
	bottom,
});

function measureDeckTop(reader: HTMLElement): number | null {
	const pane = reader.closest<HTMLElement>("[data-pane], [data-deck-pane]");
	const cards = pane?.querySelectorAll<HTMLElement>('[data-form="card"]');
	if (!cards || cards.length === 0) return null;
	let top = Number.POSITIVE_INFINITY;
	for (const card of cards) {
		const rect = card.getBoundingClientRect();
		if (rect.height > 0 && rect.top < top) top = rect.top;
	}
	return Number.isFinite(top) ? top : null;
}

/** Measures a selection Range inside `reader` and places `popover` clear of the Deck and viewport edges. */
export function measureSelectionPlacement({
	root,
	popover,
	range,
	ranges,
	dir,
	fallbackSize,
	gapPx,
}: {
	readonly root: HTMLElement;
	readonly popover: HTMLElement;
	readonly range: Range;
	readonly ranges?: readonly Range[];
	readonly dir: "ltr" | "rtl";
	readonly fallbackSize: { readonly width: number; readonly height: number };
	readonly gapPx?: number;
}): GlossPlacement | null {
	const activeRanges = ranges && ranges.length > 0 ? ranges : [range];
	const rectList = activeRanges.flatMap((sub) =>
		Array.from(sub.getClientRects()),
	);
	const rawRects =
		rectList.length > 0
			? rectList.map(boxOf)
			: [boxOf(range.getBoundingClientRect())];
	const scroller = root.closest<HTMLElement>("[data-scroller]") ?? root;
	const article = root.querySelector<HTMLElement>("article") ?? root;
	const popBox = popover.getBoundingClientRect();
	return placeSelectionGloss({
		rawRects,
		scrollerRect: boxOf(scroller.getBoundingClientRect()),
		columnRect: boxOf(article.getBoundingClientRect()),
		deckTop: measureDeckTop(root),
		glossSize: {
			width: popBox.width > 0 ? popBox.width : fallbackSize.width,
			height: popBox.height > 0 ? popBox.height : fallbackSize.height,
		},
		viewportWidth: window.innerWidth || 1024,
		dir,
		gapPx,
	});
}
