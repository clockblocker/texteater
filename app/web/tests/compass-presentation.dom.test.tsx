import "./support/dom";
import { describe, expect, test } from "bun:test";
import { act, fireEvent, render, waitFor } from "@testing-library/react";
import {
	createWorkspace,
	type PlacementStyle,
	type WorkspaceCommand,
	type WorkspaceState,
	workspaceReducer,
} from "compass";
import { StrictMode, useCallback, useRef, useState } from "react";
import { PresentationLayout } from "../src/presentation/presentation-content";
import { Compass } from "../src/workspace/compass/compass";
import type { SubjectRenderer } from "../src/workspace/compass/subject";
import { useCardSlotMotion } from "../src/workspace/compass/use-card-slot-motion";
import type { CompassWorkspace } from "../src/workspace/compass/use-compass-workspace";

type TestSubject = {
	readonly id: string;
	readonly label: string;
};

const RENDERER: SubjectRenderer<TestSubject> = {
	label: (subject) => subject.label,
	columnRem: () => 40,
	render: (subject, view) => (
		<PresentationLayout heading={<h1>{subject.label}</h1>}>
			<div>
				<button
					type="button"
					data-trigger-cover={subject.id}
					onClick={() =>
						view.follow({ id: "cover-1", label: "Marktplatz" })
					}
				>
					Open Cover
				</button>
				<button
					type="button"
					data-trigger-deck={subject.id}
					onClick={(event) =>
						view.deal(
							"word-1",
							[
								{
									subject: {
										id: "card-1",
										label: "Marktplatz",
									},
								},
								{
									subject: {
										id: "card-2",
										label: "Markt",
									},
								},
							],
							event.currentTarget,
						)
					}
				>
					Deal Deck
				</button>
				<textarea aria-label={`Notes for ${subject.label}`} />
			</div>
		</PresentationLayout>
	),
};

function TestCompassHost() {
	const initial = workspaceReducer(
		workspaceReducer(createWorkspace<TestSubject>(), {
			type: "StepUp",
			to: { kind: "MenuItem", item: "library" },
		}),
		{
			type: "StepUp",
			to: { kind: "Sheet", subject: { id: "ground-1", label: "Reader" } },
		},
	);
	const [state, setState] = useState(initial);
	const stateRef = useRef(state);
	stateRef.current = state;

	const dispatch = useCallback((command: WorkspaceCommand<TestSubject>) => {
		const next = workspaceReducer(stateRef.current, command);
		stateRef.current = next;
		setState(next);
		return next;
	}, []);

	const reset = useCallback((next: WorkspaceState<TestSubject>) => {
		stateRef.current = next;
		setState(next);
	}, []);

	const workspace: CompassWorkspace<TestSubject> = {
		state,
		current: () => stateRef.current,
		dispatch,
		reset,
	};

	return (
		<Compass
			workspace={workspace}
			renderer={RENDERER}
			menu={[{ key: "library", label: "Library" }]}
			renderMenuItem={() => null}
		/>
	);
}

describe("Compass scrims, modal A11y, and focus craft", () => {
	test("keeps inline Decks scrim-free, dims Covers with CoverScrim, isolates covered Ground, and manages Cover focus", async () => {
		const view = render(<TestCompassHost />);
		const frame =
			view.container.querySelector<HTMLElement>("[data-deck-frame]");
		const ground = view.container.querySelector<HTMLElement>(
			'[data-presentation="ground"]',
		);
		const coverScrim = view.container.querySelector<HTMLElement>(
			'[data-scrim="cover"]',
		);
		if (!frame || !ground || !coverScrim) {
			throw new Error("Expected frame, ground, and Cover scrim.");
		}

		// At rest: frame & pane use overflow-clip (never overflow-hidden) so scrollTop stays locked at 0.
		const pane =
			view.container.querySelector<HTMLElement>("[data-deck-pane]");
		expect(frame.className).toContain("overflow-clip");
		expect(frame.className).not.toContain("overflow-hidden");
		expect(pane?.className).toContain("overflow-clip");
		expect(pane?.className).not.toContain("overflow-hidden");

		// Inline Decks never render a dimming backdrop scrim; CoverScrim stays invisible at rest.
		expect(view.container.querySelector('[data-scrim="deck"]')).toBeNull();
		expect(coverScrim.className).toContain("bg-[var(--scrim-cover)]");
		expect(coverScrim.className).toContain("opacity-0");
		expect(ground.hasAttribute("inert")).toBe(false);
		expect(ground.getAttribute("aria-hidden")).toBeNull();

		// Deal a Deck: Ground stays un-dimmed and Card KeyHandles expose Open / Front / Close.
		const dealButton = view.container.querySelector<HTMLButtonElement>(
			'[data-trigger-deck="ground-1"]',
		);
		if (!dealButton) throw new Error("Missing deal button.");
		fireEvent.click(dealButton);
		expect(view.container.querySelector('[data-scrim="deck"]')).toBeNull();
		expect(
			view.container.querySelectorAll('[data-form="card"]').length,
		).toBe(2);
		expect(coverScrim.className).toContain("opacity-0");

		const openHandle = view.container.querySelector<HTMLButtonElement>(
			'[data-form="card"][data-place="open"] [data-key-handle="open"]',
		);
		const closeHandle = view.container.querySelector<HTMLButtonElement>(
			'[data-form="card"][data-place="open"] [data-key-handle="close"]',
		);
		const frontHandle = view.container.querySelector<HTMLButtonElement>(
			'[data-form="card"][data-place="above"] [data-key-handle="front"]',
		);
		expect(openHandle?.className).toContain("rounded-sm");
		expect(openHandle?.parentElement?.className).toContain("top-2");
		expect(closeHandle).not.toBeNull();
		expect(frontHandle).not.toBeNull();

		// Pressing Front brings the rear Tail Card to the front.
		if (!frontHandle) throw new Error("Missing front handle.");
		fireEvent.click(frontHandle);
		expect(
			view.container
				.querySelector('[data-form="card"][data-place="open"]')
				?.getAttribute("aria-label"),
		).toBe("Markt card");

		// Escape dismisses a live Deck instantaneously even after pointer-click blur moves focus to document.body.
		dealButton.blur();
		fireEvent.keyDown(window, { key: "Escape" });
		expect(view.container.querySelector('[data-form="card"]')).toBeNull();

		// External focused controls outside Compass still own Escape.
		fireEvent.click(dealButton);
		const externalInput = document.createElement("input");
		document.body.appendChild(externalInput);
		externalInput.focus();
		fireEvent.keyDown(window, { key: "Escape" });
		expect(
			view.container.querySelector('[data-form="card"]'),
		).not.toBeNull();
		externalInput.remove();

		// Escape with focus inside Compass dismisses cleanly too.
		dealButton.focus();
		fireEvent.keyDown(window, { key: "Escape" });
		expect(view.container.querySelector('[data-form="card"]')).toBeNull();

		// Re-deal Deck before opening Cover so Cover collapse tests continue identically.
		fireEvent.click(dealButton);
		expect(
			view.container.querySelector('[data-form="card"]'),
		).not.toBeNull();

		// Open a Cover from a focused trigger on Ground.
		const openCoverButton = view.container.querySelector<HTMLButtonElement>(
			'[data-trigger-cover="ground-1"]',
		);
		if (!openCoverButton) throw new Error("Missing open cover button.");
		openCoverButton.focus();
		expect(document.activeElement).toBe(openCoverButton);
		fireEvent.click(openCoverButton);

		const cover = view.container.querySelector<HTMLElement>(
			'[data-presentation="cover"]',
		);
		if (!cover) throw new Error("Expected open Cover.");

		// Cover mounts outside the Deck layer with real surface/border (zero aperture morph).
		expect(cover.closest("[data-deck-layer]")).toBeNull();
		expect(cover.dataset.apertureMorph).toBeUndefined();
		const deckLayer =
			view.container.querySelector<HTMLElement>("[data-deck-layer]");
		expect(deckLayer?.dataset.covered).toBe("true");
		expect(deckLayer?.hasAttribute("inert")).toBe(true);
		expect(view.container.querySelector('[data-form="card"]')).toBeNull();
		expect(
			view.container.querySelector('[data-form="covered-card"]'),
		).not.toBeNull();

		// Cover scrim dims and captures outside clicks; Ground is isolated via inert + aria-hidden.
		expect(coverScrim.className).toContain("opacity-100");
		expect(coverScrim.className).toContain("pointer-events-auto");
		expect(coverScrim.className).toContain("overscroll-contain");
		expect(ground.hasAttribute("inert")).toBe(true);
		expect(ground.getAttribute("aria-hidden")).toBe("true");
		// Focus moved into the newly opened Cover.
		expect(document.activeElement).toBe(cover);

		// Chrome buttons expose 44px pseudo hit targets and fine-pointer hover guard; Covers never expose Lift.
		const clearButton = cover.querySelector<HTMLButtonElement>(
			'[data-heading-chrome="clear"]',
		);
		expect(clearButton?.className).toContain("after:-inset-1.5");
		expect(clearButton?.className).toContain("touch-manipulation");
		expect(clearButton?.className).toContain("disabled:text-ink-faint/75");
		expect(clearButton?.className).toContain(
			"[@media(hover:hover)_and_(pointer:fine)]:enabled:hover:bg-destructive/12",
		);
		expect(cover.querySelector('[data-key-handle="lift"]')).toBeNull();

		// Clicking an interactive textarea inside the Cover does not lose focus to [data-deck-frame].
		const textarea = cover.querySelector<HTMLTextAreaElement>("textarea");
		if (!textarea) throw new Error("Missing cover textarea.");
		textarea.focus();
		fireEvent.pointerDown(textarea, { button: 0, pointerId: 1 });
		expect(document.activeElement).toBe(textarea);

		// Clicking the Cover scrim dismisses Covers, restores Ground & focus on Frame 0, and unmounts after exit.
		fireEvent.pointerDown(coverScrim, {
			button: 0,
			pointerId: 2,
			clientX: 10,
			clientY: 10,
		});
		fireEvent.pointerUp(coverScrim, {
			button: 0,
			pointerId: 2,
			clientX: 10,
			clientY: 10,
		});
		fireEvent.click(coverScrim);
		await act(async () => {
			await Promise.resolve();
		});

		expect(
			view.container.querySelector(
				'[data-presentation="cover"]:not([data-exiting="true"])',
			),
		).toBeNull();
		expect(ground.hasAttribute("inert")).toBe(false);
		expect(ground.getAttribute("aria-hidden")).toBeNull();
		expect(document.activeElement).toBe(openCoverButton);
		expect(deckLayer?.dataset.covered).toBeUndefined();
		expect(
			view.container.querySelector('[data-form="card"]'),
		).not.toBeNull();

		await waitFor(
			() => {
				expect(
					view.container.querySelectorAll(
						'[data-presentation="cover"]',
					).length,
				).toBe(0);
			},
			{ timeout: 600 },
		);
	});

	test("useCardSlotMotion settles FLIP slot offsets cleanly under React StrictMode", async () => {
		const SLOT_A: PlacementStyle = {
			insetInlineStart: "216px",
			top: "120px",
			width: "416px",
			height: "384px",
		};
		const SLOT_B: PlacementStyle = {
			insetInlineStart: "456px",
			top: "288px",
			width: "416px",
			height: "384px",
		};
		const probe: {
			latestShownX: (() => number) | null;
			latestShownY: (() => number) | null;
			shiftSlot: (() => void) | null;
		} = {
			latestShownX: null,
			latestShownY: null,
			shiftSlot: null,
		};

		function SlotProbe() {
			const [place, setPlace] = useState<PlacementStyle>(SLOT_A);
			const ref = useRef<HTMLDivElement | null>(null);
			probe.shiftSlot = () => setPlace(SLOT_B);
			const motion = useCardSlotMotion({
				element: ref,
				place,
				covered: false,
				reduce: false,
				MORPH: { duration: 0.04, ease: "linear" },
				restScale: place === SLOT_B ? 1 : 0.97,
				originY: 0.5,
			});
			probe.latestShownX = () => motion.shownX.get();
			probe.latestShownY = () => motion.shownY.get();
			return (
				<div
					ref={ref}
					style={{
						position: "absolute",
						left: place.insetInlineStart,
						top: place.top,
						width: place.width,
						height: place.height,
					}}
				/>
			);
		}

		render(
			<StrictMode>
				<SlotProbe />
			</StrictMode>,
		);

		act(() => {
			probe.shiftSlot?.();
		});

		await waitFor(
			() => {
				expect(Math.abs(probe.latestShownX?.() ?? 999)).toBeLessThan(1);
				expect(Math.abs(probe.latestShownY?.() ?? 999)).toBeLessThan(1);
			},
			{ timeout: 500 },
		);
	});

	test("Escape collapses an open Cover and a plain click on its Heading keeps it open", () => {
		const view = render(<TestCompassHost />);
		const openCoverButton = view.container.querySelector<HTMLButtonElement>(
			'[data-trigger-cover="ground-1"]',
		);
		if (!openCoverButton) throw new Error("Missing open cover button.");
		fireEvent.click(openCoverButton);

		const cover = view.container.querySelector<HTMLElement>(
			'[data-presentation="cover"]',
		);
		const heading = cover?.querySelector<HTMLElement>("[data-heading]");
		if (!cover || !heading) throw new Error("Expected open Cover heading.");

		/* Pressing and releasing on the Cover Heading keeps the Cover open. */
		fireEvent.pointerDown(heading, {
			button: 0,
			pointerId: 7,
			clientX: 200,
			clientY: 40,
		});
		fireEvent.pointerMove(heading, {
			pointerId: 7,
			clientX: 203,
			clientY: 42,
		});
		fireEvent.pointerUp(heading, {
			pointerId: 7,
			clientX: 203,
			clientY: 42,
		});
		expect(
			view.container.querySelector('[data-presentation="cover"]'),
		).not.toBeNull();

		/* Pressing Escape dismisses the top Cover when no Deck is on top of it. */
		fireEvent.keyDown(window, { key: "Escape" });
		expect(
			view.container.querySelector('[data-presentation="cover"]'),
		).toBeNull();
	});
});
