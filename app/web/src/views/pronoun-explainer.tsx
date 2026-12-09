import { convexQuery } from "@convex-dev/react-query";
import { useAtomSet, useAtomValue } from "@effect/atom-react";
import { useQuery } from "@tanstack/react-query";
import { useConvex, useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import {
	createContext,
	type MouseEvent as ReactMouseEvent,
	type ReactNode,
	type PointerEvent as ReactPointerEvent,
	type RefObject,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import { useInspectionEnabled } from "@/hooks/use-inspection-enabled";
import { visitorErrorMessage } from "@/lib/visitor-error";
import { PenMarks } from "@/views/pen-marks";
import {
	type ExplainerTarget,
	explainPronounRequestAtom,
	pinnedPronounAtom,
	stickyPronounAtom,
} from "@/views/pronoun-explainer-atoms";
import { api } from "../../convex/_generated/api";
import { unitKey } from "../../shared/pronoun-explanation";

/** A stored explanation as the reader gets it. */
type ExplanationView = FunctionReturnType<
	typeof api.pronounExplanations.forScroll
>[number];

/** Where a pronoun's explanation is, as its badge shows it. */
export type ExplanationStatus =
	| { readonly state: "Unasked" | "Pending" }
	| {
			readonly state: "Resolved";
			readonly antecedents: ExplanationView["antecedents"];
	  }
	| { readonly state: "Failed"; readonly message?: string };

/** What a Sentence of a Scroll's reader asks of the explainer. */
type ScrollExplainer = {
	readonly statusOf: (
		sentenceId: string,
		pronoun: readonly number[],
	) => ExplanationStatus;
	readonly explain: (
		target: ExplainerTarget,
		options?: { readonly sticky?: boolean },
	) => void;
	/** Cmd-click Explainer for curated-Guide units beyond pronouns (ADR 0058). */
	readonly explainUnitGuide?: (
		sentenceId: string,
		segmentIndex: number,
	) => void;
};

const ScrollExplainerContext = createContext<ScrollExplainer | null>(null);

/** The explainer of the Scroll reader this sits in; null anywhere else, such as a Definition. */
export function useScrollExplainer(): ScrollExplainer | null {
	return useContext(ScrollExplainerContext);
}

const keyOf = (sentenceId: string, pronoun: readonly number[]) =>
	`${sentenceId}:${unitKey(pronoun)}`;

const escapeAttr = (value: string) =>
	typeof CSS !== "undefined" && typeof CSS.escape === "function"
		? CSS.escape(value)
		: value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');

const findSentenceElement = (root: HTMLElement, sentenceId: string) =>
	root.querySelector<HTMLElement>(
		`[data-sentence="${escapeAttr(sentenceId)}"]`,
	);

const isReaderInert = (root: HTMLElement): boolean =>
	root.closest("[inert]") !== null;

/**
 * The pronoun explainer of one Scroll's reader: its Sentences' pronouns
 * explain on a click with the Explainer Modifier held, on touch long-press,
 * or from a Note's "Refers to…" action, and the shown pronoun's Antecedents
 * get pen marks over `reader`. Explanations are shared: every Visitor reads
 * the stored ones, and a click asks only for one nobody has.
 */
export function PronounExplainer({
	scrollId,
	reader,
	onOpenGuide,
	children,
}: {
	readonly scrollId: string;
	readonly reader: RefObject<HTMLElement | null>;
	readonly onOpenGuide?: (guideId: string) => void;
	readonly children: ReactNode;
}) {
	const visitorId = useAnonymousVisitorId();
	const inspect = useInspectionEnabled();
	const convex = useConvex();
	const { data } = useQuery(
		convexQuery(api.pronounExplanations.forScroll, { scrollId, visitorId }),
	);
	const request = useMutation(api.pronounExplanations.request);
	const recordSelectionTiming = useMutation(
		api.resolutionInspection.recordSelectionTiming,
	);
	const pin = useAtomSet(pinnedPronounAtom);
	const sticky = useAtomValue(stickyPronounAtom);
	const setSticky = useAtomSet(stickyPronounAtom);
	const explainRequest = useAtomValue(explainPronounRequestAtom);
	const setExplainRequest = useAtomSet(explainPronounRequestAtom);
	const lastHandledNonceRef = useRef<number | null>(null);
	const ownsStickyRef = useRef(false);
	// A refusal is this Visitor's alone, so it stays here, by pronoun.
	const [refusals, setRefusals] = useState<ReadonlyMap<string, string>>(
		() => new Map(),
	);
	const stored = useMemo(
		() =>
			new Map(
				(data ?? []).map((explanation) => [
					keyOf(explanation.sentenceId, explanation.pronoun),
					explanation,
				]),
			),
		[data],
	);

	const refuse = useCallback((key: string, message: string | null) => {
		setRefusals((previous) => {
			const next = new Map(previous);
			if (message === null) next.delete(key);
			else next.set(key, message);
			return next;
		});
	}, []);

	const explainer = useMemo((): ScrollExplainer => {
		const statusOf = (
			sentenceId: string,
			pronoun: readonly number[],
		): ExplanationStatus => {
			const key = keyOf(sentenceId, pronoun);
			const refusal = refusals.get(key);
			if (refusal !== undefined)
				return { state: "Failed", message: refusal };
			const explanation = stored.get(key);
			if (!explanation) return { state: "Unasked" };
			return explanation.state === "Resolved"
				? { state: "Resolved", antecedents: explanation.antecedents }
				: { state: explanation.state };
		};
		return {
			statusOf,
			explain: (target, options) => {
				if (reader.current && isReaderInert(reader.current)) return;
				if (options?.sticky) {
					setSticky(target);
				} else {
					setSticky(null);
					pin(target);
				}
				const key = keyOf(target.sentenceId, target.pronoun);
				if (stored.get(key)?.state === "Resolved") return;
				refuse(key, null);
				const requestId = inspect ? crypto.randomUUID() : undefined;
				const startedAt = Date.now();
				const clock = performance.now();
				request({
					visitorId,
					sentenceId: target.sentenceId,
					pronoun: [...target.pronoun],
					...(requestId === undefined
						? {}
						: { requestId, inspect: true }),
				})
					.then((answer) => {
						if (answer.kind === "Rejected") {
							refuse(key, answer.message);
							return;
						}
						if (requestId !== undefined) {
							void recordSelectionTiming({
								requestId,
								visitorId,
								startedAt,
								durationMs: performance.now() - clock,
							}).catch(() =>
								console.warn(
									"Pronoun explanation timing could not be recorded.",
								),
							);
						}
					})
					.catch((cause: unknown) =>
						refuse(key, visitorErrorMessage(cause)),
					);
			},
			...(onOpenGuide
				? {
						explainUnitGuide: (
							sentenceId: string,
							segmentIndex: number,
						) => {
							if (reader.current && isReaderInert(reader.current))
								return;
							if (typeof convex.query !== "function") return;
							void convex
								.query(api.guides.forSentenceSegment, {
									sentenceId,
									segmentIndex,
									visitorId,
								})
								.then((result) => {
									if (result?.guideId) {
										onOpenGuide(result.guideId);
									}
								})
								.catch(() => undefined);
						},
					}
				: {}),
		};
	}, [
		convex,
		inspect,
		onOpenGuide,
		pin,
		reader,
		recordSelectionTiming,
		refusals,
		refuse,
		request,
		setSticky,
		stored,
		visitorId,
	]);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- subscribes to cross-tree pronoun explain requests from Deck Cards/Sheets targeting a Sentence in this Scroll
	useEffect(() => {
		void children;
		if (!explainRequest) return;
		if (lastHandledNonceRef.current === explainRequest.nonce) return;
		const root = reader.current;
		if (!root) return;
		const nonce = explainRequest.nonce;
		lastHandledNonceRef.current = nonce;
		if (isReaderInert(root)) {
			// Let any active non-inert Scroll in this commit claim the request first;
			// clear it on a microtask if nobody claimed it so it never replays later.
			queueMicrotask(() => {
				setExplainRequest((current) =>
					current?.nonce === nonce ? null : current,
				);
			});
			return;
		}
		const sentenceEl = findSentenceElement(root, explainRequest.sentenceId);
		if (!sentenceEl) {
			setExplainRequest(null);
			return;
		}
		const scroller = root.closest<HTMLElement>("[data-scroller]") ?? root;
		const scrollerRect = scroller.getBoundingClientRect();
		const sentenceRect = sentenceEl.getBoundingClientRect();
		if (
			scrollerRect.height > 0 &&
			(sentenceRect.bottom <= scrollerRect.top ||
				sentenceRect.top >= scrollerRect.bottom)
		) {
			const reducedMotion = window.matchMedia?.(
				"(prefers-reduced-motion: reduce)",
			).matches;
			sentenceEl.scrollIntoView?.({
				block: "center",
				behavior: reducedMotion ? "auto" : "smooth",
			});
		}
		explainer.explain(
			{
				sentenceId: explainRequest.sentenceId,
				pronoun: explainRequest.pronoun,
				segmentIndex: explainRequest.segmentIndex,
			},
			{ sticky: true },
		);
		setExplainRequest(null);
	}, [children, explainRequest, explainer, reader, setExplainRequest]);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- dismisses sticky pen marks on Escape or outside click/tap while active in this Scroll
	useEffect(() => {
		const root = reader.current;
		const ownsSticky =
			sticky !== null &&
			root !== null &&
			findSentenceElement(root, sticky.sentenceId) !== null;
		ownsStickyRef.current = ownsSticky;
		if (!ownsSticky) return;
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key !== "Escape") return;
			event.preventDefault();
			event.stopImmediatePropagation();
			setSticky(null);
		};
		const onPointerDown = (event: PointerEvent) => {
			if (
				event.target instanceof Element &&
				event.target.closest('[data-slot="pronoun-explain-trigger"]')
			) {
				return;
			}
			setSticky(null);
		};
		window.addEventListener("keydown", onKeyDown, { capture: true });
		window.addEventListener("pointerdown", onPointerDown, {
			capture: true,
		});
		return () => {
			window.removeEventListener("keydown", onKeyDown, { capture: true });
			window.removeEventListener("pointerdown", onPointerDown, {
				capture: true,
			});
		};
	}, [reader, setSticky, sticky]);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- clears sticky pen marks owned by this Scroll when it unmounts or switches Scrolls
	useEffect(
		() => () => {
			if (ownsStickyRef.current) {
				ownsStickyRef.current = false;
				setSticky(null);
			}
		},
		[scrollId, setSticky],
	);

	return (
		<ScrollExplainerContext.Provider value={explainer}>
			{children}
			<PenMarks reader={reader} statusOf={explainer.statusOf} />
		</ScrollExplainerContext.Provider>
	);
}

/**
 * The white "?" on the pronoun chunk under the explainer: a pen-green dot
 * above it, "∅" once explained as referring to nothing, "!" when the
 * explanation failed (a click asks again), pulsing while it is asked.
 */
export function ExplainerBadge({
	status,
}: {
	readonly status: ExplanationStatus;
}) {
	const glyph =
		status.state === "Failed"
			? "!"
			: status.state === "Resolved" && status.antecedents.length === 0
				? "∅"
				: "?";
	return (
		<span
			aria-hidden="true"
			data-slot="explainer-badge"
			data-state={status.state}
			className="pointer-events-none absolute inset-x-0 bottom-full -mb-[0.3em] flex justify-center [text-shadow:none]"
		>
			<span className="flex size-[1.5em] items-center justify-center rounded-full bg-pen text-[0.62em] leading-none font-bold text-white shadow-sm in-data-[state=Failed]:bg-destructive in-data-[state=Pending]:motion-safe:animate-pulse">
				{glyph}
			</span>
		</span>
	);
}

const LONG_PRESS_MS = 450;
const LONG_PRESS_MOVE_PX = 8;

/** Injectable timer seam for the touch long-press recognizer so tests stay deterministic. */
export type LongPressScheduler = {
	readonly schedule: (callback: () => void, delayMs: number) => () => void;
};

export const defaultLongPressScheduler: LongPressScheduler = {
	schedule: (callback, delayMs) => {
		const id = window.setTimeout(callback, delayMs);
		return () => window.clearTimeout(id);
	},
};

type LongPressSession = {
	readonly pointerId: number;
	readonly startX: number;
	readonly startY: number;
	readonly segmentIndex: number;
	readonly cancel: () => void;
};

/**
 * Recognizes a touch long-press (~450ms, <=8px drift) on a pronoun Segment to
 * trigger sticky pen marks without blocking normal taps or drag-selection.
 */
export function usePronounLongPress(scheduler: LongPressScheduler) {
	const activeRef = useRef<LongPressSession | null>(null);
	const suppressedClickRef = useRef<number | null>(null);
	const suppressedContextMenuRef = useRef<number | null>(null);

	const cancel = useCallback(() => {
		const active = activeRef.current;
		if (!active) return;
		activeRef.current = null;
		active.cancel();
	}, []);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- cancels any pending touch long-press timer when the Sentence unmounts
	useEffect(() => cancel, [cancel]);

	return {
		onPointerDown: (
			event: ReactPointerEvent<HTMLButtonElement>,
			segmentIndex: number,
			trigger: (() => void) | null,
		) => {
			suppressedClickRef.current = null;
			suppressedContextMenuRef.current = null;
			cancel();
			if (event.pointerType !== "touch" || !trigger) return;
			const pointerId = event.pointerId;
			const startX = event.clientX;
			const startY = event.clientY;
			const cancelTimer = scheduler.schedule(() => {
				activeRef.current = null;
				const activeSelection = window.getSelection();
				if (activeSelection && !activeSelection.isCollapsed) return;
				suppressedClickRef.current = segmentIndex;
				suppressedContextMenuRef.current = segmentIndex;
				trigger();
			}, LONG_PRESS_MS);
			activeRef.current = {
				pointerId,
				startX,
				startY,
				segmentIndex,
				cancel: cancelTimer,
			};
		},
		onPointerMove: (event: ReactPointerEvent<HTMLButtonElement>) => {
			const active = activeRef.current;
			if (!active || active.pointerId !== event.pointerId) return;
			const drift = Math.hypot(
				event.clientX - active.startX,
				event.clientY - active.startY,
			);
			if (drift > LONG_PRESS_MOVE_PX) cancel();
		},
		onPointerEnd: (event: ReactPointerEvent<HTMLButtonElement>) => {
			if (activeRef.current?.pointerId === event.pointerId) cancel();
		},
		onContextMenu: (
			event: ReactMouseEvent<HTMLButtonElement>,
			segmentIndex: number,
		) => {
			if (
				activeRef.current?.segmentIndex !== segmentIndex &&
				suppressedContextMenuRef.current !== segmentIndex
			) {
				return;
			}
			event.preventDefault();
			if (suppressedContextMenuRef.current === segmentIndex) {
				suppressedContextMenuRef.current = null;
			}
		},
		clearSuppressedClick: (segmentIndex: number) => {
			if (suppressedClickRef.current === segmentIndex) {
				suppressedClickRef.current = null;
			}
		},
		consumeSuppressedClick: (segmentIndex: number): boolean => {
			if (suppressedClickRef.current !== segmentIndex) return false;
			suppressedClickRef.current = null;
			return true;
		},
	};
}

/** Resolves whether a Segment is highlighted or badged by hovered or sticky explainer state. */
export function explainerSegmentState({
	explainer,
	explaining,
	pronounSegments,
	hoveredPronoun,
	stickyPronoun,
	segmentIndex,
}: {
	readonly explainer: ScrollExplainer | null;
	readonly explaining: boolean;
	readonly pronounSegments: readonly number[] | undefined;
	readonly hoveredPronoun: ExplainerTarget | null;
	readonly stickyPronoun: ExplainerTarget | null;
	readonly segmentIndex: number;
}) {
	const isHoveredExplained =
		explaining &&
		pronounSegments !== undefined &&
		hoveredPronoun !== null &&
		unitKey(hoveredPronoun.pronoun) === unitKey(pronounSegments);
	const isStickyExplained =
		explainer !== null &&
		stickyPronoun !== null &&
		(pronounSegments !== undefined
			? unitKey(stickyPronoun.pronoun) === unitKey(pronounSegments)
			: stickyPronoun.pronoun.includes(segmentIndex));
	const badgeTarget =
		isHoveredExplained && hoveredPronoun?.segmentIndex === segmentIndex
			? hoveredPronoun
			: !explaining &&
					isStickyExplained &&
					stickyPronoun?.segmentIndex === segmentIndex
				? stickyPronoun
				: null;
	return {
		explained: isHoveredExplained || isStickyExplained,
		badgeTarget,
	};
}
