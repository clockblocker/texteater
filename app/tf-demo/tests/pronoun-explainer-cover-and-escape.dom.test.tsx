import "./support/dom";
import { afterEach, beforeEach, expect, mock, spyOn, test } from "bun:test";
import { RegistryProvider, useAtomSet, useAtomValue } from "@effect/atom-react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	act,
	cleanup,
	fireEvent,
	render,
	waitFor,
} from "@testing-library/react";
import { ConvexProvider, type ConvexReactClient } from "convex/react";
import { type ReactNode, useRef, useState } from "react";
import { DEFAULT_KNOWLEDGE_SETTINGS } from "../shared/knowledge-preferences";
import { PronounExplainer } from "../src/views/pronoun-explainer";
import {
	createExplainPronounRequest,
	explainPronounRequestAtom,
} from "../src/views/pronoun-explainer-atoms";
import {
	ReaderSentence,
	type ReaderSentenceData,
} from "../src/views/reader-sentence";
import {
	clearSelectionTranslationCache,
	SelectionTranslation,
} from "../src/views/selection-translation";

const sentences = [
	{
		sentenceId: "s1",
		language: "de",
		stitchedText: "Der Hund bellt.",
		segments: [
			{
				index: 0,
				kind: "ResolvableText",
				text: "Der",
				unit: {
					segments: [0],
					route: { language: "de", family: "Lexeme", kind: "DET" },
				},
			},
			{ index: 1, kind: "Whitespace", text: " " },
			{
				index: 2,
				kind: "ResolvableText",
				text: "Hund",
				unit: {
					segments: [2],
					route: { language: "de", family: "Lexeme", kind: "NOUN" },
				},
			},
			{ index: 3, kind: "Punctuation", text: "." },
		],
	},
	{
		sentenceId: "s2",
		language: "de",
		stitchedText: "Er schläft.",
		segments: [
			{
				index: 0,
				kind: "ResolvableText",
				text: "Er",
				unit: {
					segments: [0],
					route: { language: "de", family: "Lexeme", kind: "PRON" },
				},
			},
			{ index: 1, kind: "Whitespace", text: " " },
			{
				index: 2,
				kind: "ResolvableText",
				text: "schläft",
				unit: {
					segments: [2],
					route: { language: "de", family: "Lexeme", kind: "VERB" },
				},
			},
			{ index: 3, kind: "Punctuation", text: "." },
		],
	},
] as unknown as ReaderSentenceData[];

const resolvedExplanation = [
	{
		sentenceId: "s2",
		pronoun: [0],
		state: "Resolved",
		antecedents: [{ sentenceId: "s1", segments: [2] }],
	},
];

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
	spyOn(Element.prototype, "getClientRects").mockReturnValue([
		defaultBox,
	] as unknown as DOMRectList);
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
	window.dispatchEvent(new Event("blur"));
	mock.restore();
});

function withProviders(children: ReactNode, queryResult: unknown) {
	const convex = {
		query: async () => queryResult,
		mutation: async () => ({ kind: "Asked" }),
		action: async () => ({ kind: "Translated", translations: [] }),
	} as unknown as ConvexReactClient;
	const queryClient = new QueryClient({
		defaultOptions: {
			queries: { retry: false, queryFn: async () => queryResult },
		},
	});
	return (
		<RegistryProvider>
			<ConvexProvider client={convex}>
				<QueryClientProvider client={queryClient}>
					{children}
				</QueryClientProvider>
			</ConvexProvider>
		</RegistryProvider>
	);
}

test("inert Ground reader does not paint pen marks over a Cover, and stale cross-Scroll requests clear immediately", async () => {
	function Harness() {
		const reader = useRef<HTMLDivElement>(null);
		const [covered, setCovered] = useState(true);
		const [scrollId, setScrollId] = useState<"scroll-a" | "scroll-b">(
			"scroll-a",
		);
		const requestExplain = useAtomSet(explainPronounRequestAtom);
		const pendingRequest = useAtomValue(explainPronounRequestAtom);
		const visibleSentences =
			scrollId === "scroll-a"
				? [sentences[0] as ReaderSentenceData]
				: sentences;
		return (
			<>
				<div inert={covered || undefined}>
					<PronounExplainer scrollId={scrollId} reader={reader}>
						<div ref={reader} data-scroller="">
							{visibleSentences.map((sentence) => (
								<ReaderSentence
									key={sentence.sentenceId}
									sentence={sentence}
									selectedSegmentKey={null}
									onSegmentClick={() => {}}
								/>
							))}
						</div>
					</PronounExplainer>
				</div>
				<span data-slot="pending-request">
					{pendingRequest ? pendingRequest.sentenceId : "none"}
				</span>
				<button
					type="button"
					onClick={() =>
						requestExplain(
							createExplainPronounRequest({
								sentenceId: "s2",
								pronoun: [0],
								segmentIndex: 0,
							}),
						)
					}
				>
					Trigger s2
				</button>
				<button type="button" onClick={() => setCovered(false)}>
					Uncover
				</button>
				<button type="button" onClick={() => setScrollId("scroll-b")}>
					Open Scroll B
				</button>
			</>
		);
	}

	const view = render(withProviders(<Harness />, resolvedExplanation));

	// While Ground is inert under a Cover, requesting s2 must not paint pen marks and clears the request.
	fireEvent.click(view.getByRole("button", { name: "Trigger s2" }));
	await waitFor(() => {
		expect(
			view.container.querySelector('[data-slot="pending-request"]')
				?.textContent,
		).toBe("none");
	});
	expect(document.querySelector('[data-slot="pen-marks"]')).toBeNull();

	// Uncover Scroll A (which only contains s1, not s2) and fire a cross-Scroll request for s2.
	fireEvent.click(view.getByRole("button", { name: "Uncover" }));
	fireEvent.click(view.getByRole("button", { name: "Trigger s2" }));
	await waitFor(() => {
		expect(
			view.container.querySelector('[data-slot="pending-request"]')
				?.textContent,
		).toBe("none");
	});
	expect(document.querySelector('[data-slot="pen-marks"]')).toBeNull();

	// Opening Scroll B later (which DOES contain s2) must NOT fire a ghost trigger.
	fireEvent.click(view.getByRole("button", { name: "Open Scroll B" }));
	await act(async () => {
		await Promise.resolve();
	});
	expect(document.querySelector('[data-slot="pen-marks"]')).toBeNull();
});

test("Escape on the floating Translate pill stops immediate propagation so Deck/Cover underneath stays open", () => {
	function SelectionHarness() {
		const reader = useRef<HTMLDivElement>(null);
		return (
			<SelectionTranslation scrollId="scroll-1" reader={reader}>
				<div ref={reader} data-slot="text-reader">
					<ReaderSentence
						sentence={sentences[0] as ReaderSentenceData}
						selectedSegmentKey={null}
						onSegmentClick={() => {}}
					/>
				</div>
			</SelectionTranslation>
		);
	}

	const view = render(
		withProviders(<SelectionHarness />, DEFAULT_KNOWLEDGE_SETTINGS),
	);
	const sentenceEl = view.container.querySelector('[data-sentence="s1"]');
	const first = sentenceEl?.querySelector('[data-segment="0"]');
	const second = sentenceEl?.querySelector('[data-segment="2"]');
	if (!first?.firstChild || !second?.firstChild) {
		throw new Error("Expected segment text nodes.");
	}
	const range = document.createRange();
	range.setStart(first.firstChild, 0);
	range.setEnd(second.firstChild, 4);
	act(() => {
		const selection = window.getSelection();
		selection?.removeAllRanges();
		selection?.addRange(range);
		document.dispatchEvent(new Event("selectionchange"));
	});
	expect(
		document.body.querySelector('[data-slot="selection-translate-button"]'),
	).not.toBeNull();

	let downstreamHeardEscape = false;
	const onDownstreamEscape = (event: KeyboardEvent) => {
		if (event.key === "Escape") downstreamHeardEscape = true;
	};
	window.addEventListener("keydown", onDownstreamEscape);
	act(() => {
		window.dispatchEvent(
			new KeyboardEvent("keydown", {
				key: "Escape",
				bubbles: true,
				cancelable: true,
			}),
		);
	});
	window.removeEventListener("keydown", onDownstreamEscape);

	expect(
		document.body.querySelector('[data-slot="selection-translate-button"]'),
	).toBeNull();
	expect(downstreamHeardEscape).toBe(false);
});
