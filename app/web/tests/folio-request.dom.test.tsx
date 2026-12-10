import "./support/dom";
import { afterEach, expect, jest, test } from "bun:test";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, waitFor } from "@testing-library/react";
import { ConvexProvider, type ConvexReactClient } from "convex/react";
import type { Id } from "../convex/_generated/dataModel";
import { anonymousVisitorIdAtom } from "../src/hooks/anonymous-visitor-atoms";
import {
	FOLIO_AWAKEN_CONFIRM_MS,
	FolioRequest,
	FolioRescueChip,
	folioBySentence,
	folioOpenings,
} from "../src/views/folio-request";
import { renderWithAtoms } from "./support/atoms";

/*
 * The editorial folio divider control (#1216): where the reader places it,
 * how it transitions through idle -> running -> awakened -> retired (0px shift)
 * and failed -> retry, and how mid-folio tap rescue activates a scrolled folio.
 */

type State = "Unprocessed" | "Processing" | "Processed" | "Failed";

const folio = (index: number, start: number, end: number, state: State) => ({
	folioId: `folio-${index.toString()}` as Id<"folios">,
	start,
	end,
	state,
});

/** A Convex client whose every mutation is answered by `mutation`. */
function convexClient(
	mutation: (args: unknown) => Promise<unknown>,
): ConvexReactClient {
	const client: Pick<ConvexReactClient, "mutation"> = {
		mutation: (_reference, args) => mutation(args),
	};
	return client as ConvexReactClient;
}

function testQueryClient() {
	return new QueryClient({
		defaultOptions: {
			queries: { retry: false, queryFn: async () => undefined },
		},
	});
}

const visitor = {
	initialValues: [[anonymousVisitorIdAtom, "visitor-1"]],
} as const;

afterEach(() => {
	jest.useRealTimers();
});

test("each Folio not processed opens at its first loaded Sentence, and retained Folios stay mounted after processing", () => {
	const sentences = [3, 4, 5, 6, 7, 8, 9].map((position) => ({
		sentenceId: `s${position.toString()}`,
		position,
	}));
	const folios = [
		folio(0, 0, 5, "Unprocessed"),
		folio(1, 5, 7, "Processed"),
		folio(2, 7, 9, "Failed"),
		folio(3, 9, 12, "Processing"),
	];
	const openings = folioOpenings(sentences, folios);
	expect(
		[...openings].map(([sentenceId, { folioId }]) => [sentenceId, folioId]),
	).toEqual([
		// Its start is not loaded: it opens where it begins to show.
		["s3", "folio-0"],
		["s7", "folio-2"],
		["s9", "folio-3"],
	]);
	// Retaining a just-processed Folio keeps its divider mounted for confirmation & zero-shift retirement.
	const withRetained = folioOpenings(sentences, folios, new Set(["folio-1"]));
	expect(
		[...withRetained].map(([sentenceId, { folioId }]) => [
			sentenceId,
			folioId,
		]),
	).toEqual([
		["s3", "folio-0"],
		["s5", "folio-1"],
		["s7", "folio-2"],
		["s9", "folio-3"],
	]);
	expect(folioOpenings(sentences, undefined).size).toBe(0);

	const bySentence = folioBySentence(sentences, folios);
	expect(bySentence.get("s4")?.folioId).toBe(folios[0]?.folioId);
	expect(bySentence.get("s6")?.folioId).toBe(folios[1]?.folioId);
	expect(bySentence.get("s9")?.folioId).toBe(folios[3]?.folioId);
});

test("asking runs at once, failed folios offer accessible retry, and Processed plays the awakened -> retired beat", async () => {
	jest.useFakeTimers();
	const asked: unknown[] = [];
	const activated: string[] = [];
	const awakened: string[] = [];
	const client = convexClient(async (args) => {
		asked.push(args);
		return null;
	});
	const queries = testQueryClient();
	const control = (state: State) => (
		<QueryClientProvider client={queries}>
			<ConvexProvider client={client}>
				<FolioRequest
					folio={folio(0, 0, 5, state)}
					onActivate={(id) => activated.push(id)}
					onAwakened={(id) => awakened.push(id)}
				/>
			</ConvexProvider>
		</QueryClientProvider>
	);
	const view = renderWithAtoms(control("Unprocessed"), visitor);
	fireEvent.click(
		view.getByRole("button", { name: "Make this passage clickable" }),
	);
	expect(asked).toEqual([{ folioId: "folio-0", visitorId: "visitor-1" }]);
	expect(activated).toEqual(["folio-0"]);
	const running = view.getByRole("button", {
		name: "Making this passage clickable…",
	});
	expect(running.getAttribute("aria-disabled")).toBe("true");
	expect(
		view.container.querySelector('[data-slot="folio-rail-sheen"]'),
	).toBeTruthy();

	view.rerender(control("Processing"));
	fireEvent.click(running);
	expect(asked).toHaveLength(1);

	view.rerender(control("Failed"));
	expect(
		view.getByText("Couldn’t make this passage clickable."),
	).toBeTruthy();
	fireEvent.click(
		view.getByRole("button", {
			name: "Try again to make this passage clickable",
		}),
	);
	expect(asked).toHaveLength(2);
	expect(
		view.getByRole("button", { name: "Making this passage clickable…" }),
	).toBeTruthy();

	view.rerender(control("Processed"));
	expect(awakened).toEqual(["folio-0"]);
	const root = view.container.querySelector('[data-slot="folio-request"]');
	expect(root?.getAttribute("data-state")).toBe("awakened");
	expect(
		view.getByRole("button", { name: "Passage clickable" }),
	).toBeTruthy();
	expect(
		view.container.querySelector('[data-slot="folio-rail-fill"]'),
	).toBeTruthy();
	expect(view.getByRole("status").textContent).toBe(
		"This passage is now clickable.",
	);

	act(() => {
		jest.advanceTimersByTime(FOLIO_AWAKEN_CONFIRM_MS + 10);
	});
	expect(root?.getAttribute("data-state")).toBe("retired");
	const retiredPill = view.container.querySelector(
		'[data-slot="folio-pill"]',
	);
	expect(retiredPill?.getAttribute("aria-hidden")).toBe("true");
	// Retiring pill keeps its confirmed label frozen during fade-out (never swaps back to idle copy).
	expect(retiredPill?.textContent).toBe("Passage clickable");
});

test("a refused request shows as failed", async () => {
	const client = convexClient(() => Promise.reject(new Error("offline")));
	const queries = testQueryClient();
	const view = renderWithAtoms(
		<QueryClientProvider client={queries}>
			<ConvexProvider client={client}>
				<FolioRequest folio={folio(0, 0, 5, "Unprocessed")} />
			</ConvexProvider>
		</QueryClientProvider>,
		visitor,
	);
	fireEvent.click(
		view.getByRole("button", { name: "Make this passage clickable" }),
	);
	expect(
		await view.findByRole("button", {
			name: "Try again to make this passage clickable",
		}),
	).toBeTruthy();
});

test("FolioRescueChip activates an off-screen folio and dismisses cleanly", async () => {
	const asked: unknown[] = [];
	const dismissed: number[] = [];
	const client = convexClient(async (args) => {
		asked.push(args);
		return null;
	});
	const queries = testQueryClient();
	const view = renderWithAtoms(
		<QueryClientProvider client={queries}>
			<ConvexProvider client={client}>
				<FolioRescueChip
					folio={folio(2, 10, 20, "Unprocessed")}
					onDismiss={() => dismissed.push(1)}
				/>
			</ConvexProvider>
		</QueryClientProvider>,
		visitor,
	);
	fireEvent.click(
		view.getByRole("button", { name: "Make this passage clickable" }),
	);
	expect(asked).toEqual([{ folioId: "folio-2", visitorId: "visitor-1" }]);
	await waitFor(() => {
		expect(dismissed).toHaveLength(1);
	});
});
