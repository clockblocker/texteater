import {
	type DeckSide,
	type InlineCorridor,
	type ResolvedDeckAnchor,
	solveDeckAnchor,
	type VerticalBand,
	type WritingDirection,
} from "compass";

/** Measured contextual Deck placement plus frame-space origin for entrance/retract motion. */
export type MeasuredDeckAnchor = {
	readonly resolved: ResolvedDeckAnchor;
	readonly scroller: HTMLElement | null;
	/** Horizontal center of the clicked word in `[data-deck-frame]` px (physical X). */
	readonly anchorFrameX: number;
	/** Anchor-facing vertical edge of the Deck in `[data-deck-frame]` px (physical Y). */
	readonly anchorEdgeFrameY: number;
	readonly side: DeckSide;
};

const COLUMN_SELECTORS = [
	"[data-deck-column]",
	'[data-slot="transcript-cue-prose"]',
	"[data-scroll-prose]",
	"article",
	"[data-scroller]",
] as const;

const AVOID_GAP_PX = 16;

function toLogicalCorridor(
	rect: DOMRect,
	paneRect: DOMRect,
	direction: WritingDirection,
): InlineCorridor {
	if (direction === "rtl") {
		return {
			start: paneRect.right - rect.right,
			end: paneRect.right - rect.left,
		};
	}
	return {
		start: rect.left - paneRect.left,
		end: rect.right - paneRect.left,
	};
}

function toPaneBand(rect: DOMRect, paneTop: number): VerticalBand {
	return { top: rect.top - paneTop, bottom: rect.bottom - paneTop };
}

function measureUnitBand(
	segment: HTMLElement,
	sentence: HTMLElement | null,
	paneTop: number,
): VerticalBand {
	const base = toPaneBand(segment.getBoundingClientRect(), paneTop);
	const rawGroup = segment.dataset.segmentGroup;
	if (!rawGroup || !sentence) return base;
	let top = base.top;
	let bottom = base.bottom;
	for (const token of rawGroup.split(",")) {
		const index = token.trim();
		if (!/^\d+$/.test(index)) continue;
		const member = sentence.querySelector<HTMLElement>(
			`[data-segment="${index}"]`,
		);
		if (!member) continue;
		const rect = member.getBoundingClientRect();
		if (rect.height <= 0 && rect.width <= 0) continue;
		top = Math.min(top, rect.top - paneTop);
		bottom = Math.max(bottom, rect.bottom - paneTop);
	}
	return { top, bottom };
}

function estimateLineHeight(
	segment: HTMLElement,
	sentence: HTMLElement | null,
	segmentBand: VerticalBand,
): number {
	const host = sentence ?? segment;
	if (typeof getComputedStyle === "function") {
		const parsed = Number.parseFloat(getComputedStyle(host).lineHeight);
		if (Number.isFinite(parsed) && parsed > 0) return parsed;
	}
	const height = Math.max(0, segmentBand.bottom - segmentBand.top);
	return height > 0 ? height : 24;
}

function findColumnElement(
	from: HTMLElement,
	fallback: HTMLElement,
): HTMLElement {
	for (const selector of COLUMN_SELECTORS) {
		const match = from.closest<HTMLElement>(selector);
		if (match) {
			const rect = match.getBoundingClientRect();
			if (rect.width > 0) return match;
		}
	}
	return fallback;
}

function trimAroundObstacles(
	corridor: InlineCorridor,
	scroller: HTMLElement | null,
	paneRect: DOMRect,
	direction: WritingDirection,
	anchorInlineCenter: number,
): InlineCorridor {
	if (!scroller) return corridor;
	let start = corridor.start;
	let end = corridor.end;
	const obstacles = scroller.querySelectorAll<HTMLElement>(
		'[data-deck-avoid="true"]',
	);
	for (const obstacle of obstacles) {
		const rect = obstacle.getBoundingClientRect();
		if (rect.width <= 0 || rect.height <= 0) continue;
		const box = toLogicalCorridor(rect, paneRect, direction);
		const obsMid = (box.start + box.end) / 2;
		if (obsMid >= anchorInlineCenter) {
			end = Math.min(end, box.start - AVOID_GAP_PX);
		} else {
			start = Math.max(start, box.end + AVOID_GAP_PX);
		}
	}
	if (end <= start) return corridor;
	return { start, end };
}

function readSafeAreaBottomPx(): number {
	if (typeof getComputedStyle !== "function") return 0;
	const raw = getComputedStyle(document.documentElement)
		.getPropertyValue("--safe-area-bottom")
		.trim();
	const parsed = Number.parseFloat(raw);
	return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

/**
 * Measures the clicked Segment, its containing Sentence, reading column, and
 * companion obstacles (e.g. sticky YouTube player), then solves the zero-jump
 * contextual Deck placement inside `paneId`.
 * Returns `null` in headless/unlaid-out DOM environments where Pane boxes are 0×0.
 */
export function measureDeckAnchor({
	root,
	paneId,
	from,
	count,
	expectedCount,
	rem,
	openScale,
	barRem,
	direction,
	allowScroll = true,
}: {
	readonly root: HTMLElement;
	readonly paneId: string;
	readonly from: HTMLElement;
	readonly count: number;
	readonly expectedCount?: number;
	readonly rem: number;
	readonly openScale: number;
	readonly barRem: number;
	readonly direction: WritingDirection;
	readonly allowScroll?: boolean;
}): MeasuredDeckAnchor | null {
	if (!from.isConnected) return null;
	const frameRect = root.getBoundingClientRect();
	const pane =
		root.querySelector<HTMLElement>(`[data-deck-pane="${paneId}"]`) ?? root;
	const paneRect = pane.getBoundingClientRect();
	if (paneRect.width <= 0 || paneRect.height <= 0) return null;

	const segmentRect = from.getBoundingClientRect();
	if (segmentRect.width <= 0 && segmentRect.height <= 0) return null;

	const scroller = from.closest<HTMLElement>("[data-scroller]");
	const scrollerRect = scroller?.getBoundingClientRect() ?? null;
	const sentenceEl = from.closest<HTMLElement>("[data-sentence]");

	// Compute unobstructed vertical bounds inside the Pane.
	// Ignore stacked sticky media that explicitly auto-tucks on deckOpen (`data-tucks-on-deck="true"`).
	const stickyHeader = scroller?.querySelector<HTMLElement>(
		'[data-sticky-header="true"]:not([data-tucks-on-deck="true"])',
	);
	const stickyRect = stickyHeader?.getBoundingClientRect();
	const stickyOverlaps =
		stickyRect !== undefined &&
		stickyRect.height > 0 &&
		stickyRect.left < segmentRect.right &&
		stickyRect.right > segmentRect.left;
	const effectiveScrollerTop = Math.max(
		paneRect.top + barRem * rem,
		scrollerRect ? scrollerRect.top : paneRect.top,
		stickyOverlaps && stickyRect ? stickyRect.bottom : paneRect.top,
	);
	const safeTop = Math.max(0, effectiveScrollerTop - paneRect.top + 8);
	const safeBottomEdge = Math.min(
		paneRect.bottom,
		scrollerRect && scrollerRect.height > 0
			? scrollerRect.bottom
			: paneRect.bottom,
	);
	const safeBottom = Math.max(
		safeTop,
		safeBottomEdge - paneRect.top - rem - readSafeAreaBottomPx(),
	);

	// Measure Segment, full split Unit, and visible Sentence vertical bands
	// (including any padded cue pill wrapper so the Deck keeps crisp breathing room).
	const segmentBand = toPaneBand(segmentRect, paneRect.top);
	const unitBand = measureUnitBand(from, sentenceEl, paneRect.top);
	const sentenceFrame =
		sentenceEl?.closest<HTMLElement>(
			'[data-slot="transcript-cue-prose"]',
		) ?? sentenceEl;
	const rawSentence = sentenceFrame
		? toPaneBand(sentenceFrame.getBoundingClientRect(), paneRect.top)
		: unitBand;
	const sentenceBand: VerticalBand = {
		top: Math.min(unitBand.top, Math.max(safeTop - 8, rawSentence.top)),
		bottom: Math.max(
			unitBand.bottom,
			Math.min(safeBottom + rem, rawSentence.bottom),
		),
	};
	const lineHeight = estimateLineHeight(from, sentenceEl, segmentBand);

	// Measure reading column horizontal corridor & trim away from wide companion video docks.
	const anchorLogical = toLogicalCorridor(segmentRect, paneRect, direction);
	const anchorInlineCenter = (anchorLogical.start + anchorLogical.end) / 2;
	const columnEl = findColumnElement(from, pane);
	const rawCorridor = toLogicalCorridor(
		columnEl.getBoundingClientRect(),
		paneRect,
		direction,
	);
	const column = trimAroundObstacles(
		rawCorridor,
		scroller,
		paneRect,
		direction,
		anchorInlineCenter,
	);

	const scrollTop = scroller?.scrollTop ?? 0;
	const maxScrollTop = scroller
		? Math.max(0, scroller.scrollHeight - scroller.clientHeight)
		: 0;

	const resolved = solveDeckAnchor({
		paneWidth: paneRect.width,
		paneHeight: paneRect.height,
		rem,
		openScale,
		count,
		expectedCount,
		safeTop,
		safeBottom,
		column,
		anchorInlineCenter,
		segment: segmentBand,
		unit: unitBand,
		sentence: sentenceBand,
		lineHeight,
		scrollTop,
		maxScrollTop,
		allowScroll,
	});

	const anchorFrameX =
		segmentRect.left + segmentRect.width / 2 - frameRect.left;
	const anchorEdgeFrameY =
		paneRect.top -
		frameRect.top +
		(resolved.side === "below"
			? resolved.topPx
			: resolved.topPx + resolved.visualHeightPx);

	return {
		resolved,
		scroller,
		anchorFrameX,
		anchorEdgeFrameY,
		side: resolved.side,
	};
}

/**
 * Looks up a clicked Segment element inside `sheetId` from its `sentenceId:index`
 * selection key so resize re-anchoring still works if React remounted the button.
 */
export function findSegmentBySelection(
	root: HTMLElement,
	sheetId: string,
	selection: string,
): HTMLElement | null {
	const colon = selection.lastIndexOf(":");
	if (colon <= 0) return null;
	const sentenceId = selection.slice(0, colon);
	const index = selection.slice(colon + 1);
	if (!/^\d+$/.test(index)) return null;
	const sheet = root.querySelector<HTMLElement>(
		`[data-sheet-id="${CSS.escape(sheetId)}"]`,
	);
	const scope = sheet ?? root;
	const sentence = scope.querySelector<HTMLElement>(
		`[data-sentence="${CSS.escape(sentenceId)}"]`,
	);
	return (
		sentence?.querySelector<HTMLElement>(`[data-segment="${index}"]`) ??
		null
	);
}
