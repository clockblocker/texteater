import {
	ArrowDownIcon,
	ArrowRightIcon,
	ArrowUpIcon,
	ChevronDownIcon,
	ExternalLinkIcon,
	PlayIcon,
} from "lucide-react";
import {
	AnimatePresence,
	type AnimationPlaybackControls,
	animate,
	type MotionValue,
	motion,
	useMotionValue,
	useTransform,
} from "motion/react";
import {
	type PointerEvent as ReactPointerEvent,
	type RefObject,
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
} from "react";
import {
	FLOATING_PILL_ENTER,
	FLOATING_PILL_EXIT,
	FLOATING_PILL_REDUCED,
	motionOf,
	rubberBand,
	VIDEO_TUCK_FADE,
	VIDEO_TUCK_REDUCED,
	VIDEO_TUCK_SPRING,
} from "@/workspace/motion/motion-spec";
import { useDeckReducedMotion } from "@/workspace/motion/reduced-motion";
import {
	formatTimestampMs,
	type YoutubeBookPartLink,
} from "../../shared/youtube";

export function EmbedErrorStrip({
	message,
	watchHref,
}: {
	readonly message: string;
	readonly watchHref: string;
}) {
	return (
		<div
			role="status"
			className="mx-4 mt-3 flex items-center justify-between gap-3 rounded-xl border border-line bg-raised/55 px-3.5 py-2.5 text-xs text-ink-muted @min-[58rem]:mx-0 @min-[58rem]:mt-0"
		>
			<p className="min-w-0 text-pretty">{message}</p>
			<a
				href={watchHref}
				target="_blank"
				rel="noopener noreferrer"
				className="inline-flex shrink-0 items-center gap-1 font-medium text-link underline-offset-2 hover:underline"
			>
				<span>Watch on YouTube</span>
				<ExternalLinkIcon className="size-3.5" aria-hidden="true" />
			</a>
		</div>
	);
}

function SiblingPartPill({
	part,
	pastEnd,
	onSelect,
}: {
	readonly part: YoutubeBookPartLink;
	readonly pastEnd: boolean;
	readonly onSelect: () => void;
}) {
	return (
		<button
			type="button"
			onClick={onSelect}
			className="group flex w-full cursor-pointer touch-manipulation select-none items-center justify-between gap-2 rounded-xl border border-[var(--border-card-rest)] bg-popover/95 px-3 py-2 text-start text-xs shadow-[var(--shadow-gloss)] backdrop-blur-md transition-[scale,background-color] duration-150 ease-out active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-raised [@media(prefers-reduced-transparency:reduce)]:bg-popover [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none"
		>
			<span className="min-w-0 truncate tabular-nums">
				<span className="text-ink-muted">
					{pastEnd ? "Next · " : "Jump · "}
				</span>
				<span className="font-medium text-ink">{part.title}</span>
			</span>
			<ArrowRightIcon
				className="size-3.5 shrink-0 text-primary transition-[translate] duration-150 ease-out rtl:-scale-x-100 motion-reduce:translate-none [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0.5 [@media(hover:hover)_and_(pointer:fine)]:rtl:group-hover:-translate-x-0.5"
				aria-hidden="true"
			/>
		</button>
	);
}

function SyncJumpPill({
	direction,
	currentTimeMs,
	onClick,
}: {
	readonly direction: "above" | "below";
	readonly currentTimeMs: number;
	readonly onClick: () => void;
}) {
	return (
		<button
			type="button"
			onClick={onClick}
			aria-label={`Jump to playing sentence at ${formatTimestampMs(currentTimeMs)}`}
			className="pointer-events-auto relative inline-flex h-8 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-full border border-[var(--border-card-rest)] bg-popover/92 px-3 font-mono text-[11px] font-medium tabular-nums text-primary shadow-[var(--shadow-gloss)] backdrop-blur-md transition-[scale,background-color] duration-150 ease-out after:absolute after:-inset-1.5 after:content-[''] active:scale-[0.96] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-raised [@media(prefers-reduced-transparency:reduce)]:bg-popover [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none"
		>
			{direction === "above" ? (
				<ArrowUpIcon className="size-3" aria-hidden="true" />
			) : (
				<ArrowDownIcon className="size-3" aria-hidden="true" />
			)}
			<span>{formatTimestampMs(currentTimeMs)}</span>
		</button>
	);
}

function RestoreVideoPill({
	playing,
	currentTimeMs,
	onRestore,
}: {
	readonly playing: boolean;
	readonly currentTimeMs: number;
	readonly onRestore: () => void;
}) {
	return (
		<button
			type="button"
			data-slot="restore-video-pill"
			onClick={onRestore}
			aria-label="Show video"
			className="pointer-events-auto relative inline-flex h-9 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-full border border-[var(--border-card-rest)] bg-popover/92 px-3 text-xs font-medium text-ink shadow-[var(--shadow-gloss)] backdrop-blur-md transition-[scale,background-color] duration-150 ease-out after:absolute after:-inset-1.5 after:content-[''] active:scale-[0.96] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-raised [@media(prefers-reduced-transparency:reduce)]:bg-popover [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none"
		>
			{playing ? (
				<>
					<span
						className="size-1.5 rounded-full bg-primary"
						aria-hidden="true"
					/>
					<span className="font-mono text-[11px] tabular-nums">
						{formatTimestampMs(currentTimeMs)}
					</span>
					<ChevronDownIcon
						className="size-3.5 text-ink-muted"
						aria-hidden="true"
					/>
				</>
			) : (
				<>
					<PlayIcon
						className="size-3 translate-x-[0.05em] fill-current text-primary"
						aria-hidden="true"
					/>
					<span>Video</span>
				</>
			)}
		</button>
	);
}

function setSheetWillChange(el: HTMLElement | null, active: boolean): void {
	if (!el) return;
	el.style.willChange = active ? "transform, opacity" : "";
}

function VideoTuckHandle({
	expanded,
	sheetRef,
	offsetY,
	onDragStart,
	onSnapBack,
	onCollapse,
}: {
	readonly expanded: boolean;
	readonly sheetRef: RefObject<HTMLDivElement | null>;
	readonly offsetY: MotionValue<number>;
	readonly onDragStart: () => void;
	readonly onSnapBack: () => void;
	readonly onCollapse: () => void;
}) {
	const dragStateRef = useRef<{
		pointerId: number;
		startY: number;
		startTime: number;
		moved: boolean;
	} | null>(null);

	function handlePointerDown(event: ReactPointerEvent<HTMLButtonElement>) {
		if (event.button !== 0) return;
		event.currentTarget.setPointerCapture(event.pointerId);
		dragStateRef.current = {
			pointerId: event.pointerId,
			startY: event.clientY,
			startTime: performance.now(),
			moved: false,
		};
	}

	function handlePointerMove(event: ReactPointerEvent<HTMLButtonElement>) {
		const drag = dragStateRef.current;
		if (!drag || drag.pointerId !== event.pointerId) return;
		const dy = event.clientY - drag.startY;
		if (!drag.moved) {
			if (Math.abs(dy) <= 6) return;
			drag.moved = true;
			onDragStart();
		}
		offsetY.set(dy < 0 ? dy : rubberBand(dy));
	}

	function handlePointerEnd(event: ReactPointerEvent<HTMLButtonElement>) {
		const drag = dragStateRef.current;
		if (!drag || drag.pointerId !== event.pointerId) return;
		dragStateRef.current = null;
		const dy = event.clientY - drag.startY;
		const dt = Math.max(1, performance.now() - drag.startTime);
		const velocity = dy / dt;
		const sheetHeight =
			sheetRef.current?.getBoundingClientRect().height || 220;
		if (!drag.moved || dy < -sheetHeight * 0.3 || velocity < -0.25) {
			onCollapse();
			return;
		}
		onSnapBack();
	}

	return (
		<button
			type="button"
			data-slot="video-tuck-handle"
			aria-label="Hide video"
			aria-expanded={expanded}
			onPointerDown={handlePointerDown}
			onPointerMove={handlePointerMove}
			onPointerUp={handlePointerEnd}
			onPointerCancel={() => {
				dragStateRef.current = null;
				onSnapBack();
			}}
			onKeyDown={(event) => {
				if (event.key === "Enter" || event.key === " ") {
					event.preventDefault();
					onCollapse();
				}
			}}
			className="relative flex h-5 w-full cursor-pointer touch-pan-x select-none items-center justify-center border-b border-hairline bg-paper/94 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-link/50 @min-[30rem]:mt-1.5 @min-[58rem]:hidden"
		>
			<span
				className="h-1 w-9 rounded-full bg-ink-faint/35"
				aria-hidden="true"
			/>
		</button>
	);
}

export function YoutubePlayerSheet({
	dockSlotRef,
	stickySheetRef,
	playerHostRef,
	stacked,
	collapsed,
	videoHidden,
	reduceMotion,
	currentTimeMs,
	offscreenDirection,
	showSyncPill,
	siblingSuggestion,
	onCollapse,
	onJumpBack,
	onOpenSibling,
}: {
	readonly dockSlotRef: RefObject<HTMLElement | null>;
	readonly stickySheetRef: RefObject<HTMLDivElement | null>;
	readonly playerHostRef: RefObject<HTMLDivElement | null>;
	readonly stacked: boolean;
	readonly collapsed: boolean;
	readonly videoHidden: boolean;
	readonly reduceMotion: boolean;
	readonly currentTimeMs: number;
	readonly offscreenDirection: "above" | "below" | null;
	readonly showSyncPill: boolean;
	readonly siblingSuggestion: {
		readonly part: YoutubeBookPartLink;
		readonly pastEnd: boolean;
	} | null;
	readonly onCollapse: () => void;
	readonly onJumpBack: () => void;
	readonly onOpenSibling?: (
		part: YoutubeBookPartLink,
		pastEnd: boolean,
	) => void;
}) {
	const offsetY = useMotionValue(0);
	const sheetOpacity = useMotionValue(videoHidden ? 0 : 1);
	const sheetTransform = useTransform(offsetY, (value) =>
		Math.abs(value) < 0.05 ? "none" : `translateY(${value}px)`,
	);
	const animsRef = useRef<AnimationPlaybackControls[]>([]);
	const prevHiddenRef = useRef(videoHidden);

	const stopAnims = useCallback(() => {
		const running = animsRef.current;
		if (running.length === 0) return;
		animsRef.current = [];
		for (const control of running) control.stop();
	}, []);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- cancels active MotionValue animations on unmount
	useEffect(() => () => stopAnims(), [stopAnims]);

	const handleDragStart = useCallback(() => {
		stopAnims();
		setSheetWillChange(stickySheetRef.current, true);
	}, [stickySheetRef, stopAnims]);

	const handleSnapBack = useCallback(() => {
		stopAnims();
		if (reduceMotion) {
			offsetY.jump(0);
			setSheetWillChange(stickySheetRef.current, false);
			return;
		}
		const tuckSpring = motionOf(VIDEO_TUCK_SPRING);
		setSheetWillChange(stickySheetRef.current, true);
		const snap = animate(offsetY, 0, tuckSpring);
		animsRef.current = [snap];
		void snap.then(() => {
			if (animsRef.current[0] === snap) {
				animsRef.current = [];
				setSheetWillChange(stickySheetRef.current, false);
			}
		});
	}, [offsetY, reduceMotion, stickySheetRef, stopAnims]);

	// Drive stacked tuck/restore via imperative MotionValues so drag velocity carries seamlessly without React re-renders.
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- synchronizes videoHidden to imperative MotionValues for velocity-carrying tuck/restore
	useLayoutEffect(() => {
		const wasHidden = prevHiddenRef.current;
		prevHiddenRef.current = videoHidden;
		if (!stacked) {
			stopAnims();
			offsetY.jump(0);
			sheetOpacity.jump(1);
			setSheetWillChange(stickySheetRef.current, false);
			return;
		}
		if (wasHidden === videoHidden) return;
		stopAnims();
		const el = stickySheetRef.current;
		const sheetHeight = el?.getBoundingClientRect().height || 220;
		if (reduceMotion) {
			offsetY.jump(0);
			const reducedSpec = motionOf(VIDEO_TUCK_REDUCED);
			setSheetWillChange(el, true);
			const fade = animate(
				sheetOpacity,
				videoHidden ? 0 : 1,
				reducedSpec,
			);
			animsRef.current = [fade];
			void fade.then(() => {
				if (animsRef.current[0] === fade) {
					animsRef.current = [];
					setSheetWillChange(stickySheetRef.current, false);
				}
			});
			return;
		}
		const tuckSpring = motionOf(VIDEO_TUCK_SPRING);
		const fadeSpec = motionOf(VIDEO_TUCK_FADE);
		setSheetWillChange(el, true);
		if (videoHidden) {
			const move = animate(offsetY, -sheetHeight, tuckSpring);
			const fade = animate(sheetOpacity, 0, fadeSpec);
			animsRef.current = [move, fade];
			void Promise.all([move, fade]).then(() => {
				if (animsRef.current[0] === move) {
					animsRef.current = [];
					setSheetWillChange(stickySheetRef.current, false);
				}
			});
			return;
		}
		if (offsetY.get() === 0 && sheetOpacity.get() === 0) {
			offsetY.jump(-sheetHeight);
		}
		const move = animate(offsetY, 0, tuckSpring);
		const fade = animate(sheetOpacity, 1, fadeSpec);
		animsRef.current = [move, fade];
		void Promise.all([move, fade]).then(() => {
			if (animsRef.current[0] === move) {
				animsRef.current = [];
				setSheetWillChange(stickySheetRef.current, false);
			}
		});
	}, [
		offsetY,
		reduceMotion,
		sheetOpacity,
		stacked,
		stickySheetRef,
		stopAnims,
		videoHidden,
	]);

	return (
		<aside
			ref={dockSlotRef}
			aria-label="Synced video player"
			data-slot="youtube-player-dock"
			data-deck-avoid={!stacked ? "true" : undefined}
			lang="en"
			dir="ltr"
			className="pointer-events-none sticky top-0 z-20 @min-[58rem]:pointer-events-auto @min-[58rem]:order-2 @min-[58rem]:top-6 @min-[58rem]:self-start"
		>
			{/* On stacked panes, the sliding video sheet floats in a zero-height sticky wrapper
			    above a steady flow spacer so auto-tucking for the Card Deck causes 0px scroll jump. */}
			<div className="h-0 overflow-visible @min-[58rem]:h-auto @min-[58rem]:overflow-visible">
				<motion.div
					ref={stickySheetRef}
					data-sticky-header={
						stacked && !videoHidden ? "true" : undefined
					}
					data-tucks-on-deck={stacked ? "true" : undefined}
					inert={videoHidden || undefined}
					aria-hidden={videoHidden || undefined}
					style={{
						transform: sheetTransform,
						opacity: sheetOpacity,
					}}
					className={
						videoHidden
							? "pointer-events-none"
							: "pointer-events-auto"
					}
				>
					<div className="bg-paper/94 backdrop-blur-md @min-[30rem]:pt-2 @min-[58rem]:bg-transparent @min-[58rem]:pt-0 @min-[58rem]:backdrop-blur-none [@media(prefers-reduced-transparency:reduce)]:bg-paper [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none">
						<div className="mx-auto aspect-video max-h-[min(32svh,220px)] w-full overflow-hidden bg-black @min-[30rem]:max-w-[24rem] @min-[30rem]:rounded-xl @min-[30rem]:shadow-sm @min-[30rem]:ring-1 @min-[30rem]:ring-black/10 dark:@min-[30rem]:ring-white/10 @min-[58rem]:max-h-none @min-[58rem]:max-w-none">
							<div ref={playerHostRef} className="size-full" />
						</div>

						<VideoTuckHandle
							expanded={!videoHidden}
							sheetRef={stickySheetRef}
							offsetY={offsetY}
							onDragStart={handleDragStart}
							onSnapBack={handleSnapBack}
							onCollapse={onCollapse}
						/>
					</div>

					{siblingSuggestion && onOpenSibling ? (
						<div className="mx-4 mt-2 @min-[58rem]:mx-0 @min-[58rem]:mt-2.5">
							<SiblingPartPill
								part={siblingSuggestion.part}
								pastEnd={siblingSuggestion.pastEnd}
								onSelect={() =>
									onOpenSibling(
										siblingSuggestion.part,
										siblingSuggestion.pastEnd,
									)
								}
							/>
						</div>
					) : null}

					{showSyncPill && !stacked && offscreenDirection ? (
						<div className="mt-2.5 flex justify-center">
							<SyncJumpPill
								direction={offscreenDirection}
								currentTimeMs={currentTimeMs}
								onClick={onJumpBack}
							/>
						</div>
					) : null}
				</motion.div>
			</div>

			{!collapsed ? (
				<div
					aria-hidden="true"
					className="pointer-events-none @min-[58rem]:hidden"
				>
					<div className="mx-auto aspect-video max-h-[min(32svh,220px)] w-full @min-[30rem]:mt-2 @min-[30rem]:max-w-[24rem]" />
					<div className="h-4 @min-[30rem]:mt-1.5" />
				</div>
			) : null}
		</aside>
	);
}

export function StackedFloatingFooter({
	visible,
	collapsed,
	playing,
	currentTimeMs,
	offscreenDirection,
	showSyncPill,
	siblingSuggestion,
	onJumpBack,
	onOpenSibling,
	onRestore,
}: {
	readonly visible: boolean;
	readonly collapsed: boolean;
	readonly playing: boolean;
	readonly currentTimeMs: number;
	readonly offscreenDirection: "above" | "below" | null;
	readonly showSyncPill: boolean;
	readonly siblingSuggestion: {
		readonly part: YoutubeBookPartLink;
		readonly pastEnd: boolean;
	} | null;
	readonly onJumpBack: () => void;
	readonly onOpenSibling?: (
		part: YoutubeBookPartLink,
		pastEnd: boolean,
	) => void;
	readonly onRestore: () => void;
}) {
	const reduceMotion = useDeckReducedMotion();
	const pillEnter = motionOf(
		reduceMotion ? FLOATING_PILL_REDUCED : FLOATING_PILL_ENTER,
	);
	const pillExit = motionOf(
		reduceMotion ? FLOATING_PILL_REDUCED : FLOATING_PILL_EXIT,
	);
	const pillInitial = reduceMotion
		? { opacity: 0 }
		: { opacity: 0, transform: "translateY(8px) scale(0.95)" };
	const pillAnimate = reduceMotion
		? { opacity: 1, transition: pillEnter }
		: {
				opacity: 1,
				transform: "translateY(0px) scale(1)",
				transition: pillEnter,
			};
	const pillExitTarget = reduceMotion
		? { opacity: 0, transition: pillExit }
		: {
				opacity: 0,
				transform: "translateY(4px) scale(0.96)",
				transition: pillExit,
			};

	return (
		<div
			lang="en"
			dir="ltr"
			className="pointer-events-none fixed inset-x-0 z-30 flex items-center justify-end gap-2 px-4 @min-[58rem]:hidden"
			style={{
				bottom: "max(1rem, calc(var(--safe-area-bottom, 0px) + 0.75rem))",
			}}
		>
			<AnimatePresence initial={false}>
				{visible && showSyncPill && offscreenDirection ? (
					<motion.div
						key="sync-jump"
						initial={pillInitial}
						animate={pillAnimate}
						exit={pillExitTarget}
					>
						<SyncJumpPill
							direction={offscreenDirection}
							currentTimeMs={currentTimeMs}
							onClick={onJumpBack}
						/>
					</motion.div>
				) : null}
				{visible && collapsed && siblingSuggestion && onOpenSibling ? (
					<motion.div
						key="sibling-part"
						initial={pillInitial}
						animate={pillAnimate}
						exit={pillExitTarget}
						className="pointer-events-auto max-w-[14rem]"
					>
						<SiblingPartPill
							part={siblingSuggestion.part}
							pastEnd={siblingSuggestion.pastEnd}
							onSelect={() =>
								onOpenSibling(
									siblingSuggestion.part,
									siblingSuggestion.pastEnd,
								)
							}
						/>
					</motion.div>
				) : null}
				{visible && collapsed ? (
					<motion.div
						key="restore-video"
						initial={pillInitial}
						animate={pillAnimate}
						exit={pillExitTarget}
					>
						<RestoreVideoPill
							playing={playing}
							currentTimeMs={currentTimeMs}
							onRestore={onRestore}
						/>
					</motion.div>
				) : null}
			</AnimatePresence>
		</div>
	);
}
