import {
	BookOpenIcon,
	LanguagesIcon,
	PlayIcon,
	RotateCcwIcon,
	SquareIcon,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
	Fragment,
	type ReactNode,
	type RefObject,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { createPortal } from "react-dom";
import type {
	LiftedSentenceTarget,
	SentenceLiftActionKey,
} from "@/views/use-sentence-lift-gesture";
import {
	motionOf,
	SENTENCE_MENU,
	SENTENCE_MENU_EXIT,
	SENTENCE_REDUCED,
} from "@/workspace/motion/motion-spec";
import { useDeckReducedMotion } from "@/workspace/motion/reduced-motion";
import { formatTimestampMs } from "../../shared/youtube";

const CAPSULE_GAP_PX = 8;
const VIEWPORT_MARGIN_PX = 12;
const FALLBACK_CAPSULE_WIDTH_PX = 256;
const FALLBACK_CAPSULE_HEIGHT_PX = 38;

type CapsulePlacement = {
	readonly left: number;
	readonly top: number;
	readonly placement: "below" | "above";
	readonly originX: number;
};

function clamp(value: number, low: number, high: number): number {
	return Math.min(Math.max(value, low), Math.max(low, high));
}

function readSafeInset(name: string): number {
	if (typeof getComputedStyle !== "function") return 0;
	const raw = getComputedStyle(document.documentElement)
		.getPropertyValue(name)
		.trim();
	const parsed = Number.parseFloat(raw);
	return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function measureSentenceInkBounds(
	sentenceElement: HTMLElement | null,
	fallbackRect: DOMRect,
): { readonly left: number; readonly right: number } {
	if (!sentenceElement || typeof document.createRange !== "function") {
		return { left: fallbackRect.left, right: fallbackRect.right };
	}
	try {
		const range = document.createRange();
		range.selectNodeContents(sentenceElement);
		const rects = Array.from(range.getClientRects()).filter(
			(r) => r.width > 0.5 && r.height > 0.5,
		);
		if (rects.length === 0) {
			return { left: fallbackRect.left, right: fallbackRect.right };
		}
		return {
			left: Math.min(...rects.map((r) => r.left)),
			right: Math.max(...rects.map((r) => r.right)),
		};
	} catch {
		return { left: fallbackRect.left, right: fallbackRect.right };
	}
}

function openDeckTopLimit(): number {
	const cards = document.querySelectorAll<HTMLElement>('[data-form="card"]');
	let minTop = Number.POSITIVE_INFINITY;
	for (const card of cards) {
		const rect = card.getBoundingClientRect();
		if (rect.height > 0 && rect.top < minTop) minTop = rect.top;
	}
	return minTop;
}

function computeCapsulePlacement(
	lifted: LiftedSentenceTarget,
	menuEl: HTMLElement | null,
): CapsulePlacement | null {
	const anchorEl = lifted.proseElement ?? lifted.sentenceElement;
	if (!anchorEl?.isConnected) return null;

	const rect = anchorEl.getBoundingClientRect();
	const scroller = anchorEl.closest<HTMLElement>("[data-scroller]");
	if (scroller) {
		const sr = scroller.getBoundingClientRect();
		if (sr.height > 0 && (rect.bottom < sr.top || rect.top > sr.bottom)) {
			return null;
		}
	}

	const vv = window.visualViewport;
	const vw = vv?.width ?? window.innerWidth;
	const vh = vv?.height ?? window.innerHeight;
	const safeTop = Math.max(
		VIEWPORT_MARGIN_PX,
		readSafeInset("--safe-area-top") + 8,
	);
	const safeBottom = Math.max(
		VIEWPORT_MARGIN_PX,
		readSafeInset("--safe-area-bottom") + 8,
	);
	const availableBottom = Math.min(vh - safeBottom, openDeckTopLimit() - 8);

	const menuW =
		menuEl && menuEl.offsetWidth > 0
			? menuEl.offsetWidth
			: FALLBACK_CAPSULE_WIDTH_PX;
	const menuH =
		menuEl && menuEl.offsetHeight > 0
			? menuEl.offsetHeight
			: FALLBACK_CAPSULE_HEIGHT_PX;

	const ink = measureSentenceInkBounds(lifted.sentenceElement, rect);
	const inkWidth = Math.max(0, ink.right - ink.left);
	const inkCenter = (ink.left + ink.right) / 2;
	const anchorX =
		inkWidth <= menuW + 32 || lifted.pressX <= 0
			? inkCenter
			: clamp(lifted.pressX, ink.left + menuW / 2, ink.right - menuW / 2);

	const left = Math.round(
		clamp(
			anchorX - menuW / 2,
			VIEWPORT_MARGIN_PX,
			vw - menuW - VIEWPORT_MARGIN_PX,
		),
	);
	const originX = Math.round(
		clamp(anchorX - left, 18, Math.max(18, menuW - 18)),
	);

	const belowTop = rect.bottom + CAPSULE_GAP_PX;
	const aboveTop = rect.top - CAPSULE_GAP_PX - menuH;
	const fitsBelow = belowTop + menuH <= availableBottom;
	const fitsAbove = aboveTop >= safeTop;

	if (fitsBelow) {
		return {
			left,
			top: Math.round(belowTop),
			placement: "below",
			originX,
		};
	}
	if (fitsAbove) {
		return {
			left,
			top: Math.round(aboveTop),
			placement: "above",
			originX,
		};
	}
	return {
		left,
		top: Math.round(
			clamp(
				lifted.pressY > 0 ? lifted.pressY + CAPSULE_GAP_PX : belowTop,
				safeTop,
				Math.max(safeTop, availableBottom - menuH),
			),
		),
		placement: "below",
		originX,
	};
}

function useCapsuleTracking(
	lifted: LiftedSentenceTarget | null,
	menuRef: RefObject<HTMLDivElement | null>,
	onDismiss: () => void,
): CapsulePlacement | null {
	const [placement, setPlacement] = useState<CapsulePlacement | null>(null);
	const onDismissRef = useRef(onDismiss);
	onDismissRef.current = onDismiss;

	// Track live sentence geometry across micro-scrolls/resizes and dismiss if scrolled away.
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- measures live DOM sentence bounds to keep zero-scrim action capsule anchored 1:1
	useLayoutEffect(() => {
		if (!lifted) {
			setPlacement(null);
			return;
		}
		const measure = (dismissIfOffscreen: boolean) => {
			const next = computeCapsulePlacement(lifted, menuRef.current);
			if (!next) {
				if (dismissIfOffscreen) onDismissRef.current();
				return;
			}
			setPlacement(next);
		};
		measure(false);

		let frame = 0;
		const schedule = () => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(() => measure(true));
		};
		window.addEventListener("scroll", schedule, {
			capture: true,
			passive: true,
		});
		window.addEventListener("resize", schedule);
		return () => {
			cancelAnimationFrame(frame);
			window.removeEventListener("scroll", schedule, { capture: true });
			window.removeEventListener("resize", schedule);
		};
	}, [lifted, menuRef]);

	return placement;
}

function moveCapsuleFocus(key: string, menuEl: HTMLDivElement | null): boolean {
	const items =
		menuEl?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]');
	if (!items || items.length === 0) return false;
	const list = Array.from(items);
	if (key === "Home") {
		list[0]?.focus();
		return true;
	}
	if (key === "End") {
		list[list.length - 1]?.focus();
		return true;
	}
	if (
		key !== "ArrowRight" &&
		key !== "ArrowLeft" &&
		key !== "ArrowDown" &&
		key !== "ArrowUp"
	) {
		return false;
	}
	const activeIdx = list.indexOf(document.activeElement as HTMLButtonElement);
	const forward = key === "ArrowRight" || key === "ArrowDown";
	const next =
		activeIdx === -1
			? forward
				? 0
				: list.length - 1
			: (activeIdx + (forward ? 1 : -1) + list.length) % list.length;
	list[next]?.focus();
	return true;
}

function useCapsuleDismissAndKeys(
	lifted: LiftedSentenceTarget | null,
	menuRef: RefObject<HTMLDivElement | null>,
	onClose: () => void,
): void {
	// Keyboard navigation (Escape + ArrowLeft/Right/Up/Down + Home/End), outside pointerdown, and iframe blur.
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- manages global dismissal & horizontal roving keyboard focus while capsule is open
	useEffect(() => {
		if (!lifted) return;
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				event.preventDefault();
				event.stopPropagation();
				onClose();
				return;
			}
			if (moveCapsuleFocus(event.key, menuRef.current)) {
				event.preventDefault();
			}
		};
		const onPointerDown = (event: PointerEvent) => {
			if (
				event.target instanceof Node &&
				menuRef.current?.contains(event.target)
			) {
				return;
			}
			onClose();
		};
		const onWindowBlur = () => {
			onClose();
		};

		window.addEventListener("keydown", onKeyDown, { capture: true });
		window.addEventListener("pointerdown", onPointerDown, {
			capture: true,
		});
		window.addEventListener("blur", onWindowBlur);
		return () => {
			window.removeEventListener("keydown", onKeyDown, { capture: true });
			window.removeEventListener("pointerdown", onPointerDown, {
				capture: true,
			});
			window.removeEventListener("blur", onWindowBlur);
		};
	}, [lifted, menuRef, onClose]);
}

function buildCapsuleItems({
	lifted,
	timeLabel,
	scrubbedAction,
	onClose,
	onPlay,
	onPlaySentence,
	onTranslate,
	onContext,
}: {
	readonly lifted: LiftedSentenceTarget;
	readonly timeLabel: string | null;
	readonly scrubbedAction: SentenceLiftActionKey | null;
	readonly onClose: () => void;
	readonly onPlay?: (startMs: number) => void;
	readonly onPlaySentence?: (lifted: LiftedSentenceTarget) => void;
	readonly onTranslate?: (sentenceElement: HTMLElement) => void;
	readonly onContext?: (sentenceElement: HTMLElement) => void;
}): readonly {
	readonly key: SentenceLiftActionKey;
	readonly node: ReactNode;
}[] {
	const itemClass = (scrubbed: boolean) =>
		`group/item relative inline-flex h-7 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-full ps-2.5 pe-3 text-[0.8125rem] leading-none font-medium tracking-[-0.01em] whitespace-nowrap text-ink transition-[background-color,color,scale] duration-150 ease-out after:absolute after:-inset-y-1.5 after:inset-x-0 after:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-link/60 active:scale-[0.96] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-raised [@media(pointer:coarse)]:h-9 [@media(pointer:coarse)]:ps-3 [@media(pointer:coarse)]:pe-3.5 [@media(pointer:coarse)]:text-sm [@media(pointer:coarse)]:after:-inset-y-1 ${
			scrubbed ? "bg-raised" : ""
		}`;

	const items: {
		readonly key: SentenceLiftActionKey;
		readonly node: ReactNode;
	}[] = [];

	const canTimedPlay = Boolean(onPlay && lifted.startMs !== undefined);
	const canTtsPlay = Boolean(
		!canTimedPlay && onPlaySentence && lifted.canPlay,
	);

	if (canTimedPlay || canTtsPlay) {
		const isReplaying = Boolean(
			lifted.isPlaybackActive && lifted.isPlaybackPlaying,
		);
		items.push({
			key: "play",
			node: (
				<button
					type="button"
					role="menuitem"
					data-slot="sentence-lift-play"
					data-lift-action="play"
					data-scrubbed={scrubbedAction === "play" || undefined}
					onClick={() => {
						// Trigger playback before closing the lift hold.
						if (onPlay && lifted.startMs !== undefined) {
							onPlay(lifted.startMs);
						} else if (onPlaySentence) {
							onPlaySentence(lifted);
						}
						onClose();
					}}
					className={itemClass(scrubbedAction === "play")}
				>
					{isReplaying ? (
						canTimedPlay ? (
							<RotateCcwIcon
								aria-hidden="true"
								className="size-3.5 shrink-0 stroke-[1.75] text-ink-soft transition-colors duration-150 ease-out [@media(hover:hover)_and_(pointer:fine)]:group-hover/item:text-ink"
							/>
						) : (
							<SquareIcon
								aria-hidden="true"
								className="size-2.5 shrink-0 fill-current stroke-none text-ink-soft transition-colors duration-150 ease-out [@media(hover:hover)_and_(pointer:fine)]:group-hover/item:text-ink [@media(pointer:coarse)]:size-3"
							/>
						)
					) : (
						<PlayIcon
							aria-hidden="true"
							className="size-3 shrink-0 translate-x-[1px] fill-current stroke-[1.5] [stroke-linejoin:round] text-ink-soft transition-colors duration-150 ease-out [@media(hover:hover)_and_(pointer:fine)]:group-hover/item:text-ink [@media(pointer:coarse)]:size-3.5"
						/>
					)}
					<span>
						{isReplaying
							? canTimedPlay
								? "Replay"
								: "Stop"
							: "Play"}
					</span>
					{canTimedPlay && timeLabel ? (
						<bdi
							dir="ltr"
							className="font-mono text-[0.75rem] leading-none font-normal tabular-nums text-ink-muted"
						>
							{timeLabel}
						</bdi>
					) : null}
				</button>
			),
		});
	}

	if (onTranslate && lifted.sentenceElement) {
		const el = lifted.sentenceElement;
		items.push({
			key: "translate",
			node: (
				<button
					type="button"
					role="menuitem"
					data-slot="sentence-lift-translate"
					data-lift-action="translate"
					data-scrubbed={scrubbedAction === "translate" || undefined}
					onClick={() => {
						// Mount translation gloss first so video stays seamlessly paused across handoff.
						onTranslate(el);
						onClose();
					}}
					className={itemClass(scrubbedAction === "translate")}
				>
					<LanguagesIcon
						aria-hidden="true"
						className="size-3.5 shrink-0 stroke-[1.75] text-primary [@media(pointer:coarse)]:size-4"
					/>
					<span>Translate</span>
				</button>
			),
		});
	}

	if (onContext && lifted.sentenceElement) {
		const el = lifted.sentenceElement;
		items.push({
			key: "context",
			node: (
				<button
					type="button"
					role="menuitem"
					data-slot="sentence-lift-context"
					data-lift-action="context"
					data-scrubbed={scrubbedAction === "context" || undefined}
					onClick={() => {
						// Mount passage context first so video stays seamlessly paused across handoff.
						onContext(el);
						onClose();
					}}
					className={itemClass(scrubbedAction === "context")}
				>
					<BookOpenIcon
						aria-hidden="true"
						className="size-3.5 shrink-0 stroke-[1.75] text-ink-muted [@media(pointer:coarse)]:size-4"
					/>
					<span>Context</span>
				</button>
			),
		});
	}

	return items;
}

/**
 * Quiet, zero-scrim floating horizontal action capsule anchored to an in-place
 * lifted sentence (`Play` / `Replay` + `Translate` + `Context`). Matches
 * `SelectionActionPill`'s stationery surface and animates strictly through
 * declared `motion-spec.ts` specs.
 */
export function SentenceLiftOverlay({
	lifted,
	scrubbedAction = null,
	onClose,
	onPlay,
	onPlaySentence,
	onTranslate,
	onContext,
}: {
	readonly lifted: LiftedSentenceTarget | null;
	readonly scrubbedAction?: SentenceLiftActionKey | null;
	readonly onClose: () => void;
	readonly onPlay?: (startMs: number) => void;
	readonly onPlaySentence?: (lifted: LiftedSentenceTarget) => void;
	readonly onTranslate?: (sentenceElement: HTMLElement) => void;
	readonly onContext?: (sentenceElement: HTMLElement) => void;
}) {
	const reduce = useDeckReducedMotion();
	const menuRef = useRef<HTMLDivElement>(null);
	const everLiftedRef = useRef(false);
	if (lifted) everLiftedRef.current = true;

	const menuEnter = useMemo(
		() => motionOf(reduce ? SENTENCE_REDUCED : SENTENCE_MENU),
		[reduce],
	);
	const menuExit = useMemo(
		() => motionOf(reduce ? SENTENCE_REDUCED : SENTENCE_MENU_EXIT),
		[reduce],
	);

	const placement = useCapsuleTracking(lifted, menuRef, onClose);
	useCapsuleDismissAndKeys(lifted, menuRef, onClose);

	if (
		typeof document === "undefined" ||
		(!lifted && !everLiftedRef.current)
	) {
		return null;
	}

	const timeLabel =
		lifted?.startMs !== undefined
			? formatTimestampMs(lifted.startMs)
			: null;
	const items = lifted
		? buildCapsuleItems({
				lifted,
				timeLabel,
				scrubbedAction,
				onClose,
				onPlay,
				onPlaySentence,
				onTranslate,
				onContext,
			})
		: [];

	const side = placement?.placement ?? "below";
	const enterOffset = side === "above" ? 4 : -4;
	const exitOffset = side === "above" ? 2 : -2;
	const initial = reduce
		? { opacity: 0 }
		: {
				opacity: 0,
				transform: `translateY(${enterOffset}px) scale(0.94)`,
			};
	const animate = reduce
		? { opacity: 1, transition: menuEnter }
		: {
				opacity: 1,
				transform: "translateY(0px) scale(1)",
				transition: menuEnter,
			};
	const exit = reduce
		? { opacity: 0, transition: menuExit }
		: {
				opacity: 0,
				transform: `translateY(${exitOffset}px) scale(0.96)`,
				transition: menuExit,
			};

	return createPortal(
		<AnimatePresence>
			{lifted && items.length > 0 ? (
				<motion.div
					key={lifted.sentenceId}
					ref={menuRef}
					role="menu"
					aria-orientation="horizontal"
					aria-label="Sentence actions"
					dir="ltr"
					lang="en"
					data-slot="sentence-lift-menu"
					data-placement={side}
					initial={initial}
					animate={animate}
					exit={exit}
					style={{
						left: placement ? `${placement.left}px` : "-9999px",
						top: placement ? `${placement.top}px` : "-9999px",
						visibility: placement ? "visible" : "hidden",
						transformOrigin: `${placement?.originX ?? 100}px ${side === "above" ? "100%" : "0%"}`,
					}}
					className="fixed z-50 inline-flex w-max max-w-[calc(100vw-1.5rem)] items-center rounded-full border border-[var(--border-card-rest)] bg-popover p-1 text-ink shadow-[var(--shadow-popover)] [@media(prefers-contrast:more)]:ring-1 [@media(prefers-contrast:more)]:ring-line-strong"
				>
					{items.map((item, index) => (
						<Fragment key={item.key}>
							{index > 0 ? (
								<span
									data-slot="capsule-sep"
									aria-hidden="true"
									className="mx-0.5 h-3.5 w-px shrink-0 bg-hairline transition-opacity duration-150 ease-out [@media(pointer:coarse)]:h-4"
								/>
							) : null}
							{item.node}
						</Fragment>
					))}
				</motion.div>
			) : null}
		</AnimatePresence>,
		document.body,
	);
}
