import "./support/dom";
import { afterEach, beforeEach, expect, mock, spyOn, test } from "bun:test";
import { RegistryProvider, useAtomSet } from "@effect/atom-react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	act,
	cleanup,
	fireEvent,
	render,
	waitFor,
} from "@testing-library/react";
import { ConvexProvider, type ConvexReactClient } from "convex/react";
import { type ReactNode, useRef } from "react";
import type { Id } from "../convex/_generated/dataModel";
import { DEFAULT_KNOWLEDGE_SETTINGS } from "../shared/knowledge-preferences";
import { renderNote } from "../src/notes/render-note";
import type { PronounExplainTarget } from "../src/notes/universal/note/capabilities";
import type { NoteDataFor } from "../src/notes/universal/note/data";
import { PronounExplainer } from "../src/views/pronoun-explainer";
import {
	createExplainPronounRequest,
	explainPronounRequestAtom,
} from "../src/views/pronoun-explainer-atoms";
import {
	type LongPressScheduler,
	ReaderSentence,
	type ReaderSentenceData,
} from "../src/views/reader-sentence";
import {
	clearSelectionTranslationCache,
	SelectionTranslation,
} from "../src/views/selection-translation";

const enOnlySettings = {
	...DEFAULT_KNOWLEDGE_SETTINGS,
	translations: { en: true, ru: false },
};

const word = (index: number, text: string, kind: string) => ({
	index,
	kind: "ResolvableText",
	text,
	unit: {
		segments: [index],
		route: { language: "de", family: "Lexeme", kind },
	},
});

const space = (index: number) => ({ index, kind: "Whitespace", text: " " });

const sentences = [
	{
		sentenceId: "s1",
		language: "de",
		stitchedText: "Der Hund bellt.",
		segments: [
			word(0, "Der", "DET"),
			space(1),
			word(2, "Hund", "NOUN"),
			space(3),
			word(4, "bellt", "VERB"),
			{ index: 5, kind: "Punctuation", text: "." },
		],
	},
	{
		sentenceId: "s2",
		language: "de",
		stitchedText: "Er schläft.",
		segments: [
			word(0, "Er", "PRON"),
			space(1),
			word(2, "schläft", "VERB"),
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

function withProviders(
	children: ReactNode,
	queryResult: unknown = enOnlySettings,
	clientOverrides: Partial<ConvexReactClient> = {},
) {
	const convex = {
		query: async () => queryResult,
		mutation: async () => ({ kind: "Asked" }),
		action: async () => ({ kind: "Translated", translations: [] }),
		...clientOverrides,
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

function selectDerHund(container: HTMLElement) {
	const sentenceEl = container.querySelector('[data-sentence="s1"]');
	const first = sentenceEl?.querySelector('[data-segment="0"]');
	const second = sentenceEl?.querySelector('[data-segment="2"]');
	if (!first?.firstChild || !second?.firstChild)
		throw new Error("Expected segment text nodes.");
	const range = document.createRange();
	range.setStart(first.firstChild, 0);
	range.setEnd(second.firstChild, 4);
	act(() => {
		const selection = window.getSelection();
		selection?.removeAllRanges();
		selection?.addRange(range);
		document.dispatchEvent(new Event("selectionchange"));
	});
	return { first, second };
}

function sharedSource(
	sentenceId: Id<"sentences">,
	memberSegmentIndices: readonly number[],
) {
	return {
		scrollId: "scroll-1" as Id<"scrolls">,
		sentenceId,
		sentencePosition: 1,
		sentenceSnippet: "Er schläft.",
		segments: [
			{ kind: "ResolvableText", text: "Er" },
			{ kind: "Whitespace", text: " " },
			{ kind: "ResolvableText", text: "schläft" },
			{ kind: "Punctuation", text: "." },
		],
		memberSegmentIndices: [...memberSegmentIndices],
		origin: { kind: "Scroll" as const },
		target: {
			kind: "Scroll" as const,
			scrollId: "scroll-1" as Id<"scrolls">,
			focusAttestationId: "att-1" as Id<"attestations">,
			title: "Er schläft.",
		},
	};
}

function readingFixture(
	kind: "PRON" | "NOUN",
	sentenceId: Id<"sentences">,
	memberSegmentIndices: readonly number[],
): NoteDataFor<"Reading"> {
	const canonicalForm = kind === "PRON" ? "er" : "Hund";
	return {
		kind: "Reading",
		target: { kind: "Reading", readingId: "reading-1" as Id<"readings"> },
		reading: {
			unitKind: "Reading",
			ownerKind: "Reading",
			ownerKey: `reading:${canonicalForm}`,
			readingId: "reading-1" as Id<"readings">,
			emojiDescription: kind === "PRON" ? "👉" : "🐕",
			lemma: {
				unitKind: "Lemma",
				ownerKind: "Lemma",
				ownerKey: `lemma:${canonicalForm}`,
				lemmaId: "lemma-1" as Id<"lemmas">,
				language: "de",
				family: "Lexeme",
				kind,
				canonicalForm,
				coreFeatures: kind === "NOUN" ? { gender: "Masc" } : {},
			},
		},
		knowledgeState: { status: "Full", activity: "Idle" },
		personalAnnotation: "",
		knowledge: {
			translations: {
				en: [[{ kind: "Text", text: kind === "PRON" ? "he" : "dog" }]],
			},
		},
		knowledgeUpdatedAt: null,
		definitionText: { state: "Absent" },
		relations: [],
		relationsTruncated: false,
		grammaticalAlternatives: [],
		pendingRelations: [],
		structuralReferences: [],
		sourceContexts: {
			page: [
				{
					attestationId: "att-1" as Id<"attestations">,
					...sharedSource(sentenceId, memberSegmentIndices),
					memberTexts: ["Er"],
				},
			],
			continueCursor: "",
			isDone: true,
		},
	} as unknown as NoteDataFor<"Reading">;
}

function attestationFixture(
	kind: "PRON" | "NOUN",
	sentenceId: Id<"sentences">,
	memberSegmentIndices: readonly number[],
): NoteDataFor<"Attestation"> {
	return {
		kind: "Attestation",
		target: {
			kind: "Attestation",
			attestationId: "att-1" as Id<"attestations">,
		},
		source: sharedSource(sentenceId, memberSegmentIndices),
		presented: {
			unitKind: "Attestation",
			members: [{ attested: "Er", orthography: "Standard" }],
			valencyMembers: [],
			realizationCoverage: "Full",
			surface: {
				unitKind: "Surface",
				language: "de",
				normalizedSurface: kind === "PRON" ? "er" : "hund",
				spelling: { kind: "Standard" },
				lemma: {
					unitKind: "Lemma",
					language: "de",
					family: "Lexeme",
					kind,
					canonicalForm: kind === "PRON" ? "er" : "Hund",
					coreFeatures: {},
				},
				features: {},
			},
			fusions: [],
		},
		surfaceTarget: {
			kind: "Surface",
			language: "de",
			normalizedSurface: kind === "PRON" ? "er" : "hund",
		},
		reading: {
			emojiDescription: "👉",
			reflexive: null,
			valency: null,
			target: {
				kind: "Reading",
				readingId: "reading-1" as Id<"readings">,
			},
		},
	} as unknown as NoteDataFor<"Attestation">;
}

test("selecting reader text mounts the floating Translate pill, pointerdown triggers translation, collapsing hides it, and Opt+T still works", async () => {
	const actionCalls: unknown[] = [];
	let resolveAction:
		| ((value: {
				kind: "Translated";
				translations: { language: "en"; translation: string }[];
		  }) => void)
		| undefined;

	function SelectionHarness() {
		const reader = useRef<HTMLDivElement>(null);
		return (
			<SelectionTranslation scrollId="scroll-1" reader={reader}>
				<div ref={reader} data-slot="text-reader">
					<article>
						<ReaderSentence
							sentence={sentences[0] as ReaderSentenceData}
							selectedSegmentKey={null}
							onSegmentClick={() => {}}
						/>
					</article>
				</div>
			</SelectionTranslation>
		);
	}

	const view = render(
		withProviders(<SelectionHarness />, enOnlySettings, {
			action: ((_ref: unknown, args: unknown) => {
				actionCalls.push(args);
				return new Promise((resolve) => {
					resolveAction = resolve;
				});
			}) as ConvexReactClient["action"],
		}),
	);

	selectDerHund(view.container);
	const pill = document.body.querySelector<HTMLButtonElement>(
		'[data-slot="selection-translate-button"]',
	);
	expect(pill?.textContent).toBe("Translate");

	// Collapsing the selection hides the pill cleanly.
	act(() => {
		window.getSelection()?.removeAllRanges();
		document.dispatchEvent(new Event("selectionchange"));
	});
	expect(
		document.body.querySelector('[data-slot="selection-translate-button"]'),
	).toBeNull();

	// Re-selecting mounts the pill; outside pointerdown hides it, and touchend shows it again.
	const { second } = selectDerHund(view.container);
	act(() => {
		window.dispatchEvent(
			new PointerEvent("pointerdown", { bubbles: true }),
		);
	});
	expect(
		document.body.querySelector('[data-slot="selection-translate-button"]'),
	).toBeNull();

	act(() => {
		fireEvent.touchEnd(second);
	});
	const pillAfterTouch = document.body.querySelector<HTMLButtonElement>(
		'[data-slot="selection-translate-button"]',
	);
	expect(pillAfterTouch).not.toBeNull();

	// Pointerdown prevents default before browser collapses selection and opens Loading gloss.
	const pointerDownEvent = new PointerEvent("pointerdown", {
		bubbles: true,
		cancelable: true,
	});
	act(() => {
		pillAfterTouch?.dispatchEvent(pointerDownEvent);
	});
	expect(pointerDownEvent.defaultPrevented).toBe(true);
	expect(
		document.body.querySelector('[data-slot="selection-translate-button"]'),
	).toBeNull();
	expect(
		document.body
			.querySelector('[data-slot="selection-gloss"]')
			?.getAttribute("data-state"),
	).toBe("Loading");
	expect(actionCalls).toHaveLength(1);
	expect(actionCalls[0]).toMatchObject({
		startSentenceId: "s1",
		endSentenceId: "s1",
		startOffset: 0,
		endOffset: 8,
		selectedText: "Der Hund",
	});

	await act(async () => {
		resolveAction?.({
			kind: "Translated",
			translations: [{ language: "en", translation: "the dog" }],
		});
	});
	await waitFor(() => {
		const gloss = document.body.querySelector(
			'[data-slot="selection-gloss"]',
		);
		expect(gloss?.getAttribute("data-state")).toBe("Translated");
		expect(gloss?.textContent).toContain("the dog");
	});

	// Escape dismisses the gloss, and Opt+T still works (serving from session cache).
	act(() => {
		window.dispatchEvent(
			new KeyboardEvent("keydown", {
				key: "Escape",
				bubbles: true,
				cancelable: true,
			}),
		);
	});
	expect(
		document.body.querySelector('[data-slot="selection-gloss"]'),
	).toBeNull();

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
	expect(
		document.body
			.querySelector('[data-slot="selection-gloss"]')
			?.getAttribute("data-state"),
	).toBe("Translated");
});

test("explainPronounRequestAtom activates sticky pen marks without holding Cmd/Ctrl, and Escape or outside tap dismisses them", async () => {
	function CrossTreeContent() {
		const reader = useRef<HTMLDivElement>(null);
		const requestExplain = useAtomSet(explainPronounRequestAtom);
		return (
			<>
				<PronounExplainer scrollId="scroll-1" reader={reader}>
					<div ref={reader} data-scroller="">
						{sentences.map((sentence) => (
							<ReaderSentence
								key={sentence.sentenceId}
								sentence={sentence}
								selectedSegmentKey={null}
								onSegmentClick={() => {}}
							/>
						))}
					</div>
				</PronounExplainer>
				<button
					type="button"
					data-slot="pronoun-explain-trigger"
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
					Refers to…
				</button>
			</>
		);
	}

	const view = render(
		withProviders(<CrossTreeContent />, resolvedExplanation),
	);
	const trigger = view.getByRole("button", { name: "Refers to…" });

	// Dispatch cross-tree request without pressing Cmd or Ctrl.
	fireEvent.click(trigger);

	await waitFor(() => {
		const svg = document.querySelector('[data-slot="pen-marks"]');
		expect(svg?.getAttribute("data-sticky")).toBe("true");
		expect(svg?.querySelectorAll("[data-antecedent]").length).toBe(1);
	});
	expect(
		document
			.querySelector('[data-slot="pen-marks"] [data-antecedent]')
			?.getAttribute("data-antecedent"),
	).toBe("s1:2");

	// Escape dismisses sticky pen marks and consumes the key before bubble listeners.
	let bubbleHeardEscape = false;
	const onBubble = (event: KeyboardEvent) => {
		if (event.key === "Escape") bubbleHeardEscape = true;
	};
	window.addEventListener("keydown", onBubble);
	act(() => {
		window.dispatchEvent(
			new KeyboardEvent("keydown", {
				key: "Escape",
				bubbles: true,
				cancelable: true,
			}),
		);
	});
	window.removeEventListener("keydown", onBubble);
	expect(document.querySelector('[data-slot="pen-marks"]')).toBeNull();
	expect(bubbleHeardEscape).toBe(false);

	// Re-triggering (fresh nonce) activates again, and outside pointerdown dismisses it.
	fireEvent.click(trigger);
	await waitFor(() => {
		expect(
			document.querySelector('[data-slot="pen-marks"]'),
		).not.toBeNull();
	});
	act(() => {
		window.dispatchEvent(
			new PointerEvent("pointerdown", { bubbles: true }),
		);
	});
	expect(document.querySelector('[data-slot="pen-marks"]')).toBeNull();
});

test("touch long-press on a pronoun activates sticky marks, suppresses trailing click and contextmenu, and cancels on drift or early lift", async () => {
	const scheduled: {
		callback: () => void;
		delayMs: number;
		cancelled: boolean;
	}[] = [];
	const scheduler: LongPressScheduler = {
		schedule: (callback, delayMs) => {
			const entry = { callback, delayMs, cancelled: false };
			scheduled.push(entry);
			return () => {
				entry.cancelled = true;
			};
		},
	};
	const clicked: number[] = [];

	function TouchContent() {
		const reader = useRef<HTMLDivElement>(null);
		return (
			<PronounExplainer scrollId="scroll-1" reader={reader}>
				<div ref={reader} data-scroller="">
					{sentences.map((sentence) => (
						<ReaderSentence
							key={sentence.sentenceId}
							sentence={sentence}
							selectedSegmentKey={null}
							longPressScheduler={scheduler}
							onSegmentClick={(_, index) => {
								clicked.push(index);
							}}
						/>
					))}
				</div>
			</PronounExplainer>
		);
	}

	const view = render(withProviders(<TouchContent />, resolvedExplanation));
	const hund = view.getByText("Hund");
	const er = view.getByText("Er");

	// Non-pronoun touch and mouse pointerdown never schedule long-press.
	fireEvent.pointerDown(hund, {
		pointerType: "touch",
		pointerId: 1,
		clientX: 20,
		clientY: 20,
	});
	fireEvent.pointerDown(er, {
		pointerType: "mouse",
		pointerId: 2,
		clientX: 20,
		clientY: 20,
	});
	expect(scheduled).toHaveLength(0);

	// Drift > 8px cancels the pending long-press.
	fireEvent.pointerDown(er, {
		pointerType: "touch",
		pointerId: 3,
		clientX: 20,
		clientY: 20,
	});
	expect(scheduled[0]?.delayMs).toBe(450);
	fireEvent.pointerMove(er, {
		pointerType: "touch",
		pointerId: 3,
		clientX: 32,
		clientY: 20,
	});
	expect(scheduled[0]?.cancelled).toBe(true);

	// Early lift cancels long-press and lets normal tap open the Deck.
	fireEvent.pointerDown(er, {
		pointerType: "touch",
		pointerId: 4,
		clientX: 20,
		clientY: 20,
	});
	fireEvent.pointerUp(er, { pointerType: "touch", pointerId: 4 });
	expect(scheduled[1]?.cancelled).toBe(true);
	fireEvent.click(er);
	expect(clicked).toEqual([0]);

	// Full long-press activates sticky pen marks, blocks trailing click and contextmenu.
	fireEvent.pointerDown(er, {
		pointerType: "touch",
		pointerId: 5,
		clientX: 20,
		clientY: 20,
	});
	act(() => {
		scheduled[2]?.callback();
	});
	await waitFor(() => {
		expect(
			document
				.querySelector('[data-slot="pen-marks"]')
				?.getAttribute("data-sticky"),
		).toBe("true");
	});
	const contextEvent = new MouseEvent("contextmenu", {
		bubbles: true,
		cancelable: true,
	});
	er.dispatchEvent(contextEvent);
	expect(contextEvent.defaultPrevented).toBe(true);
	fireEvent.click(er);
	expect(clicked).toEqual([0]);
});

test("PRON Reading and Attestation Notes render Refers to… and dispatch the pronoun target, while NOUN Notes do not", async () => {
	const received: PronounExplainTarget[] = [];
	const pronReading = readingFixture("PRON", "s2" as Id<"sentences">, [0]);
	const nounReading = readingFixture("NOUN", "s1" as Id<"sentences">, [2]);
	const readingLayout = { order: ["Translations"], hidden: [] };

	const readingCaps = (
		note: NoteDataFor<"Reading">,
		presentation: "Card" | "Sheet",
	) => ({
		presentation,
		knowledgeSettings: enOnlySettings,
		sourceContexts: {
			items: note.sourceContexts.page,
			hasMore: false,
			isLoading: false,
			error: null,
			loadMore: null,
		},
		personalAnnotation: { isSaving: false, error: null, save: null },
		explainPronoun: (target: PronounExplainTarget) => {
			received.push(target);
		},
		follow: () => {},
	});

	for (const presentation of ["Card", "Sheet"] as const) {
		const pronView = render(
			withProviders(
				renderNote({
					noteData: pronReading,
					capabilities: readingCaps(pronReading, presentation),
				}),
				readingLayout,
			),
		);
		fireEvent.click(
			await pronView.findByRole("button", { name: "Refers to…" }),
		);
		pronView.unmount();
	}
	expect(received).toEqual([
		{ sentenceId: "s2", pronoun: [0], segmentIndex: 0 },
		{ sentenceId: "s2", pronoun: [0], segmentIndex: 0 },
	]);

	const nounView = render(
		withProviders(
			renderNote({
				noteData: nounReading,
				capabilities: readingCaps(nounReading, "Card"),
			}),
			readingLayout,
		),
	);
	await nounView.findByText("Hund");
	expect(nounView.queryByRole("button", { name: "Refers to…" })).toBeNull();
	nounView.unmount();

	const attCaps = (clickedSegmentIndex?: number) => ({
		presentation: "Card" as const,
		...(clickedSegmentIndex === undefined ? {} : { clickedSegmentIndex }),
		pagination: {
			hasMore: false,
			isLoading: false,
			error: null,
			loadMore: null,
		},
		explainPronoun: (target: PronounExplainTarget) => {
			received.push(target);
		},
		follow: () => {},
	});

	const pronAttestation = attestationFixture(
		"PRON",
		"s9" as Id<"sentences">,
		[4, 2],
	);
	const attView = render(
		withProviders(
			renderNote({
				noteData: pronAttestation,
				capabilities: attCaps(4),
			}),
		),
	);
	fireEvent.click(attView.getByRole("button", { name: "Refers to…" }));
	expect(received[2]).toEqual({
		sentenceId: "s9",
		pronoun: [2, 4],
		segmentIndex: 4,
	});
	attView.unmount();

	const nounAttestation = attestationFixture(
		"NOUN",
		"s1" as Id<"sentences">,
		[2],
	);
	const nounAttView = render(
		withProviders(
			renderNote({
				noteData: nounAttestation,
				capabilities: attCaps(),
			}),
		),
	);
	expect(
		nounAttView.queryByRole("button", { name: "Refers to…" }),
	).toBeNull();
});
