import { type Box, lineBoxes } from "@/views/pen-strokes";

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
): readonly Range[] {
	if (startSentenceEl === endSentenceEl) {
		const clamped = clampRangeToSentence(startSentenceEl, range);
		return clamped ? [clamped] : [range.cloneRange()];
	}
	const intersected = sentenceElementsInRange(root, range);
	const clamped: Range[] = [];
	for (const sentenceEl of intersected) {
		const sub = clampRangeToSentence(sentenceEl, range);
		if (sub) clamped.push(sub);
	}
	return clamped.length > 0 ? clamped : [range.cloneRange()];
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
	const rawSelectedText = selection.toString().trim();
	if (rawSelectedText.length === 0) return null;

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

	const highlightRanges = proseRangesForSelection(
		root,
		range,
		startSentenceEl,
		endSentenceEl,
	);
	const proseText = highlightRanges
		.map((sub) => sub.toString().trim())
		.filter((part) => part.length > 0)
		.join(" ");
	const selectedText = proseText.length > 0 ? proseText : rawSelectedText;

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
		highlightRanges,
		startSentenceId,
		endSentenceId,
		startOffset,
		endOffset,
		selectedText,
		dir,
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
