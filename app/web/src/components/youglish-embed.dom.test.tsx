import {
	afterAll,
	afterEach,
	beforeAll,
	describe,
	expect,
	test,
} from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import {
	resetYouglishWidgetApiLoaderForTests,
	YOUGLISH_ERROR_CODES,
	YOUGLISH_WIDGET_COMPONENTS,
	YOUGLISH_WIDGET_SCRIPT_URL,
	type YouglishWidgetInstance,
	type YouglishWidgetOptions,
} from "@/lib/youglish-widget-api";
import { type NoteDataFor, renderNote } from "@/notes";
import type { Id } from "../../convex/_generated/dataModel";
import { DEFAULT_KNOWLEDGE_SETTINGS } from "../../shared/knowledge-preferences";
import { DEFAULT_DE_READING_LANGUAGE_LAYOUT } from "../../shared/reading-block-layout";
import { YouglishEmbed } from "./youglish-embed";

type MockWidgetRecord = {
	readonly id: string;
	readonly options: YouglishWidgetOptions | undefined;
	readonly fetched: Array<{ query: string; lang: string; accent?: string }>;
	closed: boolean;
};

type TestWindow = Window & {
	YG?: {
		Widget?: new (
			element: HTMLElement | string,
			options?: YouglishWidgetOptions,
		) => YouglishWidgetInstance;
	};
	onYouglishAPIReady?: () => void;
};

const widgetRecords: MockWidgetRecord[] = [];

function installMockYouglishApi(options?: {
	readonly replaceOuterHtml?: boolean;
}) {
	const replaceOuterHtml = options?.replaceOuterHtml ?? true;
	const win = window as TestWindow;
	class FakeWidget implements YouglishWidgetInstance {
		readonly record: MockWidgetRecord;

		constructor(
			element: HTMLElement | string,
			opts?: YouglishWidgetOptions,
		) {
			const id = typeof element === "string" ? element : element.id;
			this.record = {
				id,
				options: opts,
				fetched: [],
				closed: false,
			};
			widgetRecords.push(this.record);
		}

		fetch(query: string, lang: string, accent?: string) {
			this.record.fetched.push({ query, lang, accent });
			const el = document.getElementById(this.record.id);
			if (el && replaceOuterHtml) {
				el.outerHTML = `<div id="${this.record.id}" class="ygContainer"><iframe class="ygFrame"></iframe></div>`;
			}
		}

		play() {}
		pause() {}
		replay() {}
		next() {}
		previous() {}

		close() {
			this.record.closed = true;
			const el = document.getElementById(this.record.id);
			if (!el) {
				throw new Error("Missing widget node on close");
			}
			el.innerHTML = "";
		}
	}

	win.YG = { Widget: FakeWidget };
}

function readingHeadingNote(
	canonicalForm = "Aufstieg",
	gender: "Masc" | "Fem" = "Masc",
): NoteDataFor<"Reading"> {
	return {
		kind: "Reading",
		target: { kind: "Reading", readingId: "reading-1" as Id<"readings"> },
		reading: {
			unitKind: "Reading",
			ownerKind: "Reading",
			ownerKey: `reading:${canonicalForm}`,
			readingId: "reading-1" as Id<"readings">,
			emojiDescription: "⛰️",
			lemma: {
				unitKind: "Lemma",
				ownerKind: "Lemma",
				ownerKey: `lemma:${canonicalForm}`,
				lemmaId: "lemma-1" as Id<"lemmas">,
				canonicalForm,
				language: "de",
				family: "Lexeme",
				kind: "NOUN",
				coreFeatures: { gender },
			},
		},
		knowledgeState: { status: "Full", activity: "Idle" },
		personalAnnotation: "",
		knowledge: {
			transcription: "ˈaʊ̯fʃtiːk",
		},
		knowledgeUpdatedAt: null,
		definitionText: { state: "Plain" },
		relations: [],
		relationsTruncated: false,
		grammaticalAlternatives: [],
		pendingRelations: [],
		structuralReferences: [],
		sourceLinks: [],
		sourceContexts: { page: [], continueCursor: "", isDone: true },
	};
}

function sheetCapabilities(presentation: "Card" | "Sheet" = "Sheet") {
	return {
		presentation,
		knowledgeSettings: DEFAULT_KNOWLEDGE_SETTINGS,
		sourceContexts: {
			items: [],
			hasMore: false,
			isLoading: false,
			error: null,
			loadMore: null,
		},
		personalAnnotation: { isSaving: false, error: null, save: null },
		follow: () => {},
	};
}

beforeAll(() => {
	GlobalRegistrator.register({
		url: "http://localhost/",
		settings: { handleDisabledFileLoadingAsSuccess: true },
	});
});

afterAll(async () => {
	await GlobalRegistrator.unregister();
});

afterEach(() => {
	cleanup();
	widgetRecords.length = 0;
	resetYouglishWidgetApiLoaderForTests();
	const win = window as TestWindow;
	delete win.YG;
	delete win.onYouglishAPIReady;
	document.documentElement.removeAttribute("data-theme");
	for (const script of document.querySelectorAll(
		`script[src="${YOUGLISH_WIDGET_SCRIPT_URL}"]`,
	)) {
		script.remove();
	}
});

describe("YouglishEmbed", () => {
	test("loads the YouGlish script lazily, mounts inside an imperative host, tracks clips, and cleans up safely after outerHTML replacement", async () => {
		document.documentElement.setAttribute("data-theme", "slate");
		let closedCount = 0;

		const view = render(
			<YouglishEmbed
				query="Aufstieg"
				languageName="german"
				externalHref="https://youglish.com/pronounce/Aufstieg/german"
				onClose={() => {
					closedCount += 1;
				}}
			/>,
		);

		expect(view.getByText("Loading YouGlish…")).toBeTruthy();

		const injectedScript = document.querySelector<HTMLScriptElement>(
			`script[src="${YOUGLISH_WIDGET_SCRIPT_URL}"]`,
		);
		expect(injectedScript).not.toBeNull();

		await act(async () => {
			installMockYouglishApi({ replaceOuterHtml: true });
			(window as TestWindow).onYouglishAPIReady?.();
		});

		expect(widgetRecords).toHaveLength(1);
		const record = widgetRecords[0];
		expect(record).toBeDefined();
		if (!record) return;
		expect(record.fetched).toEqual([
			{ query: "Aufstieg", lang: "german", accent: undefined },
		]);
		expect(record.options?.components).toBe(YOUGLISH_WIDGET_COMPONENTS);
		expect(record.options?.backgroundColor).toBe("#272d32");
		expect(record.options?.autoStart).toBe(1);

		await act(async () => {
			record.options?.events?.onFetchDone?.({ totalResult: 42 });
		});

		expect(view.queryByText("Loading YouGlish…")).toBeNull();
		expect(
			view.container.querySelector('[data-slot="youglish-track-count"]')
				?.textContent,
		).toBe("1 / 42");

		await act(async () => {
			record.options?.events?.onVideoChange?.({ trackNumber: 3 });
		});
		expect(
			view.container.querySelector('[data-slot="youglish-track-count"]')
				?.textContent,
		).toBe("3 / 42");

		const externalLink = view.container.querySelector<HTMLAnchorElement>(
			'[data-slot="youglish-link"]',
		);
		expect(externalLink?.getAttribute("href")).toBe(
			"https://youglish.com/pronounce/Aufstieg/german",
		);

		fireEvent.click(view.getByRole("button", { name: "Close YouGlish" }));
		expect(closedCount).toBe(1);

		view.unmount();
		expect(record.closed).toBe(true);
	});

	test("shows an empty state when YouGlish reports zero clips", async () => {
		installMockYouglishApi();
		const view = render(
			<YouglishEmbed
				query="Unwort"
				languageName="german"
				externalHref="https://youglish.com/pronounce/Unwort/german"
				onClose={() => {}}
			/>,
		);

		await act(async () => {
			await Promise.resolve();
		});

		const record = widgetRecords[0];
		expect(record).toBeDefined();
		if (!record) return;
		await act(async () => {
			record.options?.events?.onFetchDone?.({ totalResult: 0 });
		});

		expect(
			view.getByText("No YouGlish clips found for “Unwort”."),
		).toBeTruthy();
		expect(record.closed).toBe(true);
	});

	test("recovers via Try again after a widget error", async () => {
		installMockYouglishApi();
		const view = render(
			<YouglishEmbed
				query="Komma"
				languageName="german"
				externalHref="https://youglish.com/pronounce/Komma/german"
				onClose={() => {}}
			/>,
		);

		await act(async () => {
			await Promise.resolve();
		});

		const firstRecord = widgetRecords[0];
		expect(firstRecord).toBeDefined();
		if (!firstRecord) return;
		await act(async () => {
			firstRecord.options?.events?.onError?.({
				code: YOUGLISH_ERROR_CODES.TIMEOUT,
			});
		});

		expect(
			view.getByText("YouGlish took too long to respond."),
		).toBeTruthy();

		await act(async () => {
			fireEvent.click(view.getByRole("button", { name: "Try again" }));
		});

		expect(widgetRecords).toHaveLength(2);
		expect(widgetRecords[1]?.fetched).toEqual([
			{ query: "Komma", lang: "german", accent: undefined },
		]);
	});
});

describe("ReadingSubHeader YouGlish toggle", () => {
	test("keeps YouGlish collapsed until clicked, strips article for lookup, and auto-closes on citation change", async () => {
		installMockYouglishApi();
		const queryClient = new QueryClient({
			defaultOptions: {
				queries: {
					retry: false,
					queryFn: async () => DEFAULT_DE_READING_LANGUAGE_LAYOUT,
				},
			},
		});
		const view = render(
			<QueryClientProvider client={queryClient}>
				{renderNote({
					noteData: readingHeadingNote("Aufstieg", "Masc"),
					capabilities: sheetCapabilities("Sheet"),
				})}
			</QueryClientProvider>,
		);

		expect(
			view.container.querySelector('[data-slot="youglish-embed"]'),
		).toBeNull();
		expect(widgetRecords).toHaveLength(0);

		const toggle = view.getByRole("button", {
			name: "Hear Aufstieg on YouGlish",
		});
		expect(toggle.getAttribute("aria-expanded")).toBe("false");

		await act(async () => {
			fireEvent.click(toggle);
		});

		expect(toggle.getAttribute("aria-expanded")).toBe("true");
		expect(
			view.container.querySelector('[data-slot="youglish-embed"]'),
		).not.toBeNull();
		expect(widgetRecords).toHaveLength(1);
		expect(widgetRecords[0]?.fetched).toEqual([
			{ query: "Aufstieg", lang: "german", accent: undefined },
		]);

		// Navigating to another citation auto-closes the embed so it never burns quota uninvited.
		view.rerender(
			<QueryClientProvider client={queryClient}>
				{renderNote({
					noteData: readingHeadingNote("Dämmerung", "Fem"),
					capabilities: sheetCapabilities("Sheet"),
				})}
			</QueryClientProvider>,
		);

		expect(
			view.container.querySelector('[data-slot="youglish-embed"]'),
		).toBeNull();
		expect(widgetRecords[0]?.closed).toBe(true);
	});
});
