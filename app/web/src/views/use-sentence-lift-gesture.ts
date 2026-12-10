import {
	type MouseEvent as ReactMouseEvent,
	type PointerEvent as ReactPointerEvent,
	type RefObject,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react";

const PRESS_CHARGE_DELAY_MS = 85;
const WORD_PRESS_CHARGE_DELAY_MS = 220;
const LIFT_COMMIT_TOUCH_MS = 350;
const LIFT_COMMIT_MOUSE_MS = 380;
const LONG_PRESS_MOVE_PX = 8;
const BG_CLICK_MOVE_PX = 6;
const CLICK_SWALLOW_TTL_MS = 400;

export type SentenceLiftActionKey = "play" | "translate" | "context";

export type SentenceLiftRowMeta = {
	readonly sentenceId: string;
	readonly text: string;
	readonly startMs?: number;
	readonly canPlay?: boolean;
	readonly isPlaybackActive?: boolean;
	readonly isPlaybackPlaying?: boolean;
	readonly lang?: string;
	readonly dir: "ltr" | "rtl";
};

export type SentenceLiftRowHandlers = {
	readonly onRowPointerDown: (
		event: ReactPointerEvent<HTMLElement>,
		meta: SentenceLiftRowMeta,
	) => void;
	readonly onRowPointerMove: (event: ReactPointerEvent<HTMLElement>) => void;
	readonly onRowPointerUp: (event: ReactPointerEvent<HTMLElement>) => void;
	readonly onRowPointerCancel: (
		event: ReactPointerEvent<HTMLElement>,
	) => void;
	readonly onRowClickCapture: (event: ReactMouseEvent<HTMLElement>) => void;
};

export type LiftedSentenceTarget = SentenceLiftRowMeta & {
	readonly source: "longpress" | "contextmenu";
	readonly pressX: number;
	readonly pressY: number;
	readonly sentenceElement: HTMLElement | null;
	readonly proseElement: HTMLElement | null;
};

type PressSession = SentenceLiftRowMeta & {
	readonly pointerId: number;
	readonly pointerType: string;
	readonly rowElement: HTMLElement;
	readonly sentenceElement: HTMLElement | null;
	readonly proseElement: HTMLElement | null;
	readonly startedOnBackground: boolean;
	readonly startX: number;
	readonly startY: number;
	movedPastClick: boolean;
	committed: boolean;
	chargeTimer: ReturnType<typeof setTimeout> | null;
	commitTimer: ReturnType<typeof setTimeout> | null;
};

function hasExpandedSelection(): boolean {
	const sel = window.getSelection();
	return Boolean(sel && !sel.isCollapsed);
}

function isLiftExemptTarget(target: Element): boolean {
	return Boolean(
		target.closest(
			'[data-slot="sentence-seek-button"], [data-slot="explainer-badge"]',
		),
	);
}

function triggerHaptic(ms: number): void {
	if (
		typeof navigator !== "undefined" &&
		typeof navigator.vibrate === "function"
	) {
		try {
			navigator.vibrate(ms);
		} catch {
			// Ignore browser vibration restrictions.
		}
	}
}

function hitTestLiftAction(x: number, y: number): SentenceLiftActionKey | null {
	if (typeof document.elementFromPoint !== "function") return null;
	const hit = document.elementFromPoint(x, y);
	const key =
		hit?.closest<HTMLElement>("[data-lift-action]")?.dataset.liftAction;
	if (key === "play" || key === "translate" || key === "context") return key;
	return null;
}

/**
 * Recognizes quiet in-place sentence lifts (long-press + desktop right-click +
 * iOS hold-slide-release) and safe quick-clicks on empty cue row background,
 * without colliding with word lookups, drag-to-translate, Deck sweeps, or
 * native text selection.
 */
export function useSentenceLiftGesture({
	onSeek,
	onPlaySentence,
	onLiftOpenChange,
	sentenceElements,
	resolveRowMeta,
}: {
	readonly onSeek?: (startMs: number) => void;
	readonly onPlaySentence?: (meta: SentenceLiftRowMeta) => void;
	readonly onLiftOpenChange?: (open: boolean) => void;
	readonly sentenceElements: RefObject<Map<string, HTMLParagraphElement>>;
	/** Resolves row metadata by `sentenceId` so desktop right-click works cleanly via native `contextmenu`. */
	readonly resolveRowMeta?: (
		sentenceId: string,
	) => SentenceLiftRowMeta | null;
}) {
	const [chargingSentenceId, setChargingSentenceId] = useState<string | null>(
		null,
	);
	const [lifted, setLifted] = useState<LiftedSentenceTarget | null>(null);
	const [scrubbedAction, setScrubbedAction] =
		useState<SentenceLiftActionKey | null>(null);

	const sessionRef = useRef<PressSession | null>(null);
	const holdingPointerIdRef = useRef<number | null>(null);
	const scrubbedActionRef = useRef<SentenceLiftActionKey | null>(null);
	const swallowClickUntilRef = useRef(0);
	const dismissedAtRef = useRef(0);
	const liftOpenRef = useRef(false);
	const onSeekRef = useRef(onSeek);
	onSeekRef.current = onSeek;
	const onPlaySentenceRef = useRef(onPlaySentence);
	onPlaySentenceRef.current = onPlaySentence;
	const onLiftOpenChangeRef = useRef(onLiftOpenChange);
	onLiftOpenChangeRef.current = onLiftOpenChange;
	const resolveRowMetaRef = useRef(resolveRowMeta);
	resolveRowMetaRef.current = resolveRowMeta;

	const notifyLiftOpen = useCallback((open: boolean) => {
		if (liftOpenRef.current === open) return;
		liftOpenRef.current = open;
		onLiftOpenChangeRef.current?.(open);
	}, []);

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

	const dismissLift = useCallback(() => {
		if (liftOpenRef.current) {
			dismissedAtRef.current = performance.now();
		}
		clearSessionTimers(sessionRef.current);
		sessionRef.current = null;
		holdingPointerIdRef.current = null;
		scrubbedActionRef.current = null;
		swallowClickUntilRef.current = 0;
		setScrubbedAction(null);
		setLifted(null);
		setChargingSentenceId(null);
		notifyLiftOpen(false);
	}, [clearSessionTimers, notifyLiftOpen]);

	const openLiftedTarget = useCallback(
		(target: LiftedSentenceTarget) => {
			setChargingSentenceId(null);
			window.getSelection()?.removeAllRanges();
			if (document.activeElement instanceof HTMLElement) {
				document.activeElement.blur();
			}
			setLifted(target);
			notifyLiftOpen(true);
		},
		[notifyLiftOpen],
	);

	// Signal SelectionTranslation to stay quiet while a sentence lift is charging or open.
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- coordinates global body attribute with SelectionTranslation while lift is active
	useEffect(() => {
		const active = chargingSentenceId !== null || lifted !== null;
		if (active) {
			document.body.dataset.sentenceLiftOpen = "true";
		} else {
			delete document.body.dataset.sentenceLiftOpen;
		}
		return () => {
			delete document.body.dataset.sentenceLiftOpen;
		};
	}, [chargingSentenceId, lifted]);

	// Manage scroll cancellation, OS contextmenu guard during hold, one-shot
	// capture-phase click suppression (never leaks!), and hold-slide-release.
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- manages global pointer/scroll/click listeners during active long-press and hold-slide-release
	useEffect(() => {
		const onScroll = () => {
			if (sessionRef.current && !sessionRef.current.committed) {
				cancelSession();
			}
		};
		const onContextMenu = (event: MouseEvent) => {
			const session = sessionRef.current;
			const holding = holdingPointerIdRef.current !== null;
			if (
				holding ||
				(session && (session.committed || session.chargeTimer === null))
			) {
				event.preventDefault();
				return;
			}
			const target = event.target;
			if (!(target instanceof Element)) return;
			if (isLiftExemptTarget(target) || hasExpandedSelection()) return;
			const row = target.closest<HTMLElement>(
				'[data-slot="transcript-cue"]',
			);
			const sentenceEl =
				row?.querySelector<HTMLElement>("[data-sentence]") ?? null;
			const sentenceId = sentenceEl?.dataset.sentence;
			if (!row || !sentenceId) return;
			const meta = resolveRowMetaRef.current?.(sentenceId);
			if (!meta) return;
			event.preventDefault();
			cancelSession();
			const proseElement =
				row.querySelector<HTMLElement>(
					'[data-slot="transcript-cue-prose"]',
				) ?? sentenceEl;
			openLiftedTarget({
				...meta,
				source: "contextmenu",
				pressX: event.clientX,
				pressY: event.clientY,
				sentenceElement:
					sentenceElements.current.get(sentenceId) ?? sentenceEl,
				proseElement,
			});
		};
		const onWindowClickCapture = (event: MouseEvent) => {
			if (performance.now() <= swallowClickUntilRef.current) {
				swallowClickUntilRef.current = 0;
				event.preventDefault();
				event.stopPropagation();
			}
		};
		const onWindowPointerMove = (event: PointerEvent) => {
			if (holdingPointerIdRef.current !== event.pointerId) return;
			const next = hitTestLiftAction(event.clientX, event.clientY);
			if (next !== scrubbedActionRef.current) {
				scrubbedActionRef.current = next;
				setScrubbedAction(next);
				if (next !== null) triggerHaptic(5);
			}
		};
		const onWindowPointerUp = (event: PointerEvent) => {
			if (holdingPointerIdRef.current !== event.pointerId) return;
			holdingPointerIdRef.current = null;
			clearSessionTimers(sessionRef.current);
			sessionRef.current = null;
			swallowClickUntilRef.current =
				performance.now() + CLICK_SWALLOW_TTL_MS;
			const chosen = scrubbedActionRef.current;
			scrubbedActionRef.current = null;
			setScrubbedAction(null);
			if (chosen) {
				// Release directly onto an action item executes it in one continuous gesture.
				swallowClickUntilRef.current = 0;
				const btn = document.querySelector<HTMLButtonElement>(
					`[data-lift-action="${chosen}"]`,
				);
				btn?.click();
			}
		};
		const onWindowPointerCancel = (event: PointerEvent) => {
			if (holdingPointerIdRef.current !== event.pointerId) return;
			// Keep capsule open on iOS Safari mid-hold pointercancel.
			holdingPointerIdRef.current = null;
			clearSessionTimers(sessionRef.current);
			sessionRef.current = null;
			scrubbedActionRef.current = null;
			setScrubbedAction(null);
		};

		window.addEventListener("scroll", onScroll, {
			capture: true,
			passive: true,
		});
		window.addEventListener("contextmenu", onContextMenu, {
			capture: true,
		});
		window.addEventListener("click", onWindowClickCapture, {
			capture: true,
		});
		window.addEventListener("pointermove", onWindowPointerMove, {
			capture: true,
			passive: true,
		});
		window.addEventListener("pointerup", onWindowPointerUp, {
			capture: true,
		});
		window.addEventListener("pointercancel", onWindowPointerCancel, {
			capture: true,
		});
		return () => {
			window.removeEventListener("scroll", onScroll, { capture: true });
			window.removeEventListener("contextmenu", onContextMenu, {
				capture: true,
			});
			window.removeEventListener("click", onWindowClickCapture, {
				capture: true,
			});
			window.removeEventListener("pointermove", onWindowPointerMove, {
				capture: true,
			});
			window.removeEventListener("pointerup", onWindowPointerUp, {
				capture: true,
			});
			window.removeEventListener("pointercancel", onWindowPointerCancel, {
				capture: true,
			});
			clearSessionTimers(sessionRef.current);
			sessionRef.current = null;
			holdingPointerIdRef.current = null;
			if (liftOpenRef.current) {
				liftOpenRef.current = false;
				onLiftOpenChangeRef.current?.(false);
			}
		};
	}, [cancelSession, clearSessionTimers, openLiftedTarget, sentenceElements]);

	const commitLift = useCallback(
		(session: PressSession) => {
			session.committed = true;
			holdingPointerIdRef.current = session.pointerId;
			swallowClickUntilRef.current =
				performance.now() + CLICK_SWALLOW_TTL_MS;
			triggerHaptic(10);
			openLiftedTarget({
				sentenceId: session.sentenceId,
				text: session.text,
				startMs: session.startMs,
				canPlay: session.canPlay,
				isPlaybackActive: session.isPlaybackActive,
				isPlaybackPlaying: session.isPlaybackPlaying,
				lang: session.lang,
				dir: session.dir,
				source: "longpress",
				pressX: session.startX,
				pressY: session.startY,
				sentenceElement: session.sentenceElement,
				proseElement: session.proseElement,
			});
		},
		[openLiftedTarget],
	);

	const onRowPointerDown = useCallback(
		(event: ReactPointerEvent<HTMLElement>, meta: SentenceLiftRowMeta) => {
			swallowClickUntilRef.current = 0;
			if (event.button !== 0 && event.pointerType === "mouse") return;
			const target = event.target;
			if (!(target instanceof Element)) return;
			if (isLiftExemptTarget(target)) return;
			if (hasExpandedSelection()) return;
			// Preserve PronounExplainer touch long-press on pronoun segments.
			if (
				event.pointerType === "touch" &&
				target.closest('[data-pronoun-explainer="true"]')
			) {
				return;
			}

			cancelSession();
			const justDismissed =
				performance.now() - dismissedAtRef.current < 80;
			const startedOnWord = Boolean(
				target.closest('[data-slot="reader-segment"]'),
			);
			const startedOnBackground =
				!justDismissed &&
				!target.closest(
					'[data-slot="reader-segment"], button, a, input, textarea',
				);
			const rowElement = event.currentTarget;
			const sentenceElement =
				sentenceElements.current.get(meta.sentenceId) ??
				rowElement.querySelector<HTMLElement>("[data-sentence]");
			const proseElement =
				rowElement.querySelector<HTMLElement>(
					'[data-slot="transcript-cue-prose"]',
				) ?? sentenceElement;

			const session: PressSession = {
				...meta,
				pointerId: event.pointerId,
				pointerType: event.pointerType,
				rowElement,
				sentenceElement,
				proseElement,
				startedOnBackground,
				startX: event.clientX,
				startY: event.clientY,
				movedPastClick: false,
				committed: false,
				chargeTimer: null,
				commitTimer: null,
			};

			const chargeDelay = startedOnWord
				? WORD_PRESS_CHARGE_DELAY_MS
				: PRESS_CHARGE_DELAY_MS;
			const commitDelay =
				event.pointerType === "touch"
					? LIFT_COMMIT_TOUCH_MS
					: LIFT_COMMIT_MOUSE_MS;

			session.chargeTimer = setTimeout(() => {
				session.chargeTimer = null;
				if (
					sessionRef.current === session &&
					!session.committed &&
					!hasExpandedSelection()
				) {
					setChargingSentenceId(session.sentenceId);
				}
			}, chargeDelay);

			session.commitTimer = setTimeout(() => {
				if (
					sessionRef.current === session &&
					!session.committed &&
					!hasExpandedSelection()
				) {
					commitLift(session);
				}
			}, commitDelay);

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
			const shouldBgPlay =
				!wasCommitted &&
				session.startedOnBackground &&
				!session.movedPastClick &&
				(session.startMs !== undefined || Boolean(session.canPlay));
			const startMs = session.startMs;
			const playMeta: SentenceLiftRowMeta = {
				sentenceId: session.sentenceId,
				text: session.text,
				startMs: session.startMs,
				canPlay: session.canPlay,
				isPlaybackActive: session.isPlaybackActive,
				isPlaybackPlaying: session.isPlaybackPlaying,
				lang: session.lang,
				dir: session.dir,
			};

			cancelSession();

			if (!shouldBgPlay) return;
			// Never hijack a dismissive click meant to sweep an open Card Deck or lifted capsule.
			if (document.querySelector('[data-form="card"]')) return;
			if (liftOpenRef.current) return;
			if (hasExpandedSelection()) return;
			if (startMs !== undefined && onSeekRef.current) {
				onSeekRef.current(startMs);
				return;
			}
			if (playMeta.canPlay) {
				onPlaySentenceRef.current?.(playMeta);
			}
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
		(event: ReactMouseEvent<HTMLElement>) => {
			if (performance.now() <= swallowClickUntilRef.current) {
				swallowClickUntilRef.current = 0;
				event.preventDefault();
				event.stopPropagation();
			}
		},
		[],
	);

	return {
		chargingSentenceId,
		lifted,
		scrubbedAction,
		dismissLift,
		onRowPointerDown,
		onRowPointerMove,
		onRowPointerUp,
		onRowPointerCancel,
		onRowClickCapture,
	} as const;
}
