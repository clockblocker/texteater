import {
	type MouseEvent as ReactMouseEvent,
	type PointerEvent as ReactPointerEvent,
	type RefObject,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react";

const PRESS_CHARGE_DELAY_MS = 130;
const LIFT_COMMIT_DELAY_MS = 380;
const LONG_PRESS_MOVE_PX = 8;
const BG_CLICK_MOVE_PX = 6;

export type LiftedSentenceTarget = {
	readonly sentenceId: string;
	readonly text: string;
	readonly startMs?: number;
	readonly lang?: string;
	readonly dir: "ltr" | "rtl";
	readonly rect: {
		readonly left: number;
		readonly right: number;
		readonly top: number;
		readonly width: number;
		readonly height: number;
	};
	readonly inkWidth: number;
	readonly fontSize?: string;
	readonly lineHeight?: string;
	readonly fontWeight?: string;
	readonly letterSpacing?: string;
	readonly sentenceElement: HTMLElement | null;
};

function measureTextInkWidth(
	sentenceElement: HTMLElement | null,
	maxWidth: number,
): number {
	if (!sentenceElement || typeof document.createRange !== "function") {
		return maxWidth;
	}
	try {
		const range = document.createRange();
		range.selectNodeContents(sentenceElement);
		const rects = Array.from(range.getClientRects()).filter(
			(r) => r.width > 0.5 && r.height > 0.5,
		);
		if (rects.length === 0) return maxWidth;
		const minLeft = Math.min(...rects.map((r) => r.left));
		const maxRight = Math.max(...rects.map((r) => r.right));
		const measured = maxRight - minLeft;
		return measured > 0
			? Math.min(maxWidth, Math.ceil(measured))
			: maxWidth;
	} catch {
		return maxWidth;
	}
}

function readSentenceTypography(sentenceElement: HTMLElement | null) {
	if (!sentenceElement || typeof window === "undefined") {
		return {};
	}
	try {
		const sample =
			sentenceElement.querySelector<HTMLElement>(
				'[data-slot="reader-segment"]',
			) ?? sentenceElement;
		const computed = window.getComputedStyle(sample);
		return {
			fontSize: computed.fontSize || undefined,
			lineHeight: computed.lineHeight || undefined,
			fontWeight: computed.fontWeight || undefined,
			letterSpacing: computed.letterSpacing || undefined,
		};
	} catch {
		return {};
	}
}

function measureSentenceAnchor(
	sentenceElement: HTMLElement | null,
	fallbackElement: HTMLElement,
) {
	const anchor = sentenceElement ?? fallbackElement;
	const box = anchor.getBoundingClientRect();
	// Press-in anticipation applies CSS `scale-[0.985]` to the prose wrapper;
	// recover unscaled layout bounds so lifted cards never orphan-wrap or reflow.
	const unscaledWidth =
		anchor.offsetWidth > 0 ? anchor.offsetWidth : box.width;
	const unscaledHeight =
		anchor.offsetHeight > 0 ? anchor.offsetHeight : box.height;
	const scaleX =
		unscaledWidth > 0 && box.width > 0 ? box.width / unscaledWidth : 1;
	const dx = (unscaledWidth - box.width) / 2;
	const dy = (unscaledHeight - box.height) / 2;
	const measuredInk = measureTextInkWidth(sentenceElement, box.width);
	const inkWidth = Math.min(
		unscaledWidth,
		Math.ceil(measuredInk / (scaleX || 1)),
	);

	return {
		rect: {
			left: box.left - dx,
			right: box.right + dx,
			top: box.top - dy,
			width: unscaledWidth,
			height: unscaledHeight,
		},
		inkWidth,
		...readSentenceTypography(sentenceElement),
	};
}

type PressSession = {
	readonly pointerId: number;
	readonly pointerType: string;
	readonly sentenceId: string;
	readonly text: string;
	readonly startMs?: number;
	readonly lang?: string;
	readonly dir: "ltr" | "rtl";
	readonly rowElement: HTMLElement;
	readonly sentenceElement: HTMLElement | null;
	readonly startedOnBackground: boolean;
	readonly startX: number;
	readonly startY: number;
	movedPastClick: boolean;
	committed: boolean;
	chargeTimer: ReturnType<typeof setTimeout> | null;
	commitTimer: ReturnType<typeof setTimeout> | null;
};

/**
 * Recognizes Apple-style long-press lifts on timed transcript rows plus
 * safe quick-clicks on empty row background (without interfering with word
 * lookups, drag-to-translate, pronoun touch long-presses, or Deck sweeps).
 */
export function useSentenceLiftGesture({
	onSeek,
	sentenceElements,
}: {
	readonly onSeek?: (startMs: number) => void;
	readonly sentenceElements: RefObject<Map<string, HTMLParagraphElement>>;
}) {
	const [chargingSentenceId, setChargingSentenceId] = useState<string | null>(
		null,
	);
	const [lifted, setLifted] = useState<LiftedSentenceTarget | null>(null);
	const sessionRef = useRef<PressSession | null>(null);
	const swallowClickSentenceIdRef = useRef<string | null>(null);
	const onSeekRef = useRef(onSeek);
	onSeekRef.current = onSeek;

	const clearSessionTimers = useCallback((session: PressSession | null) => {
		if (!session) return;
		if (session.chargeTimer !== null) {
			clearTimeout(session.chargeTimer);
			session.chargeTimer = null;
		}
		if (session.commitTimer !== null) {
			clearTimeout(session.commitTimer);
			session.commitTimer = null;
		}
	}, []);

	const cancelSession = useCallback(() => {
		clearSessionTimers(sessionRef.current);
		sessionRef.current = null;
		setChargingSentenceId(null);
	}, [clearSessionTimers]);

	// Cancel pending press charge on scroll, suppress native contextmenu during a
	// charging/committed long-press (e.g. iOS Safari), and clear timers on unmount.
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- cleans up active long-press timers and guards OS contextmenu during long-press
	useEffect(() => {
		const onScroll = () => {
			if (sessionRef.current && !sessionRef.current.committed) {
				cancelSession();
			}
		};
		const onContextMenu = (event: MouseEvent) => {
			const session = sessionRef.current;
			if (
				(session &&
					(session.committed || session.chargeTimer === null)) ||
				swallowClickSentenceIdRef.current !== null
			) {
				event.preventDefault();
			}
		};
		window.addEventListener("scroll", onScroll, {
			capture: true,
			passive: true,
		});
		window.addEventListener("contextmenu", onContextMenu, {
			capture: true,
		});
		return () => {
			window.removeEventListener("scroll", onScroll, { capture: true });
			window.removeEventListener("contextmenu", onContextMenu, {
				capture: true,
			});
			clearSessionTimers(sessionRef.current);
			sessionRef.current = null;
		};
	}, [cancelSession, clearSessionTimers]);

	const commitLift = useCallback((session: PressSession) => {
		session.committed = true;
		swallowClickSentenceIdRef.current = session.sentenceId;
		setChargingSentenceId(null);
		window.getSelection()?.removeAllRanges();
		if (document.activeElement instanceof HTMLElement) {
			document.activeElement.blur();
		}
		if (
			typeof navigator !== "undefined" &&
			typeof navigator.vibrate === "function"
		) {
			try {
				navigator.vibrate(10);
			} catch {
				// Ignore vibration restrictions.
			}
		}
		const anchor = measureSentenceAnchor(
			session.sentenceElement,
			session.rowElement,
		);
		setLifted({
			sentenceId: session.sentenceId,
			text: session.text,
			startMs: session.startMs,
			lang: session.lang,
			dir: session.dir,
			rect: anchor.rect,
			inkWidth: anchor.inkWidth,
			fontSize: anchor.fontSize,
			lineHeight: anchor.lineHeight,
			fontWeight: anchor.fontWeight,
			letterSpacing: anchor.letterSpacing,
			sentenceElement: session.sentenceElement,
		});
	}, []);

	const onRowPointerDown = useCallback(
		(
			event: ReactPointerEvent<HTMLElement>,
			meta: {
				readonly sentenceId: string;
				readonly text: string;
				readonly startMs?: number;
				readonly lang?: string;
				readonly dir: "ltr" | "rtl";
			},
		) => {
			if (event.button !== 0 && event.pointerType === "mouse") return;
			const target = event.target;
			if (!(target instanceof Element)) return;
			// Let the dedicated Play gutter button and pronoun badges own their clicks.
			if (
				target.closest(
					'[data-slot="sentence-seek-button"], [data-slot="explainer-badge"]',
				)
			) {
				return;
			}
			// Preserve PronounExplainer touch long-press on pronoun segments.
			if (
				event.pointerType === "touch" &&
				target.closest('[data-pronoun-explainer="true"]')
			) {
				return;
			}

			cancelSession();
			const startedOnBackground = !target.closest(
				'[data-slot="reader-segment"], button, a, input, textarea',
			);
			const rowElement = event.currentTarget;
			const sentenceElement =
				sentenceElements.current.get(meta.sentenceId) ??
				rowElement.querySelector<HTMLElement>("[data-sentence]");

			const session: PressSession = {
				pointerId: event.pointerId,
				pointerType: event.pointerType,
				sentenceId: meta.sentenceId,
				text: meta.text,
				startMs: meta.startMs,
				lang: meta.lang,
				dir: meta.dir,
				rowElement,
				sentenceElement,
				startedOnBackground,
				startX: event.clientX,
				startY: event.clientY,
				movedPastClick: false,
				committed: false,
				chargeTimer: null,
				commitTimer: null,
			};

			session.chargeTimer = setTimeout(() => {
				session.chargeTimer = null;
				if (sessionRef.current === session && !session.committed) {
					setChargingSentenceId(session.sentenceId);
				}
			}, PRESS_CHARGE_DELAY_MS);

			session.commitTimer = setTimeout(() => {
				if (sessionRef.current === session && !session.committed) {
					commitLift(session);
				}
			}, LIFT_COMMIT_DELAY_MS);

			sessionRef.current = session;
		},
		[cancelSession, commitLift, sentenceElements],
	);

	const onRowPointerMove = useCallback(
		(event: ReactPointerEvent<HTMLElement>) => {
			const session = sessionRef.current;
			if (!session || session.pointerId !== event.pointerId) return;
			const distance = Math.hypot(
				event.clientX - session.startX,
				event.clientY - session.startY,
			);
			if (distance > BG_CLICK_MOVE_PX) {
				session.movedPastClick = true;
			}
			if (!session.committed && distance > LONG_PRESS_MOVE_PX) {
				cancelSession();
			}
		},
		[cancelSession],
	);

	const onRowPointerUp = useCallback(
		(event: ReactPointerEvent<HTMLElement>) => {
			const session = sessionRef.current;
			if (!session || session.pointerId !== event.pointerId) return;
			const wasCommitted = session.committed;
			const shouldBgSeek =
				!wasCommitted &&
				session.startedOnBackground &&
				!session.movedPastClick &&
				session.startMs !== undefined;
			const startMs = session.startMs;

			cancelSession();

			if (!shouldBgSeek || startMs === undefined) return;
			// Never hijack a dismissive click meant to sweep an open Card Deck.
			if (document.querySelector('[data-form="card"]')) return;
			// Never fight an active browser text selection.
			const sel = window.getSelection();
			if (sel && !sel.isCollapsed) return;
			onSeekRef.current?.(startMs);
		},
		[cancelSession],
	);

	const onRowPointerCancel = useCallback(
		(event: ReactPointerEvent<HTMLElement>) => {
			if (sessionRef.current?.pointerId === event.pointerId) {
				cancelSession();
			}
		},
		[cancelSession],
	);

	const onRowClickCapture = useCallback(
		(event: ReactMouseEvent<HTMLElement>, sentenceId: string) => {
			if (swallowClickSentenceIdRef.current === sentenceId) {
				swallowClickSentenceIdRef.current = null;
				event.preventDefault();
				event.stopPropagation();
			}
		},
		[],
	);

	const dismissLift = useCallback(() => {
		setLifted(null);
		setChargingSentenceId(null);
	}, []);

	return {
		chargingSentenceId,
		lifted,
		dismissLift,
		onRowPointerDown,
		onRowPointerMove,
		onRowPointerUp,
		onRowPointerCancel,
		onRowClickCapture,
	} as const;
}
