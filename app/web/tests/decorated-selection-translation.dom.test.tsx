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
import { captureReaderSelection } from "../src/views/selection-gloss-geometry";
import { styleShortcutForEvent } from "../src/views/selection-gloss-prose";
import {
	clearSelectionTranslationCache,
	SelectionTranslation,
} from "../src/views/selection-translation";
import { ScrollSentenceStyles } from "../src/views/sentence-styles";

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

function settingsFor(translations: {
	readonly en: boolean;
	readonly ru: boolean;
}) {
	return {
		transcription: true,
		definition: true,
		translations,
		semanticRelations: {
			synonym: true,
			nearSynonym: true,
			antonym: true,
			nearAntonym: true,
			hypernym: true,
			holonym: true,
			endonym: true,
		},
	};
}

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

test("styleShortcutForEvent uses physical key codes (layout-independent) and textOffsetWithin ignores ExplainerBadge glyphs", () => {
	// Layout-independent: Russian keyboard sends key "и" for physical KeyB.
	const isApple = /mac|iphone|ipad|ipod/i.test(navigator.platform ?? "");
	const boldEvent = new KeyboardEvent("keydown", {
		...(isApple ? { metaKey: true } : { ctrlKey: true }),
		key: "и",
		code: "KeyB",
	});
	const italicEvent = new KeyboardEvent("keydown", {
		...(isApple ? { metaKey: true } : { ctrlKey: true }),
		key: "ш",
		code: "KeyI",
	});
	expect(styleShortcutForEvent(boldEvent)).toBe("bold");
	expect(styleShortcutForEvent(italicEvent)).toBe("italic");

	// ExplainerBadge rendering "?" inside a segment button must NOT drift downstream offsets.
	const root = document.createElement("div");
	root.innerHTML =
		'<p data-sentence="s1"><button data-segment="0">sie<span data-slot="explainer-badge" aria-hidden="true"><span>?</span></span></button><span> </span><button data-segment="2">freut</button></p>';
	document.body.appendChild(root);
	try {
		const freutText = root.querySelector('[data-segment="2"]')?.firstChild;
		if (!freutText) throw Error("Missing text node");
		const range = document.createRange();
		range.setStart(freutText, 0);
		range.setEnd(freutText, 5);
		const sel = window.getSelection();
		sel?.removeAllRanges();
		sel?.addRange(range);

		const captured = captureReaderSelection(root);
		// "sie " is 4 chars, so "freut" MUST be [4..9], NOT [5..10]!
		expect(captured?.startOffset).toBe(4);
		expect(captured?.endOffset).toBe(9);
		expect(captured?.selectedText).toBe("freut");
	} finally {
		window.getSelection()?.removeAllRanges();
		root.remove();
	}
});

test("Cmd+B/I styles selected prose optimistically, invalidates translation cache, renders decorated translations, cross-highlights anchors, and copies plain text", async () => {
	const actionCalls: unknown[] = [];
	const mutationCalls: unknown[] = [];
	let copiedText = "";
	Object.defineProperty(navigator, "clipboard", {
		configurable: true,
		value: {
			writeText: async (value: string) => {
				copiedText = value;
			},
		},
	});

	const settings = settingsFor({ en: true, ru: true });
	let actionCount = 0;
	const convex = {
		action: async (_ref: unknown, args: unknown) => {
			actionCalls.push(args);
			actionCount += 1;
			if (actionCount === 1) {
				return {
					kind: "Translated" as const,
					translations: [
						{ language: "en" as const, translation: "rather for" },
						{ language: "ru" as const, translation: "а ради" },
					],
				};
			}
			return {
				kind: "Translated" as const,
				translations: [
					{
						language: "en" as const,
						translation: '<r id="1"><b>rather</b></r>, <i>for</i>',
					},
					{
						language: "ru" as const,
						translation: '<r id="1"><b>а</b></r> <i>ради</i>',
					},
				],
				anchors: [
					{
						id: "1",
						sentenceId: "s1",
						attestationId: "att-1",
						memberSegmentIndices: [0],
						lemma: "sondern",
						surface: "sondern",
					},
				],
			};
		},
		mutation: async (_ref: unknown, args: unknown) => {
			mutationCalls.push(args);
			return [];
		},
		query: async () => [],
	} as unknown as ConvexReactClient;

	const queryClient = new QueryClient({
		defaultOptions: {
			queries: {
				retry: false,
				queryFn: async ({ queryKey }) => {
					const keyStr = JSON.stringify(queryKey);
					if (keyStr.includes("sentenceStyles")) return [];
					return settings;
				},
			},
		},
	});

	function Harness() {
		const reader = useRef<HTMLDivElement>(null);
		return (
			<ConvexProvider client={convex}>
				<QueryClientProvider client={queryClient}>
					<ScrollSentenceStyles scrollId="scroll-1" reader={reader}>
						<SelectionTranslation
							scrollId="scroll-1"
							reader={reader}
						>
							<div ref={reader} data-slot="text-reader">
								<article>
									<ReaderSentence
										sentence={sentence}
										selectedSegmentKey={null}
										onSegmentClick={() => {}}
									/>
								</article>
							</div>
						</SelectionTranslation>
					</ScrollSentenceStyles>
				</QueryClientProvider>
			</ConvexProvider>
		);
	}

	const { container } = render(<Harness />);
	await waitFor(() => {
		expect(queryClient.isFetching()).toBe(0);
	});

	const sentenceEl = container.querySelector('[data-sentence="s1"]');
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

	// 1. First Opt+T translates plain selection and caches it.
	await act(async () => {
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
	await waitFor(() => {
		expect(
			document.body.querySelector('[data-slot="selection-gloss"]')
				?.textContent,
		).toContain("rather for");
	});
	expect(actionCalls).toHaveLength(1);

	// Dismiss gloss via Escape.
	act(() => {
		window.dispatchEvent(
			new KeyboardEvent("keydown", {
				key: "Escape",
				bubbles: true,
				cancelable: true,
			}),
		);
	});

	// 2. Press Cmd+B (Ctrl+B off Apple) -> renders <strong> immediately at 0ms & persists.
	const isApple = /mac|iphone|ipad|ipod/i.test(navigator.platform ?? "");
	await act(async () => {
		window.dispatchEvent(
			new KeyboardEvent("keydown", {
				...(isApple ? { metaKey: true } : { ctrlKey: true }),
				key: "b",
				code: "KeyB",
				bubbles: true,
				cancelable: true,
			}),
		);
	});
	expect(firstSegment.querySelector("strong")?.textContent).toBe("sondern");
	expect(secondSegment.querySelector("strong")?.textContent).toBe("um");
	expect(mutationCalls).toHaveLength(1);
	expect(mutationCalls[0]).toMatchObject({
		updates: [
			{
				sentenceId: "s1",
				spans: [{ start: 0, end: 10, style: "bold" }],
			},
		],
	});

	// 3. Re-triggering Opt+T after styling MUST NOT hit the stale plain cache!
	await act(async () => {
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
	expect(actionCalls).toHaveLength(2);

	await waitFor(() => {
		const popover = document.body.querySelector(
			'[data-slot="selection-gloss"]',
		);
		expect(popover?.getAttribute("data-state")).toBe("Translated");
		expect(popover?.querySelector("strong")?.textContent).toBe("rather");
		expect(popover?.querySelector("em")?.textContent).toBe("for");
		expect(popover?.textContent).not.toContain("<r");
		expect(popover?.textContent).not.toContain("<b>");
	});

	// 4. Hovering resolved anchor in English row illuminates BOTH Scroll segment 0 AND Russian anchor!
	const anchors = document.body.querySelectorAll<HTMLElement>(
		'[data-slot="translation-resolved-anchor"][data-anchor-id="1"]',
	);
	expect(anchors).toHaveLength(2);
	act(() => {
		fireEvent.pointerEnter(anchors[0] as HTMLElement, {
			pointerType: "mouse",
		});
	});
	expect(firstSegment.getAttribute("data-translation-anchor")).toBe("active");
	expect(anchors[1]?.getAttribute("data-active")).toBe("true");

	// 5. Clicking Copy strips all XML tags to clean plain text!
	const copyBtn = document.body.querySelector<HTMLButtonElement>(
		'[data-slot="selection-gloss-copy"]',
	);
	expect(copyBtn).not.toBeNull();
	act(() => {
		if (copyBtn) fireEvent.click(copyBtn);
	});
	expect(copiedText).toBe("rather, for\nа ради");
});
