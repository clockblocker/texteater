import { afterEach, describe, expect, test } from "bun:test";
import { RegistryContext } from "@effect/atom-react";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { ReactNode } from "react";
import type { Id } from "../../convex/_generated/dataModel";
import type { CodexEntry } from "../views/codex-entries";
import { SETTINGS } from "./application-menu";
import { paneChapterMenuAtom } from "./compass/pane-header-atoms";
import {
	activeScrollInspectorAtom,
	inspectorOpenAtom,
	type QuickFindMode,
	quickFindOpenAtom,
	sidebarDrawerOpenAtom,
	sidebarOpenAtom,
} from "./workspace-shell-atoms";
import type { WorkspaceSubject } from "./workspace-subject";

// Register happy-dom before react-dom and @testing-library/react evaluate
// `canUseDOM` and `ChangeEventPlugin` so controlled input `onChange` fires.
if (typeof document === "undefined") {
	GlobalRegistrator.register({ url: "http://localhost/" });
}

const { act, cleanup, fireEvent, render, waitFor, within } = await import(
	"@testing-library/react"
);
const { ThemeProvider } = await import("lego");
const { QuickFindDialog } = await import("./quick-find-dialog");

const SAMPLE_ENTRIES: readonly CodexEntry[] = [
	{
		kind: "Section",
		sectionId: "section-johannes" as Id<"sections">,
		language: "nl",
		title: "De kleine Johannes — Frederik van Eeden",
		status: "InProgress",
		scrollCount: 2,
		doneScrolls: 1,
		shelf: true,
	},
	{
		kind: "Scroll",
		scrollId: "scroll-kafka" as Id<"scrolls">,
		language: "de",
		title: "Vor dem Gesetz — Franz Kafka",
		preview: "Vor dem Gesetz — Franz Kafka",
		createdAt: 1_700_000_000_000,
		status: "NotStarted",
		shelf: true,
	},
	{
		kind: "Scroll",
		scrollId: "scroll-fixture" as Id<"scrolls">,
		language: "de",
		title: "Hidden E2E Fixture",
		preview: "Hidden E2E Fixture",
		createdAt: 1_700_000_000_001,
		status: "NotStarted",
		fixture: true,
	},
];

afterEach(() => {
	cleanup();
	localStorage.clear();
	delete document.documentElement.dataset.theme;
	document.documentElement.classList.remove("light", "dark");
});

function mountQuickFind({
	initialMode = "global",
	entries = SAMPLE_ENTRIES,
	guides = [],
	extra,
	configureRegistry,
}: {
	readonly initialMode?: QuickFindMode;
	readonly entries?: readonly CodexEntry[];
	readonly guides?: readonly Record<string, unknown>[];
	readonly extra?: ReactNode;
	readonly configureRegistry?: (registry: AtomRegistry.AtomRegistry) => void;
} = {}) {
	const registry = AtomRegistry.make();
	registry.set(quickFindOpenAtom, initialMode);
	configureRegistry?.(registry);

	const menuPicks: string[] = [];
	const navigated: WorkspaceSubject[] = [];
	const queryClient = new QueryClient({
		defaultOptions: {
			queries: {
				retry: false,
				queryFn: async ({ queryKey }) => {
					const name = String(queryKey[1] ?? "");
					if (name.includes("guides:listForLanguage")) {
						return guides;
					}
					return entries;
				},
			},
		},
	});

	render(
		<RegistryContext.Provider value={registry}>
			<QueryClientProvider client={queryClient}>
				<ThemeProvider
					defaultTheme="dark"
					storageKey="test-quick-find-theme"
				>
					{extra}
					<QuickFindDialog
						onSelectMenuItem={(item) => menuPicks.push(item)}
						onNavigate={(subject) => navigated.push(subject)}
					/>
				</ThemeProvider>
			</QueryClientProvider>
		</RegistryContext.Provider>,
	);

	return { registry, menuPicks, navigated, body: within(document.body) };
}

describe("QuickFindDialog", () => {
	test("renders nothing when quickFindOpenAtom is closed", () => {
		const { body } = mountQuickFind({ initialMode: "closed" });
		expect(
			body.queryByRole("searchbox", { name: "Quick find" }),
		).toBeNull();
	});

	test("filters Library entries, excludes fixtures, and opens selection on Enter", async () => {
		const { registry, navigated, body } = mountQuickFind({
			initialMode: "global",
		});
		const input = body.getByRole("searchbox", { name: "Quick find" });

		await waitFor(() =>
			expect(body.getByText("Vor dem Gesetz")).toBeTruthy(),
		);
		expect(body.queryByText("Hidden E2E Fixture")).toBeNull();

		fireEvent.change(input, { target: { value: "Gesetz" } });
		const match = body.getByRole("button", { name: /Vor dem Gesetz/ });
		expect(match.getAttribute("data-active")).toBe("true");
		expect(match.className).toContain("bg-surface-selected");

		fireEvent.keyDown(input, { key: "Enter" });
		expect(navigated).toEqual([
			{
				kind: "Scroll",
				target: {
					kind: "Scroll",
					scrollId: "scroll-kafka",
					title: "Vor dem Gesetz — Franz Kafka",
				},
			},
		]);
		expect(registry.get(quickFindOpenAtom)).toBe("closed");
	});

	test("supports ArrowDown, ArrowUp wrap-around, and Escape to close", async () => {
		const { registry, body } = mountQuickFind({ initialMode: "global" });
		const input = body.getByRole("searchbox", { name: "Quick find" });

		await waitFor(() =>
			expect(body.getByText("De kleine Johannes")).toBeTruthy(),
		);

		const items = () =>
			Array.from(
				document.querySelectorAll<HTMLButtonElement>(
					"[data-quick-find-item]",
				),
			);

		expect(items()[0]?.getAttribute("data-active")).toBe("true");
		fireEvent.keyDown(input, { key: "ArrowDown" });
		expect(items()[0]?.getAttribute("data-active")).toBeNull();
		expect(items()[1]?.getAttribute("data-active")).toBe("true");
		expect(items()[1]?.className).toContain("bg-surface-selected");

		fireEvent.keyDown(input, { key: "ArrowUp" });
		expect(items()[0]?.getAttribute("data-active")).toBe("true");

		fireEvent.keyDown(input, { key: "Escape" });
		expect(registry.get(quickFindOpenAtom)).toBe("closed");
		expect(
			body.queryByRole("searchbox", { name: "Quick find" }),
		).toBeNull();
	});

	test("scroll mode searches Contents & Notebook words and jumps to [data-sentence]", async () => {
		const pickedParts: string[] = [];
		const { registry, body } = mountQuickFind({
			initialMode: "scroll",
			extra: (
				<div>
					<p data-sentence="sent-42">Der Baum wächst am Fluss.</p>
				</div>
			),
			configureRegistry: (reg) => {
				reg.set(activeScrollInspectorAtom, {
					scrollId: "part-1",
					title: "Kapitel 1",
					sentenceCount: 10,
					headings: [
						{
							sentenceId: "sent-1",
							position: 0,
							text: "Einleitung",
						},
					],
					encounteredWords: [
						{
							attestationId: "att-1" as Id<"attestations">,
							sentenceId: "sent-42",
							segmentIndex: 1,
							text: "Baum",
							sentenceText: "Der Baum wächst am Fluss.",
						},
					],
				});
				reg.set(paneChapterMenuAtom, {
					currentScrollId: "part-1",
					parts: [
						{
							scrollId: "part-1",
							title: "Part 1 · 0:00–5:00",
							startMs: 0,
							endMs: 300_000,
						},
						{
							scrollId: "part-2",
							title: "Part 2 · 5:00–10:00",
							startMs: 300_000,
							endMs: 600_000,
						},
					],
					onSelectPart: (part) => pickedParts.push(part.scrollId),
				});
			},
		});

		const sentenceEl = document.querySelector<HTMLElement>(
			'[data-sentence="sent-42"]',
		);
		if (!sentenceEl) throw new Error("Expected test sentence element.");
		let scrolledWith: unknown = null;
		sentenceEl.scrollIntoView = (
			options?: boolean | ScrollIntoViewOptions,
		) => {
			scrolledWith = options;
		};

		const inTextButton = body.getByRole("button", {
			name: "In this text",
		});
		const allButton = body.getByRole("button", { name: "All" });
		expect(inTextButton.getAttribute("aria-pressed")).toBe("true");
		expect(allButton.getAttribute("aria-pressed")).toBe("false");

		// Contents and Notebook are visible; global commands stay scoped out.
		expect(body.getByText("Part 2")).toBeTruthy();
		expect(body.getByText("Einleitung")).toBeTruthy();
		expect(body.getByText("Baum")).toBeTruthy();
		expect(body.queryByText("Settings")).toBeNull();

		// Switching scope reveals global commands immediately.
		fireEvent.click(allButton);
		expect(registry.get(quickFindOpenAtom)).toBe("global");
		expect(body.getByText("Settings")).toBeTruthy();

		// Switch back to in-text mode and select a sibling part.
		fireEvent.click(inTextButton);
		fireEvent.click(body.getByRole("button", { name: /Part 2/ }));
		expect(pickedParts).toEqual(["part-2"]);
		expect(registry.get(quickFindOpenAtom)).toBe("closed");

		// Reopen in scroll mode, filter to the Notebook word, and jump via Enter.
		act(() => {
			registry.set(quickFindOpenAtom, "scroll");
		});
		const reopenedInput = await body.findByRole("searchbox", {
			name: "Quick find",
		});
		fireEvent.change(reopenedInput, { target: { value: "Baum" } });
		fireEvent.keyDown(reopenedInput, { key: "Enter" });
		expect(scrolledWith).toEqual({ block: "center", behavior: "auto" });
		expect(registry.get(quickFindOpenAtom)).toBe("closed");
	});

	test("executes Workspace and Theme commands", async () => {
		const { registry, menuPicks, body } = mountQuickFind({
			initialMode: "global",
		});
		const input = body.getByRole("searchbox", { name: "Quick find" });

		fireEvent.change(input, { target: { value: "Settings" } });
		fireEvent.keyDown(input, { key: "Enter" });
		expect(menuPicks).toEqual([SETTINGS]);
		expect(registry.get(quickFindOpenAtom)).toBe("closed");

		act(() => {
			registry.set(quickFindOpenAtom, "global");
		});
		const inspectorInput = await body.findByRole("searchbox", {
			name: "Quick find",
		});
		expect(registry.get(inspectorOpenAtom)).toBe(false);
		fireEvent.change(inspectorInput, {
			target: { value: "Toggle inspector" },
		});
		fireEvent.keyDown(inspectorInput, { key: "Enter" });
		expect(registry.get(inspectorOpenAtom)).toBe(true);

		act(() => {
			registry.set(quickFindOpenAtom, "global");
		});
		const sidebarInput = await body.findByRole("searchbox", {
			name: "Quick find",
		});
		const desktopSidebarBefore = registry.get(sidebarOpenAtom);
		const drawerBefore = registry.get(sidebarDrawerOpenAtom);
		fireEvent.change(sidebarInput, {
			target: { value: "Toggle sidebar" },
		});
		fireEvent.keyDown(sidebarInput, { key: "Enter" });
		const desktopChanged =
			registry.get(sidebarOpenAtom) !== desktopSidebarBefore;
		const drawerChanged =
			registry.get(sidebarDrawerOpenAtom) !== drawerBefore;
		expect(desktopChanged || drawerChanged).toBe(true);

		act(() => {
			registry.set(quickFindOpenAtom, "global");
		});
		const themeInput = await body.findByRole("searchbox", {
			name: "Quick find",
		});
		fireEvent.change(themeInput, { target: { value: "Theme: Paper" } });
		fireEvent.keyDown(themeInput, { key: "Enter" });
		expect(document.documentElement.dataset.theme).toBe("paper");
	});

	test("searches Grammar Reference guides by title or native term and opens Guide on Enter (ADR 0060)", async () => {
		const { navigated, body } = mountQuickFind({
			initialMode: "global",
			guides: [
				{
					guideId: "de/cat-case",
					language: "de",
					scope: "Grammar",
					locale: "en",
					title: "German Cases",
					oneLiner: "Four cases mark role, not word order.",
					hasAnchors: false,
					status: "Unseen",
					seenCount: 0,
					encounterCount: 4,
					taxonomy: {
						role: "category",
						order: 1,
						nativeTerm: "Kasus",
					},
				},
				{
					guideId: "de/case-acc",
					language: "de",
					scope: "Grammar",
					level: "A1",
					locale: "en",
					title: "Accusative",
					oneLiner: "Only masculine singular changes: der -> den.",
					hasAnchors: false,
					status: "Unseen",
					seenCount: 0,
					encounterCount: 2,
					taxonomy: {
						role: "feature",
						parentId: "de/cat-case",
						order: 2,
						nativeTerm: "Akkusativ",
					},
				},
			],
		});
		const input = body.getByRole("searchbox", { name: "Quick find" });
		await waitFor(() =>
			expect(body.getByText("German Cases")).toBeTruthy(),
		);

		fireEvent.change(input, { target: { value: "Akkusativ" } });
		const match = await body.findByRole("button", { name: /Accusative/ });
		expect(match.getAttribute("data-active")).toBe("true");
		fireEvent.keyDown(input, { key: "Enter" });
		expect(navigated).toEqual([
			{
				kind: "Guide",
				target: {
					kind: "Guide",
					guideId: "de/case-acc",
					title: "Accusative",
				},
			},
		]);
	});
});
