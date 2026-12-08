import "./support/dom";
import { afterEach, beforeEach, expect, mock, spyOn, test } from "bun:test";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	act,
	cleanup,
	fireEvent,
	render,
	waitFor,
} from "@testing-library/react";
import { ConvexProvider, type ConvexReactClient } from "convex/react";
import { useRef } from "react";
import {
	ReaderSentence,
	type ReaderSentenceData,
} from "../src/views/reader-sentence";
import {
	captureReaderSelection,
	isTranslateSelectionShortcut,
	placeSelectionGloss,
} from "../src/views/selection-gloss-geometry";
import {
	clearSelectionTranslationCache,
	SelectionTranslation,
} from "../src/views/selection-translation";

const sentence: ReaderSentenceData = {
	sentenceId: "s1",
	language: "de",
	stitchedText: "sondern um der Geschichte willen,",
	segments: [
		{ index: 0, kind: "ResolvableText", text: "sondern" },
		{ index: 1, kind: "Whitespace", text: " " },
		{ index: 2, kind: "ResolvableText", text: "um" },
		{ index: 3, kind: "Whitespace", text: " " },
		{ index: 4, kind: "ResolvableText", text: "der" },
		{ index: 5, kind: "Whitespace", text: " " },
		{ index: 6, kind: "ResolvableText", text: "Geschichte" },
		{ index: 7, kind: "Whitespace", text: " " },
		{ index: 8, kind: "ResolvableText", text: "willen" },
		{ index: 9, kind: "Punctuation", text: "," },
	],
} as unknown as ReaderSentenceData;

const defaultBox = {
	left: 40,
	top: 120,
	right: 360,
	bottom: 144,
	width: 320,
	height: 24,
	x: 40,
	y: 120,
	toJSON: () => ({}),
};

beforeEach(() => {
	clearSelectionTranslationCache();
	spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
		defaultBox as DOMRect,
	);
	spyOn(Range.prototype, "getClientRects").mockReturnValue([
		defaultBox,
	] as unknown as DOMRectList);
	spyOn(Range.prototype, "getBoundingClientRect").mockReturnValue(
		defaultBox as DOMRect,
	);
});

afterEach(() => {
	cleanup();
	window.getSelection()?.removeAllRanges();
	mock.restore();
});

test("isTranslateSelectionShortcut matches macOS Opt+T (key '†', code 'KeyT') and ignores Cmd+T and inputs", () => {
	const optT = new KeyboardEvent("keydown", {
		altKey: true,
		key: "†",
		code: "KeyT",
	});
	expect(isTranslateSelectionShortcut(optT)).toBe(true);

	const cmdT = new KeyboardEvent("keydown", {
		metaKey: true,
		key: "t",
		code: "KeyT",
	});
	expect(isTranslateSelectionShortcut(cmdT)).toBe(false);

	const input = document.createElement("input");
	document.body.appendChild(input);
	let matchedInsideInput: boolean | undefined;
	input.addEventListener("keydown", (event) => {
		matchedInsideInput = isTranslateSelectionShortcut(event);
	});
	input.dispatchEvent(
		new KeyboardEvent("keydown", {
			altKey: true,
			key: "†",
			code: "KeyT",
			bubbles: true,
		}),
	);
	expect(matchedInsideInput).toBe(false);
	input.remove();
});

test("placeSelectionGloss anchors below the last line of a multi-line Z-shape selection and flips above a Deck", () => {
	const line1 = { left: 420, top: 180, right: 620, bottom: 204 };
	const line2 = { left: 80, top: 208, right: 240, bottom: 232 };
	const scrollerRect = { left: 0, top: 48, right: 800, bottom: 600 };
	const columnRect = { left: 80, top: 48, right: 640, bottom: 600 };

	const below = placeSelectionGloss({
		rawRects: [line1, line2],
		scrollerRect,
		columnRect,
		deckTop: null,
		glossSize: { width: 260, height: 52 },
		viewportWidth: 800,
		dir: "ltr",
	});
	expect(below).toMatchObject({
		placement: "below",
		left: 80,
		top: 240,
	});

	// A resting Deck sitting right below line2 forces the gloss above line1.
	const above = placeSelectionGloss({
		rawRects: [line1, line2],
		scrollerRect,
		columnRect,
		deckTop: 260,
		glossSize: { width: 260, height: 52 },
		viewportWidth: 800,
		dir: "ltr",
	});
	expect(above).toMatchObject({
		placement: "above",
		top: 120,
	});

	// Scrolled out of the scroller hides the gloss.
	const offscreen = placeSelectionGloss({
		rawRects: [{ left: 80, top: -60, right: 240, bottom: -36 }],
		scrollerRect,
		columnRect,
		deckTop: null,
		glossSize: { width: 260, height: 52 },
		viewportWidth: 800,
		dir: "ltr",
	});
	expect(offscreen).toBeNull();
});

test("Opt+T opens loading gloss immediately, renders translation, caches repeat triggers, and Escape consumes before bubble listeners", async () => {
	const actionCalls: unknown[] = [];
	let resolveAction:
		| ((value: {
				kind: "Translated";
				translations: { language: "en"; translation: string }[];
		  }) => void)
		| undefined;

	const convex = {
		action: (_ref: unknown, args: unknown) => {
			actionCalls.push(args);
			return new Promise((resolve) => {
				resolveAction = resolve;
			});
		},
		query: async () => ({
			transcription: true,
			definition: true,
			translations: { en: true, ru: false },
			semanticRelations: {
				synonym: true,
				nearSynonym: true,
				antonym: true,
				nearAntonym: true,
				hypernym: true,
				holonym: true,
				endonym: true,
			},
		}),
	} as unknown as ConvexReactClient;

	const queryClient = new QueryClient({
		defaultOptions: {
			queries: {
				retry: false,
				queryFn: async () => ({
					transcription: true,
					definition: true,
					translations: { en: true, ru: false },
					semanticRelations: {
						synonym: true,
						nearSynonym: true,
						antonym: true,
						nearAntonym: true,
						hypernym: true,
						holonym: true,
						endonym: true,
					},
				}),
			},
		},
	});
	const onSegmentClick = mock(() => {});

	function Harness() {
		const reader = useRef<HTMLDivElement>(null);
		return (
			<ConvexProvider client={convex}>
				<QueryClientProvider client={queryClient}>
					<SelectionTranslation scrollId="scroll-1" reader={reader}>
						<div ref={reader} data-slot="text-reader">
							<article>
								<ReaderSentence
									sentence={sentence}
									selectedSegmentKey={null}
									onSegmentClick={onSegmentClick}
								/>
							</article>
						</div>
					</SelectionTranslation>
				</QueryClientProvider>
			</ConvexProvider>
		);
	}

	const { container } = render(<Harness />);
	const sentenceEl = container.querySelector('[data-sentence="s1"]');
	expect(sentenceEl).not.toBeNull();

	// Select "sondern um" inside the sentence.
	const firstSegment = sentenceEl?.querySelector('[data-segment="0"]');
	const secondSegment = sentenceEl?.querySelector('[data-segment="2"]');
	if (!firstSegment?.firstChild || !secondSegment?.firstChild)
		throw Error("Expected segment text nodes.");

	const range = document.createRange();
	range.setStart(firstSegment.firstChild, 0);
	range.setEnd(secondSegment.firstChild, 2);
	const sel = window.getSelection();
	sel?.removeAllRanges();
	sel?.addRange(range);

	// Clicking a segment while a range is selected must NOT trigger dictionary lookup.
	fireEvent.click(firstSegment);
	expect(onSegmentClick).not.toHaveBeenCalled();

	// Press Opt+T (macOS key "†", code "KeyT") -> immediate loading gloss.
	act(() => {
		window.dispatchEvent(
			new KeyboardEvent("keydown", {
				altKey: true,
				key: "†",
				code: "KeyT",
				bubbles: true,
				cancelable: true,
			}),
		);
	});

	const loadingGloss = document.body.querySelector(
		'[data-slot="selection-gloss"]',
	);
	expect(loadingGloss?.getAttribute("data-state")).toBe("Loading");
	expect(actionCalls).toHaveLength(1);
	expect(actionCalls[0]).toMatchObject({
		startSentenceId: "s1",
		endSentenceId: "s1",
		startOffset: 0,
		endOffset: 10,
		selectedText: "sondern um",
	});

	// Resolve action -> translated state renders.
	await act(async () => {
		resolveAction?.({
			kind: "Translated",
			translations: [
				{ language: "en", translation: "rather, for the sake of" },
			],
		});
	});

	await waitFor(() => {
		const translated = document.body.querySelector(
			'[data-slot="selection-gloss"]',
		);
		expect(translated?.getAttribute("data-state")).toBe("Translated");
		expect(translated?.textContent).toContain("rather, for the sake of");
	});

	// Escape closes the gloss AND stops propagation before bubble listeners (like Compass useDismiss).
	let bubbleHeardEscape = false;
	const onBubbleEscape = (event: KeyboardEvent) => {
		if (event.key === "Escape") bubbleHeardEscape = true;
	};
	window.addEventListener("keydown", onBubbleEscape);
	act(() => {
		window.dispatchEvent(
			new KeyboardEvent("keydown", {
				key: "Escape",
				bubbles: true,
				cancelable: true,
			}),
		);
	});
	window.removeEventListener("keydown", onBubbleEscape);

	expect(
		document.body.querySelector('[data-slot="selection-gloss"]'),
	).toBeNull();
	expect(bubbleHeardEscape).toBe(false);

	// Triggering Opt+T again on the same selection hits the session cache (no second action call).
	act(() => {
		window.dispatchEvent(
			new KeyboardEvent("keydown", {
				altKey: true,
				key: "†",
				code: "KeyT",
				bubbles: true,
				cancelable: true,
			}),
		);
	});
	expect(actionCalls).toHaveLength(1);
	const cachedGloss = document.body.querySelector(
		'[data-slot="selection-gloss"]',
	);
	expect(cachedGloss?.getAttribute("data-state")).toBe("Translated");
	expect(cachedGloss?.textContent).toContain("rather, for the sake of");

	// Outside pointerdown dismisses the gloss.
	act(() => {
		window.dispatchEvent(
			new PointerEvent("pointerdown", { bubbles: true }),
		);
	});
	expect(
		document.body.querySelector('[data-slot="selection-gloss"]'),
	).toBeNull();
});

test("cross-row selection across timed transcript cue rows excludes gutter timestamp buttons", () => {
	const root = document.createElement("div");
	root.innerHTML = `
		<article data-transcript="timed">
			<div data-slot="transcript-cue">
				<button type="button" data-slot="sentence-seek-button">6:06</button>
				<p data-sentence="s1"><span>Die stehen seit 1961.</span></p>
			</div>
			<div data-slot="transcript-cue">
				<button type="button" data-slot="sentence-seek-button">6:16</button>
				<p data-sentence="s2"><span>Mallorca.</span></p>
			</div>
		</article>
	`;
	document.body.appendChild(root);
	try {
		const s1Text = root.querySelector(
			'[data-sentence="s1"] span',
		)?.firstChild;
		const s2Text = root.querySelector(
			'[data-sentence="s2"] span',
		)?.firstChild;
		if (!s1Text || !s2Text) throw new Error("Missing text nodes");
		const range = document.createRange();
		range.setStart(s1Text, 4);
		range.setEnd(s2Text, 8);
		const selection = window.getSelection();
		selection?.removeAllRanges();
		selection?.addRange(range);

		const captured = captureReaderSelection(root);
		expect(captured).not.toBeNull();
		expect(captured?.startSentenceId).toBe("s1");
		expect(captured?.endSentenceId).toBe("s2");
		expect(captured?.selectedText).toBe("stehen seit 1961. Mallorca");
		expect(captured?.selectedText).not.toContain("6:16");
		expect(captured?.highlightRanges).toHaveLength(2);
	} finally {
		window.getSelection()?.removeAllRanges();
		root.remove();
	}
});
