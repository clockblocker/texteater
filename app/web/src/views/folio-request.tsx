import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { IconSwap } from "lego";
import {
	CheckIcon,
	LoaderCircleIcon,
	MousePointerClickIcon,
	RotateCcwIcon,
	XIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import { useInspectionEnabled } from "@/hooks/use-inspection-enabled";
import { api } from "../../convex/_generated/api";

/**
 * A book's Folios are made clickable one at a time, when the Learner
 * asks (#1216). Each Folio not yet processed opens with a quiet editorial
 * divider: ask for it, watch its ink rail travel while it prepares, see a
 * crisp confirmation beat once its words awaken, then let the pill retire
 * in place into a calm hairline with zero layout shift.
 */

export type FolioView = NonNullable<
	NonNullable<FunctionReturnType<typeof api.scrollViews.get>>["folios"]
>[number];

/** How long the "Folio clickable" check beat stays visible before retiring. */
export const FOLIO_AWAKEN_CONFIRM_MS = 950;

/**
 * The Folio each loaded Sentence opens, keyed by Sentence ID: the first
 * loaded Sentence of every Folio not yet processed (plus any Folio retained
 * from the current session so its confirmation beat and hairline retirement
 * stay mounted without shifting the prose below).
 */
export function folioOpenings(
	sentences: readonly {
		readonly sentenceId: string;
		readonly position: number;
	}[],
	folios: readonly FolioView[] | undefined,
	retainedFolioIds?: ReadonlySet<string>,
): ReadonlyMap<string, FolioView> {
	const openings = new Map<string, FolioView>();
	if (!folios) return openings;
	const opened = new Set<string>();
	let index = 0;
	for (const sentence of sentences) {
		while (
			index < folios.length &&
			(folios[index]?.end ?? 0) <= sentence.position
		)
			index += 1;
		const folio = folios[index];
		const shouldMount =
			folio !== undefined &&
			(folio.state !== "Processed" ||
				retainedFolioIds?.has(folio.folioId) === true);
		if (
			shouldMount &&
			sentence.position >= folio.start &&
			!opened.has(folio.folioId)
		) {
			opened.add(folio.folioId);
			openings.set(sentence.sentenceId, folio);
		}
	}
	return openings;
}

/** Maps each loaded Sentence ID to the Folio containing its position. */
export function folioBySentence(
	sentences: readonly {
		readonly sentenceId: string;
		readonly position: number;
	}[],
	folios: readonly FolioView[] | undefined,
): ReadonlyMap<string, FolioView> {
	const map = new Map<string, FolioView>();
	if (!folios || folios.length === 0) return map;
	let index = 0;
	for (const sentence of sentences) {
		while (
			index < folios.length &&
			(folios[index]?.end ?? 0) <= sentence.position
		)
			index += 1;
		const folio = folios[index];
		if (folio && sentence.position >= folio.start) {
			map.set(sentence.sentenceId, folio);
		}
	}
	return map;
}

/** Shared hook firing `api.folios.request` with optional DEV timing capture. */
export function useRequestFolioAction() {
	const visitorId = useAnonymousVisitorId();
	const inspect = useInspectionEnabled();
	const request = useMutation(api.folios.request);
	const recordSelectionTiming = useMutation(
		api.resolutionInspection.recordSelectionTiming,
	);

	return (folioId: FolioView["folioId"]): Promise<void> => {
		const requestId = inspect ? crypto.randomUUID() : undefined;
		const startedAt = Date.now();
		const clock = performance.now();
		return request({
			folioId,
			visitorId,
			...(requestId === undefined ? {} : { requestId, inspect: true }),
		}).then(() => {
			if (requestId !== undefined) {
				void recordSelectionTiming({
					requestId,
					visitorId,
					startedAt,
					durationMs: performance.now() - clock,
				}).catch(() =>
					console.warn(
						"Folio processing timing could not be recorded.",
					),
				);
			}
		});
	};
}

type DividerVisualState =
	| "idle"
	| "running"
	| "awakened"
	| "retired"
	| "failed";

type DividerPhase = "active" | "awakened" | "retired";

function resolveVisualState(
	state: FolioView["state"],
	phase: DividerPhase,
	asked: boolean,
	refused: boolean,
): DividerVisualState {
	if (state === "Processed") {
		return phase === "awakened" ? "awakened" : "retired";
	}
	if (state === "Processing" || asked) return "running";
	if (state === "Failed" || refused) return "failed";
	return "idle";
}

function pillLabelFor(visualState: DividerVisualState): string {
	switch (visualState) {
		case "awakened":
		case "retired":
			return "Passage clickable";
		case "running":
			return "Making this passage clickable…";
		case "failed":
			return "Try again";
		case "idle":
			return "Make this passage clickable";
	}
}

function liveAnnouncementFor(visualState: DividerVisualState): string {
	if (visualState === "running") return "Making this passage clickable.";
	if (visualState === "awakened") return "This passage is now clickable.";
	return "";
}

function pillToneClassFor(visualState: DividerVisualState): string {
	switch (visualState) {
		case "retired":
			return "cursor-default border-accent-emerald/25 bg-paper-elevated text-ink shadow-xs";
		case "awakened":
			return "cursor-default border-accent-emerald/25 bg-paper-elevated text-ink shadow-xs";
		case "running":
			return "cursor-default border-primary/25 bg-paper-elevated text-ink-soft shadow-xs";
		case "idle":
		case "failed":
			return "border-border-pill bg-paper-elevated text-ink-soft shadow-xs active:scale-[0.97] hover-fine:hover:border-line hover-fine:hover:bg-surface-hover hover-fine:hover:text-ink";
	}
}

function railOpacityClassFor(visualState: DividerVisualState): string {
	if (visualState === "retired") return "opacity-45";
	if (visualState === "running" || visualState === "awakened") {
		return "opacity-100";
	}
	return "opacity-65 hover-fine:group-hover/folio:opacity-100";
}

function FolioPillGlyph({
	visualState,
}: {
	readonly visualState: DividerVisualState;
}) {
	if (visualState === "awakened" || visualState === "retired") {
		return (
			<CheckIcon
				aria-hidden="true"
				className="tf-check-confirm size-3.5 shrink-0 text-accent-emerald stroke-[2]"
			/>
		);
	}
	const running = visualState === "running";
	const failed = visualState === "failed";
	return (
		<IconSwap
			active={running}
			className={
				running
					? "text-primary"
					: "text-ink-muted transition-[color,transform] duration-150 ease-out hover-fine:group-hover/pill:translate-x-[1px] hover-fine:group-hover/pill:text-ink rtl:hover-fine:group-hover/pill:-translate-x-[1px]"
			}
			idle={
				failed ? (
					<RotateCcwIcon className="size-3.5 stroke-[1.75]" />
				) : (
					<MousePointerClickIcon className="size-3.5 stroke-[1.75]" />
				)
			}
			busy={
				<LoaderCircleIcon className="size-3.5 animate-spin stroke-[1.75] motion-reduce:animate-pulse" />
			}
		/>
	);
}

function FolioRail({
	visualState,
}: {
	readonly visualState: DividerVisualState;
}) {
	return (
		<span
			data-slot="folio-rail"
			aria-hidden="true"
			className={`pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 overflow-hidden rounded-full bg-hairline transition-opacity duration-200 ease-out ${railOpacityClassFor(visualState)}`}
		>
			{visualState === "running" ? (
				<span
					data-slot="folio-rail-sheen"
					className="absolute inset-y-0 start-0 block w-[35%] rounded-full"
				/>
			) : null}
			{visualState === "awakened" ? (
				<span
					data-slot="folio-rail-fill"
					className="absolute inset-0 block rounded-full"
				/>
			) : null}
		</span>
	);
}

/** The editorial divider control a Folio opens with. */
export function FolioRequest({
	folio,
	nudged = false,
	onActivate,
	onAwakened,
}: {
	readonly folio: FolioView;
	/** Softly pulses the pill when a Learner taps an unprocessed word in view. */
	readonly nudged?: boolean;
	/** Called as soon as the Learner clicks to activate this Folio. */
	readonly onActivate?: (folioId: string) => void;
	/** Called once when this Folio transitions to `Processed` in the current session. */
	readonly onAwakened?: (folioId: string) => void;
}) {
	const requestFolio = useRequestFolioAction();
	const [asked, setAsked] = useState(false);
	const [refused, setRefused] = useState(false);
	/* the server's next state replaces the click's own busy one */
	const [seenState, setSeenState] = useState(folio.state);
	const [phase, setPhase] = useState<DividerPhase>(() =>
		folio.state === "Processed" ? "retired" : "active",
	);

	if (seenState !== folio.state) {
		const wasProcessed = seenState === "Processed";
		setSeenState(folio.state);
		setAsked(false);
		setPhase(
			folio.state === "Processed" && !wasProcessed
				? "awakened"
				: folio.state === "Processed"
					? "retired"
					: "active",
		);
	}

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- notifies prose rows on awakening and retires the confirmation beat after a short settle delay
	useEffect(() => {
		if (phase !== "awakened") return;
		onAwakened?.(folio.folioId);
		const timer = window.setTimeout(() => {
			setPhase("retired");
		}, FOLIO_AWAKEN_CONFIRM_MS);
		return () => window.clearTimeout(timer);
	}, [phase, folio.folioId, onAwakened]);

	const visualState = resolveVisualState(folio.state, phase, asked, refused);
	const isRunning = visualState === "running";
	const isFailed = visualState === "failed";
	const isAwakened = visualState === "awakened";
	const isRetired = visualState === "retired";

	function ask() {
		if (isRunning || folio.state === "Processed") return;
		setAsked(true);
		setRefused(false);
		onActivate?.(folio.folioId);
		requestFolio(folio.folioId).catch(() => {
			setAsked(false);
			setRefused(true);
		});
	}

	return (
		<div
			data-slot="folio-request"
			data-folio-divider={folio.folioId}
			data-state={visualState}
			className="group/folio relative my-3 flex min-h-8 items-center"
		>
			<FolioRail visualState={visualState} />

			<div
				data-slot="folio-controls"
				className={[
					"relative z-10 inline-flex flex-wrap items-center gap-x-2.5 gap-y-1 bg-paper pe-3",
					"transition-[opacity,transform] duration-240 ease-out",
					isRetired
						? "pointer-events-none -translate-y-0.5 opacity-0"
						: "opacity-100",
				].join(" ")}
			>
				{isFailed ? (
					<span
						role="alert"
						data-slot="folio-error"
						lang="en"
						dir="ltr"
						className="font-sans text-xs text-destructive"
					>
						Couldn’t make this passage clickable.
					</span>
				) : null}

				<button
					type="button"
					data-slot="folio-pill"
					data-nudged={nudged || undefined}
					aria-disabled={isRunning || isAwakened || undefined}
					aria-hidden={isRetired || undefined}
					tabIndex={isRetired ? -1 : undefined}
					aria-label={
						isFailed
							? "Try again to make this passage clickable"
							: undefined
					}
					onClick={ask}
					className={[
						"group/pill relative inline-flex min-h-7 shrink-0 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-full border px-3 py-1 font-sans text-xs font-medium outline-none",
						"transition-[background-color,color,border-color,transform,scale,box-shadow] duration-200 ease-out",
						"focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
						"[@media(pointer:coarse)]:before:absolute [@media(pointer:coarse)]:before:-inset-x-1 [@media(pointer:coarse)]:before:-inset-y-2 [@media(pointer:coarse)]:before:content-['']",
						pillToneClassFor(visualState),
					].join(" ")}
				>
					<FolioPillGlyph visualState={visualState} />
					<bdi
						lang="en"
						dir="ltr"
						className="whitespace-nowrap leading-none"
					>
						{pillLabelFor(visualState)}
					</bdi>
				</button>
			</div>

			<span role="status" aria-live="polite" className="sr-only">
				{liveAnnouncementFor(visualState)}
			</span>
		</div>
	);
}

/**
 * Lightweight floating rescue capsule revealed only when a Learner taps an
 * unclickable word deep inside an unprocessed Folio whose top divider has
 * scrolled out of view. Zero resting chrome; triggers the exact same Folio
 * activation and dismisses immediately.
 */
export function FolioRescueChip({
	folio,
	onActivate,
	onDismiss,
}: {
	readonly folio: FolioView;
	readonly onActivate?: (folioId: string) => void;
	readonly onDismiss: () => void;
}) {
	const requestFolio = useRequestFolioAction();
	const [asked, setAsked] = useState(false);
	const running = folio.state === "Processing" || asked;

	function activate() {
		if (running || folio.state === "Processed") return;
		setAsked(true);
		onActivate?.(folio.folioId);
		requestFolio(folio.folioId)
			.then(() => {
				onDismiss();
			})
			.catch(() => {
				setAsked(false);
			});
	}

	return (
		<div
			data-slot="folio-rescue-chip"
			className="pointer-events-none sticky bottom-[calc(1rem+var(--safe-area-bottom,0px))] z-20 flex justify-center px-4"
		>
			<div className="pointer-events-auto inline-flex items-center gap-1 rounded-full border border-border-pill bg-paper-elevated/95 p-1 ps-1 shadow-[var(--shadow-popover)] backdrop-blur-xs">
				<button
					type="button"
					aria-disabled={running || undefined}
					onClick={activate}
					className="inline-flex min-h-7 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-full px-2.5 py-1 font-sans text-xs font-medium text-ink transition-[background-color,color,scale] duration-150 ease-out active:scale-[0.97] hover-fine:hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
				>
					<IconSwap
						active={running}
						className={running ? "text-primary" : "text-ink-muted"}
						idle={
							<MousePointerClickIcon className="size-3.5 stroke-[1.75]" />
						}
						busy={
							<LoaderCircleIcon className="size-3.5 animate-spin stroke-[1.75] motion-reduce:animate-pulse" />
						}
					/>
					<bdi lang="en" dir="ltr" className="whitespace-nowrap">
						{running
							? "Making this passage clickable…"
							: "Make this passage clickable"}
					</bdi>
				</button>
				<button
					type="button"
					aria-label="Dismiss passage prompt"
					onClick={onDismiss}
					className="inline-flex size-7 cursor-pointer touch-manipulation items-center justify-center rounded-full text-ink-muted transition-[background-color,color,scale] duration-150 ease-out active:scale-[0.95] hover-fine:hover:bg-surface-hover hover-fine:hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
				>
					<XIcon className="size-3.5 stroke-[1.75]" />
				</button>
			</div>
		</div>
	);
}
