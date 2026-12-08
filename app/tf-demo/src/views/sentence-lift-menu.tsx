import { LanguagesIcon, PlayIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type RefObject, useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import type { LiftedSentenceTarget } from "@/views/use-sentence-lift-gesture";
import {
	motionOf,
	SENTENCE_LIFT,
	SENTENCE_LIFT_EXIT,
	SENTENCE_MENU,
	SENTENCE_MENU_EXIT,
	SENTENCE_REDUCED,
	SENTENCE_SCRIM,
	SENTENCE_SCRIM_EXIT,
} from "@/workspace/motion/motion-spec";
import { useDeckReducedMotion } from "@/workspace/motion/reduced-motion";
import { formatTimestampMs } from "../../shared/youtube";

const CARD_PAD_X_PX = 16;
const CARD_PAD_Y_PX = 12;
const MENU_WIDTH_PX = 208;
const MENU_ESTIMATED_HEIGHT_PX = 96;
const MENU_GAP_PX = 8;
const VIEWPORT_MARGIN_PX = 16;

function SentenceLiftPreviewCard({
	lifted,
	proseClassName,
	cardShiftY,
	reduce,
	enterTransition,
	exitTransition,
}: {
	readonly lifted: LiftedSentenceTarget;
	readonly proseClassName: string;
	readonly cardShiftY: number;
	readonly reduce: boolean;
	readonly enterTransition: ReturnType<typeof motionOf>;
	readonly exitTransition: ReturnType<typeof motionOf>;
}) {
	const initial = reduce
		? { opacity: 0 }
		: { opacity: 0.96, scale: 0.985, y: 0 };
	const animate = reduce
		? { opacity: 1, transition: enterTransition }
		: {
				opacity: 1,
				scale: 1.012,
				y: cardShiftY,
				transition: enterTransition,
			};
	const exit = reduce
		? { opacity: 0, transition: exitTransition }
		: { opacity: 0, scale: 0.99, y: 0, transition: exitTransition };

	const proseStyle =
		lifted.fontSize ||
		lifted.lineHeight ||
		lifted.fontWeight ||
		lifted.letterSpacing
			? {
					...(lifted.fontSize ? { fontSize: lifted.fontSize } : {}),
					...(lifted.lineHeight
						? { lineHeight: lifted.lineHeight }
						: {}),
					...(lifted.fontWeight
						? { fontWeight: lifted.fontWeight }
						: {}),
					...(lifted.letterSpacing
						? { letterSpacing: lifted.letterSpacing }
						: {}),
				}
			: undefined;

	return (
		<motion.div
			data-slot="sentence-lift-card"
			lang={lifted.lang}
			dir={lifted.dir}
			initial={initial}
			animate={animate}
			exit={exit}
			style={{
				transformOrigin:
					lifted.dir === "rtl" ? "right center" : "left center",
			}}
			className="w-fit min-w-[7rem] max-w-full overflow-hidden rounded-2xl bg-[var(--surface-lift-card)] px-4 py-3 text-ink shadow-[var(--shadow-lift-card)] [@media(prefers-contrast:more)]:ring-1 [@media(prefers-contrast:more)]:ring-line-strong"
		>
			<p
				style={proseStyle}
				className={`${proseClassName} text-start text-ink`}
			>
				{lifted.text}
			</p>
		</motion.div>
	);
}

function menuTransformOrigin(
	placement: "below" | "above",
	dir: "ltr" | "rtl",
): string {
	const vertical = placement === "above" ? "bottom" : "top";
	const horizontal = dir === "rtl" ? "right" : "left";
	return `${vertical} ${horizontal}`;
}

function SentenceLiftActionMenu({
	menuRef,
	lifted,
	timeLabel,
	menuPlacement,
	reduce,
	enterTransition,
	exitTransition,
	onClose,
	onPlay,
	onTranslate,
}: {
	readonly menuRef: RefObject<HTMLDivElement | null>;
	readonly lifted: LiftedSentenceTarget;
	readonly timeLabel: string | null;
	readonly menuPlacement: "below" | "above";
	readonly reduce: boolean;
	readonly enterTransition: ReturnType<typeof motionOf>;
	readonly exitTransition: ReturnType<typeof motionOf>;
	readonly onClose: () => void;
	readonly onPlay?: (startMs: number) => void;
	readonly onTranslate?: (sentenceElement: HTMLElement) => void;
}) {
	const canPlay = Boolean(onPlay && lifted.startMs !== undefined);
	const canTranslate = Boolean(onTranslate && lifted.sentenceElement);
	const enterOffset = menuPlacement === "above" ? 4 : -4;
	const exitOffset = menuPlacement === "above" ? 2 : -2;
	const initial = reduce
		? { opacity: 0 }
		: { opacity: 0, scale: 0.94, y: enterOffset };
	const animate = reduce
		? { opacity: 1, transition: enterTransition }
		: { opacity: 1, scale: 1, y: 0, transition: enterTransition };
	const exit = reduce
		? { opacity: 0, transition: exitTransition }
		: {
				opacity: 0,
				scale: 0.96,
				y: exitOffset,
				transition: exitTransition,
			};

	const menuItemClass =
		"flex h-10 w-full cursor-pointer touch-manipulation select-none items-center gap-2.5 rounded-[calc(var(--radius-2xl)-0.375rem)] ps-2.5 pe-3 text-start text-[0.9375rem] font-[450] tracking-[-0.01em] text-ink transition-[background-color] duration-100 ease-out active:bg-ink/[0.13] focus-visible:bg-ink/[0.09] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-primary/50 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-ink/[0.08] [@media(pointer:coarse)]:h-11";

	return (
		<motion.div
			ref={menuRef}
			role="menu"
			aria-label="Sentence actions"
			data-slot="sentence-lift-menu"
			initial={initial}
			animate={animate}
			exit={exit}
			style={{
				transformOrigin: menuTransformOrigin(menuPlacement, lifted.dir),
			}}
			className="pointer-events-auto flex w-52 flex-col self-start overflow-hidden rounded-2xl bg-[var(--surface-lift-menu)] p-1.5 text-ink shadow-[var(--shadow-lift-menu)] backdrop-blur-2xl backdrop-saturate-[1.8] [@media(prefers-reduced-transparency:reduce)]:bg-paper-elevated [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none [@media(prefers-contrast:more)]:ring-1 [@media(prefers-contrast:more)]:ring-line-strong"
		>
			{canPlay && lifted.startMs !== undefined ? (
				<button
					type="button"
					role="menuitem"
					data-slot="sentence-lift-play"
					onClick={() => {
						const ms = lifted.startMs;
						onClose();
						if (ms !== undefined) onPlay?.(ms);
					}}
					className={menuItemClass}
				>
					<PlayIcon
						aria-hidden="true"
						className="size-4 shrink-0 translate-x-[0.04em] fill-none stroke-[1.65] text-ink-soft"
					/>
					<span>Play</span>
					{timeLabel ? (
						<span
							dir="ltr"
							className="ms-auto font-mono text-xs tabular-nums text-ink-muted"
						>
							{timeLabel}
						</span>
					) : null}
				</button>
			) : null}

			{canPlay && canTranslate ? (
				<div
					aria-hidden="true"
					className="mx-2.5 my-0.5 h-px bg-hairline"
				/>
			) : null}

			{canTranslate && lifted.sentenceElement ? (
				<button
					type="button"
					role="menuitem"
					data-slot="sentence-lift-translate"
					onClick={() => {
						const el = lifted.sentenceElement;
						onClose();
						if (el) onTranslate?.(el);
					}}
					className={menuItemClass}
				>
					<LanguagesIcon
						aria-hidden="true"
						className="size-4 shrink-0 stroke-[1.65] text-ink-soft"
					/>
					<span>Translate</span>
				</button>
			) : null}
		</motion.div>
	);
}

/**
 * Portaled Apple-style lifted sentence preview and frosted contextual action menu
 * (`Play` + `Translate`), animated exclusively through declared `motion-spec.ts` springs.
 */
export function SentenceLiftOverlay({
	lifted,
	proseClassName,
	onClose,
	onPlay,
	onTranslate,
}: {
	readonly lifted: LiftedSentenceTarget | null;
	readonly proseClassName: string;
	readonly onClose: () => void;
	readonly onPlay?: (startMs: number) => void;
	readonly onTranslate?: (sentenceElement: HTMLElement) => void;
}) {
	const reduce = useDeckReducedMotion();
	const menuRef = useRef<HTMLDivElement>(null);

	const liftEnter = useMemo(
		() => motionOf(reduce ? SENTENCE_REDUCED : SENTENCE_LIFT),
		[reduce],
	);
	const liftExit = useMemo(
		() => motionOf(reduce ? SENTENCE_REDUCED : SENTENCE_LIFT_EXIT),
		[reduce],
	);
	const menuEnter = useMemo(
		() => motionOf(reduce ? SENTENCE_REDUCED : SENTENCE_MENU),
		[reduce],
	);
	const menuExit = useMemo(
		() => motionOf(reduce ? SENTENCE_REDUCED : SENTENCE_MENU_EXIT),
		[reduce],
	);
	const scrimEnter = useMemo(
		() => motionOf(reduce ? SENTENCE_REDUCED : SENTENCE_SCRIM),
		[reduce],
	);
	const scrimExit = useMemo(
		() => motionOf(reduce ? SENTENCE_REDUCED : SENTENCE_SCRIM_EXIT),
		[reduce],
	);

	// Capture Escape and Arrow navigation while the lifted menu is open.
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- manages global Escape & menu arrow-key accessibility while overlay is open
	useEffect(() => {
		if (!lifted) return;
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				event.preventDefault();
				event.stopPropagation();
				onClose();
				return;
			}
			if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
			const items =
				menuRef.current?.querySelectorAll<HTMLButtonElement>(
					'[role="menuitem"]',
				);
			if (!items || items.length === 0) return;
			event.preventDefault();
			const activeIdx = Array.from(items).indexOf(
				document.activeElement as HTMLButtonElement,
			);
			const delta = event.key === "ArrowDown" ? 1 : -1;
			const next =
				activeIdx === -1
					? delta > 0
						? 0
						: items.length - 1
					: (activeIdx + delta + items.length) % items.length;
			items[next]?.focus();
		};
		window.addEventListener("keydown", onKeyDown, { capture: true });
		return () =>
			window.removeEventListener("keydown", onKeyDown, { capture: true });
	}, [lifted, onClose]);

	if (typeof document === "undefined") return null;

	const vh = typeof window !== "undefined" ? window.innerHeight : 844;
	const vw = typeof window !== "undefined" ? window.innerWidth : 390;
	const layout = lifted ? computeLiftGeometry(lifted, vw, vh) : null;
	const timeLabel =
		lifted?.startMs !== undefined
			? formatTimestampMs(lifted.startMs)
			: null;

	return createPortal(
		<AnimatePresence>
			{lifted && layout ? (
				<div
					key={lifted.sentenceId}
					data-slot="sentence-lift-overlay"
					className="fixed inset-0 z-50"
				>
					<motion.button
						type="button"
						tabIndex={-1}
						aria-label="Dismiss sentence actions"
						data-slot="sentence-lift-scrim"
						initial={{ opacity: 0 }}
						animate={{ opacity: 1, transition: scrimEnter }}
						exit={{ opacity: 0, transition: scrimExit }}
						onClick={onClose}
						className="fixed inset-0 cursor-default border-0 bg-[var(--lift-scrim-bg)] p-0 backdrop-blur-md [@media(prefers-reduced-transparency:reduce)]:bg-[var(--lift-scrim-bg-opaque)] [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none"
					/>

					<div
						dir={lifted.dir}
						style={{
							left: `${layout.cardLeft}px`,
							width: `${layout.wrapperWidth}px`,
							...(layout.menuPlacement === "above"
								? { bottom: `${layout.anchorBottom}px` }
								: { top: `${layout.cardTop}px` }),
						}}
						className={`pointer-events-none fixed z-10 flex items-start gap-2 ${
							layout.menuPlacement === "above"
								? "flex-col-reverse"
								: "flex-col"
						}`}
					>
						<SentenceLiftPreviewCard
							lifted={lifted}
							proseClassName={proseClassName}
							cardShiftY={layout.cardShiftY}
							reduce={reduce}
							enterTransition={liftEnter}
							exitTransition={liftExit}
						/>
						<SentenceLiftActionMenu
							menuRef={menuRef}
							lifted={lifted}
							timeLabel={timeLabel}
							menuPlacement={layout.menuPlacement}
							reduce={reduce}
							enterTransition={menuEnter}
							exitTransition={menuExit}
							onClose={onClose}
							onPlay={onPlay}
							onTranslate={onTranslate}
						/>
					</div>
				</div>
			) : null}
		</AnimatePresence>,
		document.body,
	);
}

function computeLiftGeometry(
	lifted: LiftedSentenceTarget,
	vw: number,
	vh: number,
) {
	const { rect, inkWidth, dir } = lifted;
	const viewportMaxWidth = Math.max(
		MENU_WIDTH_PX,
		vw - VIEWPORT_MARGIN_PX * 2,
	);
	// Preserve exact line breaks for multi-line prose while letting `w-fit` cards
	// hug short single-line phrases tightly (without stretching to menu width).
	const contentCapWidth =
		Math.ceil(Math.min(rect.width + 2, inkWidth + 12)) + CARD_PAD_X_PX * 2;
	const wrapperWidth = Math.min(
		viewportMaxWidth,
		Math.max(Math.min(MENU_WIDTH_PX, viewportMaxWidth), contentCapWidth),
	);
	const rawLeft =
		dir === "rtl"
			? rect.right + CARD_PAD_X_PX - wrapperWidth
			: rect.left - CARD_PAD_X_PX;
	const cardLeft = Math.max(
		VIEWPORT_MARGIN_PX,
		Math.min(rawLeft, vw - wrapperWidth - VIEWPORT_MARGIN_PX),
	);

	const rawTop = rect.top - CARD_PAD_Y_PX;
	const estimatedCardHeight = Math.max(52, rect.height + CARD_PAD_Y_PX * 2);
	const fitsBelow =
		rawTop + estimatedCardHeight + MENU_GAP_PX + MENU_ESTIMATED_HEIGHT_PX <=
		vh - VIEWPORT_MARGIN_PX;
	const fitsAbove =
		rawTop - MENU_GAP_PX - MENU_ESTIMATED_HEIGHT_PX >= VIEWPORT_MARGIN_PX;

	let menuPlacement: "below" | "above" = "below";
	let cardTop = Math.max(VIEWPORT_MARGIN_PX, rawTop);
	let cardShiftY = -2;

	if (fitsBelow) {
		menuPlacement = "below";
		cardShiftY = -2;
	} else if (fitsAbove) {
		menuPlacement = "above";
		cardShiftY = 2;
	} else {
		menuPlacement = "below";
		cardTop = Math.max(
			VIEWPORT_MARGIN_PX,
			vh -
				estimatedCardHeight -
				MENU_GAP_PX -
				MENU_ESTIMATED_HEIGHT_PX -
				VIEWPORT_MARGIN_PX,
		);
		cardShiftY = 0;
	}

	const anchorBottom = Math.max(
		VIEWPORT_MARGIN_PX,
		vh - (rawTop + estimatedCardHeight),
	);

	return {
		cardLeft,
		cardTop,
		wrapperWidth,
		cardShiftY,
		menuPlacement,
		anchorBottom,
	};
}
