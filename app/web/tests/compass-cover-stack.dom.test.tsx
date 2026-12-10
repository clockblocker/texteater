import "./support/dom";
import { describe, expect, test } from "bun:test";
import { act, fireEvent, render, waitFor } from "@testing-library/react";
import {
	createWorkspace,
	findPane,
	sheetZ,
	type WorkspaceCommand,
	type WorkspaceState,
	workspaceReducer,
	Z,
} from "compass";
import { motionValue } from "motion/react";
import { StrictMode, useCallback, useRef, useState } from "react";
import { Compass } from "../src/workspace/compass/compass";
import type { SubjectRenderer } from "../src/workspace/compass/subject";
import type { CompassWorkspace } from "../src/workspace/compass/use-compass-workspace";
import { useCoverPresence } from "../src/workspace/compass/use-cover-presence";

type TestSubject = {
	readonly id: string;
	readonly label: string;
	readonly kind?: "guide" | "note";
};

function createHost({
	onRender,
	strict = false,
}: {
	readonly onRender?: (subjectId: string) => void;
	readonly strict?: boolean;
} = {}) {
	let controls: {
		readonly state: () => WorkspaceState<TestSubject>;
		readonly dispatch: (
			command: WorkspaceCommand<TestSubject>,
		) => WorkspaceState<TestSubject>;
	} | null = null;

	const renderer: SubjectRenderer<TestSubject> = {
		label: (subject) => subject.label,
		columnRem: () => 40,
		render: (subject, view, part) => {
			if (part === "heading") return <h1>{subject.label}</h1>;
			onRender?.(subject.id);
			return (
				<div data-body-for={subject.id}>
					<button
						type="button"
						data-push-next={subject.id}
						onClick={() =>
							view.follow({
								id: `${subject.id}-next`,
								label: `${subject.label} Next`,
							})
						}
					>
						Push Next
					</button>
					<button
						type="button"
						data-replace-peer={subject.id}
						onClick={() =>
							view.follow(
								{
									id: `${subject.id}-peer`,
									label: `${subject.label} Peer`,
									kind: "guide",
								},
								{ replace: true },
							)
						}
					>
						Switch Peer
					</button>
				</div>
			);
		},
	};

	function Host() {
		const initial = workspaceReducer(
			workspaceReducer(createWorkspace<TestSubject>(), {
				type: "StepUp",
				paneId: "pane-1",
				to: { kind: "MenuItem", item: "library" },
			}),
			{
				type: "StepUp",
				paneId: "pane-1",
				to: {
					kind: "Sheet",
					subject: { id: "ground-scroll", label: "Reader" },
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

		controls = {
			state: () => stateRef.current,
			dispatch,
		};

		const workspace: CompassWorkspace<TestSubject> = {
			state,
			current: () => stateRef.current,
			dispatch,
			reset,
		};

		return (
			<Compass
				workspace={workspace}
				renderer={renderer}
				menu={[{ key: "library", label: "Library" }]}
				renderMenuItem={() => null}
			/>
		);
	}

	const view = render(
		strict ? (
			<StrictMode>
				<Host />
			</StrictMode>
		) : (
			<Host />
		),
	);

	return {
		view,
		getState: () => {
			if (!controls) throw new Error("Host not mounted");
			return controls.state();
		},
		dispatch: (command: WorkspaceCommand<TestSubject>) => {
			if (!controls) throw new Error("Host not mounted");
			let next: WorkspaceState<TestSubject> | undefined;
			act(() => {
				next = controls?.dispatch(command);
			});
			return next as WorkspaceState<TestSubject>;
		},
	};
}

describe("Compass bounded Cover mounting, peer replacement, and compositor hygiene", () => {
	test("deep 12-Cover stack mounts only the active top Cover, keeps bounded z, restores scrollTop & focus on GoBack, and keeps Ground compositor-clean", async () => {
		const renderCounts = new Map<string, number>();
		const host = createHost({
			onRender: (id) =>
				renderCounts.set(id, (renderCounts.get(id) ?? 0) + 1),
		});
		const { container } = host.view;

		const ground = container.querySelector<HTMLElement>(
			'[data-presentation="ground"]',
		);
		const groundTrigger = container.querySelector<HTMLButtonElement>(
			'[data-push-next="ground-scroll"]',
		);
		if (!ground || !groundTrigger) {
			throw new Error("Expected Ground and Ground trigger.");
		}

		/* Ground compositor hygiene: overflow-clip, no contain:paint, no resting transform, plain scroller. */
		expect(ground.className).toContain("overflow-clip");
		expect(ground.className).not.toContain("overflow-hidden");
		expect(ground.className).not.toContain("contain:layout_paint");
		expect(ground.style.transform).toBe("");

		groundTrigger.focus();
		expect(document.activeElement).toBe(groundTrigger);

		/* Push Cover #1 and scroll it down to 240px before burying it under 11 more Covers. */
		host.dispatch({
			type: "FollowLink",
			paneId: "pane-1",
			subject: { id: "cover-1", label: "Produkte" },
		});
		const cover1 = container.querySelector<HTMLElement>(
			'[data-presentation="cover"]',
		);
		const scroller1 =
			cover1?.querySelector<HTMLElement>("[data-scroller]") ?? null;
		if (!cover1 || !scroller1) {
			throw new Error("Expected Cover #1 and its scroller.");
		}
		expect(cover1.className).toContain("overflow-clip");
		expect(cover1.className).not.toContain("overflow-hidden");
		expect(cover1.className).not.toContain("contain:layout_paint");
		expect(scroller1.style.transform).toBe("");

		Object.defineProperties(scroller1, {
			scrollHeight: { value: 2000, configurable: true },
			clientHeight: { value: 600, configurable: true },
		});
		scroller1.scrollTop = 240;
		fireEvent.scroll(scroller1);

		/* Push 11 more Covers (12 total in Compass state). */
		for (let i = 2; i <= 12; i += 1) {
			host.dispatch({
				type: "FollowLink",
				paneId: "pane-1",
				subject: { id: `cover-${i}`, label: `Cover ${i}` },
			});
		}

		const pane = findPane(host.getState().layout, "pane-1");
		expect(pane?.covers).toHaveLength(12);

		/* Only Cover #12 exists in the DOM; buried Covers #1..#11 are completely unmounted. */
		const mountedCovers = container.querySelectorAll<HTMLElement>(
			'[data-presentation="cover"]',
		);
		expect(mountedCovers).toHaveLength(1);
		expect(
			mountedCovers[0]?.querySelector('[data-body-for="cover-12"]'),
		).not.toBeNull();
		expect(container.querySelector('[data-body-for="cover-1"]')).toBeNull();
		expect(container.querySelector('[data-body-for="cover-6"]')).toBeNull();

		/* Active top Cover stays at bounded sheetZ(2), strictly above CoverScrim and below Z.deck. */
		const scrim = container.querySelector<HTMLElement>(
			'[data-scrim="cover"]',
		);
		expect(Number(mountedCovers[0]?.style.zIndex)).toBe(sheetZ(2));
		expect(Number(mountedCovers[0]?.style.zIndex)).toBeGreaterThan(
			Number(scrim?.style.zIndex),
		);
		expect(Number(mountedCovers[0]?.style.zIndex)).toBeLessThan(Z.deck);

		/* GoBack from Cover #12 → #11: departing Cover #12 glides out above settled #11. */
		const topCover12Id = pane?.covers.at(-1)?.id ?? "";
		host.dispatch({ type: "GoBack", sheetId: topCover12Id });

		const active11 = container.querySelector<HTMLElement>(
			'[data-presentation="cover"]:not([data-exiting="true"])',
		);
		const exiting12 = container.querySelector<HTMLElement>(
			'[data-presentation="cover"][data-exiting="true"]',
		);
		expect(
			active11?.querySelector('[data-body-for="cover-11"]'),
		).not.toBeNull();
		expect(active11?.style.opacity).toBe("1");
		expect(exiting12).not.toBeNull();
		expect(Number(exiting12?.style.zIndex)).toBe(Z.deck + 10);

		/* Rapidly pushing Cover #13 while #12 is mid-exit flushes #12 synchronously (zero z-fighting!). */
		host.dispatch({
			type: "FollowLink",
			paneId: "pane-1",
			subject: { id: "cover-13", label: "Cover 13" },
		});
		expect(
			container.querySelectorAll(
				'[data-presentation="cover"][data-exiting="true"]',
			),
		).toHaveLength(0);
		expect(
			container.querySelectorAll('[data-presentation="cover"]'),
		).toHaveLength(1);
		expect(
			container.querySelector('[data-body-for="cover-13"]'),
		).not.toBeNull();

		/* Unwind all the way back to Cover #1 via Escape (0ms): Cover #1 restores scrollTop = 240. */
		for (let step = 0; step < 11; step += 1) {
			fireEvent.keyDown(window, { key: "Escape" });
		}
		const restoredCover1 = container.querySelector<HTMLElement>(
			'[data-presentation="cover"]',
		);
		expect(
			restoredCover1?.querySelector('[data-body-for="cover-1"]'),
		).not.toBeNull();
		const restoredScroller =
			restoredCover1?.querySelector<HTMLElement>("[data-scroller]");
		expect(restoredScroller?.scrollTop).toBe(240);

		/* Closing Cover #1 back to Ground restores pre-cover Ground focus across the deep stack. */
		fireEvent.keyDown(window, { key: "Escape" });
		await act(async () => {
			await Promise.resolve();
		});
		expect(
			container.querySelectorAll('[data-presentation="cover"]'),
		).toHaveLength(0);
		expect(document.activeElement).toBe(groundTrigger);
	});

	test("peer replacement keeps the Cover frame calmly in place, resets scrollTop to 0, and returns to the prior Cover on a single Back", async () => {
		const host = createHost();
		const { container } = host.view;

		host.dispatch({
			type: "FollowLink",
			paneId: "pane-1",
			subject: { id: "produkte", label: "Produkte" },
		});
		host.dispatch({
			type: "FollowLink",
			paneId: "pane-1",
			subject: { id: "de/case-acc", label: "Accusative", kind: "guide" },
		});

		const initialCover = container.querySelector<HTMLElement>(
			'[data-presentation="cover"]',
		);
		const initialSheetId = initialCover?.dataset.sheetId;
		const scroller =
			initialCover?.querySelector<HTMLElement>("[data-scroller]");
		if (!initialCover || !initialSheetId || !scroller) {
			throw new Error("Expected Guide Cover and scroller.");
		}
		Object.defineProperties(scroller, {
			scrollHeight: { value: 2000, configurable: true },
			clientHeight: { value: 600, configurable: true },
		});
		scroller.scrollTop = 320;
		fireEvent.scroll(scroller);

		/* Rapidly switch 7 sibling tabs via ReplaceTopCover (same DOM Cover element, zero stack growth). */
		for (const label of [
			"Dative",
			"Genitive",
			"Nominative",
			"Dative",
			"Two-way prepositions",
			"n-Deklination",
			"Accusative",
		]) {
			const switchBtn = container.querySelector<HTMLButtonElement>(
				"[data-replace-peer]",
			);
			if (!switchBtn) throw new Error(`Missing peer button on ${label}`);
			fireEvent.click(switchBtn);

			const pane = findPane(host.getState().layout, "pane-1");
			expect(pane?.covers).toHaveLength(2);
			const activeCovers = container.querySelectorAll<HTMLElement>(
				'[data-presentation="cover"]',
			);
			expect(activeCovers).toHaveLength(1);
			expect(activeCovers[0]).toBe(initialCover);
			expect(activeCovers[0]?.dataset.sheetId).toBe(initialSheetId);
			expect(scroller.scrollTop).toBe(0);
		}

		/* Single ← returns directly to Produkte. */
		const backButton = initialCover.querySelector<HTMLButtonElement>(
			'[data-heading-chrome="back"]',
		);
		if (!backButton) throw new Error("Missing back button");
		fireEvent.click(backButton);

		const revealed = container.querySelector<HTMLElement>(
			'[data-presentation="cover"]:not([data-exiting="true"])',
		);
		expect(
			revealed?.querySelector('[data-body-for="produkte"]'),
		).not.toBeNull();

		await waitFor(
			() => {
				expect(
					container.querySelectorAll('[data-presentation="cover"]'),
				).toHaveLength(1);
			},
			{ timeout: 600 },
		);
	});

	test("useCoverPresence enter ceiling guarantees a Cover never stalls at opacity 0 under throttled rAF or StrictMode", async () => {
		const originalRaf = window.requestAnimationFrame;
		const originalCancelRaf = window.cancelAnimationFrame;
		/* Simulate stalled/throttled rAF where callbacks never fire. */
		window.requestAnimationFrame = () => 1;
		window.cancelAnimationFrame = () => {};
		try {
			const y = motionValue(0);
			const scale = motionValue(1);
			const opacity = motionValue(1);

			function Probe() {
				useCoverPresence({
					isCover: true,
					reduce: false,
					y,
					scale,
					opacity,
				});
				return <div data-probe="" />;
			}

			render(
				<StrictMode>
					<Probe />
				</StrictMode>,
			);

			/* Frame 0 starts recessed at opacity 0. */
			expect(opacity.get()).toBe(0);

			/* Even with rAF completely stalled, the enter safety ceiling settles cleanly to 1 / 0 / 1. */
			await waitFor(
				() => {
					expect(opacity.get()).toBe(1);
					expect(y.get()).toBe(0);
					expect(scale.get()).toBe(1);
				},
				{ timeout: 700 },
			);
		} finally {
			window.requestAnimationFrame = originalRaf;
			window.cancelAnimationFrame = originalCancelRaf;
		}
	});

	test("rapid open/push/replace/back/close transitions under StrictMode leave zero ghost Covers and settle cleanly at opacity 1", async () => {
		const originalDescriptor = Object.getOwnPropertyDescriptor(
			Element.prototype,
			"animate",
		);
		const originalAnimate = originalDescriptor?.value as
			| Element["animate"]
			| undefined;
		const startedAnimations: Animation[] = [];
		if (originalAnimate) {
			Object.defineProperty(Element.prototype, "animate", {
				configurable: true,
				writable: true,
				value(this: Element, ...args: Parameters<Element["animate"]>) {
					const animation = originalAnimate.apply(this, args);
					startedAnimations.push(animation);
					return animation;
				},
			});
		}

		try {
			const host = createHost({ strict: true });
			const { container } = host.view;

			host.dispatch({
				type: "FollowLink",
				paneId: "pane-1",
				subject: { id: "a", label: "Cover A" },
			});
			host.dispatch({
				type: "FollowLink",
				paneId: "pane-1",
				subject: { id: "b", label: "Cover B" },
			});
			host.dispatch({
				type: "ReplaceTopCover",
				paneId: "pane-1",
				subject: { id: "b2", label: "Cover B2" },
			});
			host.dispatch({
				type: "ReplaceTopCover",
				paneId: "pane-1",
				subject: { id: "b3", label: "Cover B3" },
			});
			const b3SheetId =
				findPane(host.getState().layout, "pane-1")?.covers.at(-1)?.id ??
				"";
			host.dispatch({ type: "GoBack", sheetId: b3SheetId });
			host.dispatch({
				type: "FollowLink",
				paneId: "pane-1",
				subject: { id: "c", label: "Cover C" },
			});
			host.dispatch({ type: "ClearCovers", paneId: "pane-1" });
			host.dispatch({
				type: "FollowLink",
				paneId: "pane-1",
				subject: { id: "final", label: "Final Cover" },
			});

			/* Wait for Cover enter & scrim animations to finish completely and settle at exact identity. */
			await waitFor(
				() => {
					const covers = container.querySelectorAll<HTMLElement>(
						'[data-presentation="cover"]',
					);
					expect(covers).toHaveLength(1);
					expect(covers[0]?.dataset.exiting).toBeUndefined();
					expect(
						covers[0]?.querySelector('[data-body-for="final"]'),
					).not.toBeNull();
					expect(covers[0]?.style.opacity).toBe("1");
					expect(covers[0]?.style.transform).toBe("none");
				},
				{ timeout: 700 },
			);
			await act(async () => {
				await Promise.allSettled(
					startedAnimations.map((animation) => animation.finished),
				);
			});
		} finally {
			if (originalDescriptor) {
				Object.defineProperty(
					Element.prototype,
					"animate",
					originalDescriptor,
				);
			}
		}
	});
});
