import { type Box, lineBoxes } from "@/views/pen-strokes";

export type CapturedSelection = {
	readonly range: Range;
	readonly startSentenceId: string;
	readonly endSentenceId: string;
	readonly startOffset: number;
	readonly endOffset: number;
	readonly selectedText: string;
	readonly dir: "ltr" | "rtl";
};

export type GlossPlacement = {
	readonly left: number;
	readonly top: number;
	readonly placement: "below" | "above";
	readonly caretLeft: number;
};

const EDITABLE_SELECTOR =
	"input, textarea, select, [contenteditable=''], [contenteditable='true'], [contenteditable='plaintext-only']";

function isEditableTarget(target: EventTarget | null): boolean {
	if (!(target instanceof Element)) return false;
	return target.closest(EDITABLE_SELECTOR) !== null;
}

/**
 * Whether `event` is the Opt+T / Alt+T selection translation shortcut.
 * Uses `event.code === "KeyT"` because macOS Option+T produces `"†"` (or a
 * layout-specific character) in `event.key`.
 */
export function isTranslateSelectionShortcut(event: KeyboardEvent): boolean {
	if (!event.altKey || event.metaKey || event.ctrlKey || event.shiftKey)
		return false;
	if (event.code !== "KeyT") return false;
	if (isEditableTarget(event.target)) return false;
	return true;
}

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
 * Character offset of `(node, offset)` from the start of `sentenceEl`'s text
 * content. Falls back cleanly to `0` / `length` when the range boundary sits
 * outside the sentence element (e.g. whitespace between inline sentences).
 */
function textOffsetWithin(
	sentenceEl: HTMLElement,
	node: Node,
	offset: number,
	fallback: "start" | "end",
): number {
	const fullLength = (sentenceEl.textContent ?? "").length;
	if (!sentenceEl.contains(node)) {
		return fallback === "start" ? 0 : fullLength;
	}
	try {
		const prefix = document.createRange();
		prefix.setStart(sentenceEl, 0);
		prefix.setEnd(node, offset);
		return prefix.toString().length;
	} catch {
		return fallback === "start" ? 0 : fullLength;
	}
}

/**
 * Captures the current non-collapsed text selection inside `root` along with
 * its enclosing `[data-sentence]` IDs and exact UTF-16 character offsets.
 */
export function captureReaderSelection(
	root: HTMLElement,
): CapturedSelection | null {
	const selection = window.getSelection();
	if (!selection || selection.rangeCount === 0 || selection.isCollapsed)
		return null;
	const selectedText = selection.toString().trim();
	if (selectedText.length === 0) return null;

	const range = selection.getRangeAt(0);
	const startElement = elementOf(range.startContainer);
	const endElement = elementOf(range.endContainer);
	if (!startElement || !endElement) return null;
	if (!root.contains(startElement) || !root.contains(endElement)) return null;
	if (isEditableTarget(startElement) || isEditableTarget(endElement))
		return null;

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
	)
		return null;

	const startOffset = textOffsetWithin(
		startSentenceEl,
		range.startContainer,
		range.startOffset,
		"start",
	);
	const endOffset = textOffsetWithin(
		endSentenceEl,
		range.endContainer,
		range.endOffset,
		"end",
	);

	const dir =
		getComputedStyle(startSentenceEl).direction === "rtl" ? "rtl" : "ltr";

	return {
		range: range.cloneRange(),
		startSentenceId,
		endSentenceId,
		startOffset,
		endOffset,
		selectedText,
		dir,
	};
}

const GLOSS_GAP_PX = 8;
const EDGE_PAD_PX = 12;
const CARET_INSET_PX = 14;
const CARET_HALF_PX = 4;

/**
 * Anchors the Selection Gloss to a selection's merged per-line boxes:
 * below the last line rect (where the eye finishes reading a multi-line span),
 * flipping above the first line rect when near the scroller bottom or a
 * resting Deck. Returns null once the selection scrolls out of `scrollerRect`.
 */
export function placeSelectionGloss({
	rawRects,
	scrollerRect,
	columnRect,
	deckTop,
	glossSize,
	viewportWidth,
	dir,
}: {
	readonly rawRects: readonly Box[];
	readonly scrollerRect: Box;
	readonly columnRect: Box;
	readonly deckTop: number | null;
	readonly glossSize: { readonly width: number; readonly height: number };
	readonly viewportWidth: number;
	readonly dir: "ltr" | "rtl";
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
			? Math.min(scrollerRect.bottom, deckTop - GLOSS_GAP_PX)
			: scrollerRect.bottom;

	const belowTop = lastLine.bottom + GLOSS_GAP_PX;
	const aboveTop = firstLine.top - GLOSS_GAP_PX - glossSize.height;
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
