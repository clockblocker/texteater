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
import { Compass } from "../src/workspace/compass/compass";
import { useContentMotion } from "../src/workspace/compass/content-motion";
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
	render: (subject, view, part) => {
		if (part === "heading") return <h1>{subject.label}</h1>;
		return (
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
							],
							event.currentTarget,
						)
					}
				>
					Deal Deck
				</button>
			</div>
		);
	},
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

describe("Compass Rising Sheet Cover presence and tail reconciliation", () => {
	test("useCardSlotMotion snaps reduced-motion slot changes and useContentMotion keeps form synced across sibling reorder in StrictMode", async () => {
		const SLOT_OPEN: PlacementStyle = {
			insetInlineStart: "216px",
			top: "120px",
			width: "416px",
			height: "384px",
		};
		const SLOT_TAIL: PlacementStyle = {
			insetInlineStart: "216px",
			top: "64px",
			width: "416px",
			height: "384px",
		};
		const probe: {
			scale: (() => number) | null;
			surfaceStyle: Record<string, unknown> | null;
			toggle: (() => void) | null;
		} = {
			scale: null,
			surfaceStyle: null,
			toggle: null,
		};

		function NoteItem({ asOpen }: { readonly asOpen: boolean }) {
			const ref = useRef<HTMLDivElement | null>(null);
			const place = asOpen ? SLOT_OPEN : SLOT_TAIL;
			const slot = useCardSlotMotion({
				element: ref,
				place,
				covered: false,
				reduce: true,
				MORPH: { duration: 0, ease: "linear" },
				restScale: asOpen ? 1 : 0.97,
				originY: asOpen ? 0.5 : 0,
			});
			const content = useContentMotion({
				form: asOpen ? "sheet" : "card",
			});
			probe.scale = () => slot.scale.get();
			const surface = content.surface?.(
				{
					className: "",
					"data-probe": "surface",
					style: {},
				},
				{
					form: asOpen ? "cover" : "card",
					mode: asOpen ? "sheet" : "card",
					sheet: asOpen,
					target: asOpen ? 1 : 0,
					progress: asOpen ? 1 : 0,
				},
			);
			probe.surfaceStyle =
				(surface as { props?: { style?: Record<string, unknown> } })
					?.props?.style ?? null;
			return <div ref={ref}>{surface}</div>;
		}

		function ReorderHost() {
			const [asOpen, setAsOpen] = useState(true);
			probe.toggle = () => setAsOpen((value) => !value);
			return asOpen ? (
				<div>
					<NoteItem key="note-1" asOpen={true} />
					<div key="sibling" />
				</div>
			) : (
				<div>
					<div key="sibling" />
					<NoteItem key="note-1" asOpen={false} />
				</div>
			);
		}

		render(
			<StrictMode>
				<ReorderHost />
			</StrictMode>,
		);

		expect(probe.scale?.()).toBe(1);

		act(() => {
			probe.toggle?.();
		});

		expect(probe.scale?.()).toBe(0.97);
		await waitFor(() => {
			const morphValue = probe.surfaceStyle?.["--note-morph"] as
				| { get: () => number }
				| undefined;
			expect(morphValue?.get()).toBeCloseTo(0, 2);
		});
	});

	test("Card → Cover expand, collapse, Escape, and keyboard Close work cleanly with intact Deck handoff", async () => {
		const view = render(<TestCompassHost />);
		const dealButton = view.container.querySelector<HTMLButtonElement>(
			'[data-trigger-deck="ground-1"]',
		);
		if (!dealButton) throw new Error("Missing deal button.");
		fireEvent.click(dealButton);

		const card =
			view.container.querySelector<HTMLElement>('[data-form="card"]');
		const restingWrapper = card?.querySelector<HTMLElement>(
			"[data-scroller] > [data-resting='true']",
		);
		const expandButton = card?.querySelector<HTMLButtonElement>(
			'[data-key-handle="open"]',
		);
		const deckLayer =
			view.container.querySelector<HTMLElement>("[data-deck-layer]");
		if (!card || !restingWrapper || !expandButton || !deckLayer) {
			throw new Error(
				"Expected dealt Card, RestingControls, Open key handle, and Deck layer.",
			);
		}
		expect(restingWrapper.className).toContain("min-h-full");

		// Expand Card → Cover: Cover rises outside DeckFadeLayer while Deck recedes intact behind it.
		fireEvent.click(expandButton);

		const cover = view.container.querySelector<HTMLElement>(
			'[data-presentation="cover"]',
		);
		if (!cover) throw new Error("Expected expanded Cover.");
		expect(cover.closest("[data-deck-layer]")).toBeNull();
		expect(cover.dataset.apertureMorph).toBeUndefined();
		expect(deckLayer.dataset.covered).toBe("true");
		expect(view.container.querySelector('[data-form="card"]')).toBeNull();
		expect(
			deckLayer.querySelectorAll('[data-form="covered-card"]').length,
		).toBe(1);

		// Collapse Cover → Card via ←: departing Cover elevates non-interactively while Deck returns immediately.
		const backButton = cover.querySelector<HTMLButtonElement>(
			'[data-heading-chrome="back"]',
		);
		if (!backButton) throw new Error("Expected Cover back button.");
		fireEvent.click(backButton);

		expect(cover.dataset.exiting).toBe("true");
		expect(cover.hasAttribute("inert")).toBe(true);
		expect(cover.className).toContain("pointer-events-none");
		expect(Number(cover.style.zIndex)).toBeGreaterThanOrEqual(20);
		expect(deckLayer.dataset.covered).toBeUndefined();
		expect(deckLayer.querySelectorAll('[data-form="card"]').length).toBe(1);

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

		// Re-expand Card → Cover and dismiss via Escape: 0ms synchronous Cover unmount & Deck reveal.
		const expandAgain = view.container.querySelector<HTMLButtonElement>(
			'[data-form="card"] [data-key-handle="open"]',
		);
		if (!expandAgain) throw new Error("Expected Open handle after return.");
		fireEvent.click(expandAgain);
		expect(
			view.container.querySelectorAll('[data-presentation="cover"]')
				.length,
		).toBe(1);
		expect(deckLayer.dataset.covered).toBe("true");

		fireEvent.keyDown(window, { key: "Escape" });
		expect(
			view.container.querySelectorAll('[data-presentation="cover"]')
				.length,
		).toBe(0);
		expect(deckLayer.dataset.covered).toBeUndefined();
		expect(deckLayer.querySelectorAll('[data-form="card"]').length).toBe(1);

		// Keyboard Close handle sweeps the Deck instantaneously.
		const closeHandle = view.container.querySelector<HTMLButtonElement>(
			'[data-form="card"] [data-key-handle="close"]',
		);
		if (!closeHandle) throw new Error("Expected Close handle on Card.");
		fireEvent.click(closeHandle);
		expect(
			view.container.querySelectorAll('[data-form="card"]').length,
		).toBe(0);
	});

	test("ReconcileDeck adds tail cards strictly behind the front Reading Card without triggering an aperture morph", () => {
		const controls: {
			reconcile: (() => void) | null;
		} = { reconcile: null };

		function ReconcileHost() {
			const initial = workspaceReducer(
				workspaceReducer(createWorkspace<TestSubject>(), {
					type: "StepUp",
					to: { kind: "MenuItem", item: "library" },
				}),
				{
					type: "StepUp",
					to: {
						kind: "Sheet",
						subject: { id: "ground-1", label: "Reader" },
					},
				},
			);
			const [state, setState] = useState(initial);
			const stateRef = useRef(state);
			stateRef.current = state;

			const dispatch = useCallback(
				(command: WorkspaceCommand<TestSubject>) => {
					const next = workspaceReducer(stateRef.current, command);
					stateRef.current = next;
					setState(next);
					return next;
				},
				[],
			);
			const reset = useCallback((next: WorkspaceState<TestSubject>) => {
				stateRef.current = next;
				setState(next);
			}, []);

			controls.reconcile = () => {
				const deckId = stateRef.current.line.at(-1)?.deck?.id;
				if (!deckId) return;
				dispatch({
					type: "ReconcileDeck",
					deckId,
					cards: [
						{
							key: "reading",
							subject: {
								id: "card-reading",
								label: "Beschwörer",
							},
						},
						{
							key: "surface",
							subject: { id: "card-surface", label: "Surface" },
						},
						{
							key: "attestation",
							subject: {
								id: "card-attestation",
								label: "Attestation",
							},
						},
					],
				});
			};

			const renderer: SubjectRenderer<TestSubject> = {
				...RENDERER,
				expectedDeckCount: () => 4,
				render: (subject, view, part) => {
					if (part === "heading") return <h1>{subject.label}</h1>;
					return (
						<button
							type="button"
							data-trigger-resolving=""
							onClick={(event) =>
								view.deal(
									"word-1",
									[
										{
											key: "reading",
											subject: {
												id: "card-reading",
												label: "Beschwörer",
											},
										},
									],
									event.currentTarget,
								)
							}
						>
							Resolve
						</button>
					);
				},
			};

			return (
				<Compass
					workspace={{
						state,
						current: () => stateRef.current,
						dispatch,
						reset,
					}}
					renderer={renderer}
					menu={[{ key: "library", label: "Library" }]}
					renderMenuItem={() => null}
				/>
			);
		}

		const view = render(<ReconcileHost />);
		const trigger = view.container.querySelector<HTMLButtonElement>(
			"[data-trigger-resolving]",
		);
		if (!trigger) throw new Error("Missing resolve trigger");

		fireEvent.click(trigger);
		const readingBefore = view.container.querySelector<HTMLElement>(
			'[data-form="card"][data-place="open"]',
		);
		if (!readingBefore) throw new Error("Expected initial Reading Card");
		const readingId = readingBefore.dataset.cardId;

		act(() => {
			controls.reconcile?.();
		});

		const cards = Array.from(
			view.container.querySelectorAll<HTMLElement>('[data-form="card"]'),
		);
		expect(cards).toHaveLength(3);
		expect(cards.map((el) => el.dataset.place)).toEqual([
			"above",
			"above",
			"open",
		]);
		const readingAfter = cards[2];
		expect(readingAfter?.dataset.cardId).toBe(readingId);
		expect(readingAfter?.dataset.apertureMorph).toBeUndefined();
		const openZ = Number(readingAfter?.style.zIndex);
		expect(Number(cards[0]?.style.zIndex)).toBeLessThan(openZ);
		expect(Number(cards[1]?.style.zIndex)).toBeLessThan(openZ);
	});
});
