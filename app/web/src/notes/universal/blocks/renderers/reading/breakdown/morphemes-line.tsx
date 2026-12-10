import { cn } from "lego";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import {
	type CSSProperties,
	type KeyboardEvent,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";

import type { WorkspaceTarget } from "@/workspace/workspace-subject";
import {
	formatMorphemeDisplayLetters,
	morphemeRailPositionFor,
	morphemeScriptClassFor,
	showZeroEndingFor,
} from "../../../../../../../shared/languages/morpheme-script";
import { dirOf } from "../../../../../../../shared/text-direction";
import {
	kindBadgeLabel,
	legendGlyphForKind,
	type Morpheme,
	MorphemeRailMark,
	markMotionStyle,
	morphemeLabel,
	morphemeTargetKey,
	type RevealMotion,
} from "./morpheme-marks";
import { useMorphemePin } from "./morpheme-pins";

/** Reveal timings: crisp wipe in, quicker settle out (emil-design-eng). */
const LINE_TIMINGS = {
	"--reveal-in": "160ms",
	"--reveal-out": "110ms",
	"--reveal-color": "120ms",
	"--reveal-ease": "cubic-bezier(0.23, 1, 0.32, 1)",
} as CSSProperties;

function lettersStyle(shown: boolean, motion: RevealMotion): CSSProperties {
	if (motion === "Instant") return { transition: "none" };
	return {
		transition: shown
			? "color var(--reveal-color) ease"
			: "color var(--reveal-out) ease-out",
	};
}

function pieceToneClass(piece: Morpheme): string {
	if (piece.kind === "Chunk") return "text-ink-soft";
	const state = piece.target?.state;
	if (state === "Unmet" || state === "Ambiguous") return "text-ink-soft";
	return "text-link";
}

function separabilityShortLabel(
	separability: string | undefined,
): string | null {
	switch (separability) {
		case "Sep":
			return "sep";
		case "Insep":
			return "insep";
		case "Dual":
			return "sep / insep";
		default:
			return null;
	}
}

function RevealPiece({
	piece,
	displayLetters,
	index,
	shown,
	tabbable,
	motion,
	onReveal,
	onFocusPiece,
	onBlurPiece,
	onActivate,
}: {
	readonly piece: Morpheme;
	readonly displayLetters: string;
	readonly index: number;
	readonly shown: boolean;
	readonly tabbable: boolean;
	readonly motion: RevealMotion;
	readonly onReveal: (index: number) => void;
	readonly onFocusPiece: (index: number, visible: boolean) => void;
	readonly onBlurPiece: (index: number) => void;
	readonly onActivate: (index: number) => void;
}) {
	const zero = piece.letters === "";
	const isEnding = piece.kind === "Ending";
	const isNarrow = !zero && [...piece.letters].length <= 2;
	const tone = pieceToneClass(piece);
	const markStyle = markMotionStyle(shown, motion);

	return (
		<button
			type="button"
			data-slot="morpheme-piece"
			data-morpheme={index}
			data-kind={piece.kind}
			data-shown={shown}
			data-morph-narrow={isNarrow ? "true" : undefined}
			tabIndex={tabbable ? 0 : -1}
			aria-label={morphemeLabel(piece)}
			className="cursor-pointer touch-manipulation border-0 bg-transparent text-start focus-visible:rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link"
			onPointerEnter={(event) => {
				if (event.pointerType !== "touch") onReveal(index);
			}}
			onFocus={(event) =>
				onFocusPiece(
					index,
					event.currentTarget.matches(":focus-visible"),
				)
			}
			onBlur={() => onBlurPiece(index)}
			onClick={() => onActivate(index)}
		>
			<MorphemeRailMark
				kind={piece.kind}
				className={tone}
				style={markStyle}
			/>
			{zero ? (
				<span
					data-slot="morpheme-glyphs"
					data-zero-ending="true"
					aria-hidden="true"
					className={cn(
						"ms-[0.14em] inline-block h-[0.95em] w-[0.55em] self-center rounded-[3px] border border-dashed border-current motion-reduce:transition-none",
						tone,
					)}
					style={markStyle}
				/>
			) : (
				<span
					data-slot="morpheme-glyphs"
					data-morph-ending-box={isEnding ? "true" : undefined}
					className={cn(
						"relative inline-block motion-reduce:transition-none",
						shown ? tone : "text-ink",
					)}
					style={{
						...lettersStyle(shown, motion),
						...(isEnding && !shown
							? {
									outlineColor:
										"color-mix(in oklab, var(--link) 34%, transparent)",
								}
							: {}),
					}}
				>
					{displayLetters}
				</span>
			)}
		</button>
	);
}

function nextMorpheme(
	key: string,
	rtl: boolean,
	interactive: readonly number[],
	current: number | null,
): number | undefined {
	const position = current === null ? -1 : interactive.indexOf(current);
	const forward = rtl ? "ArrowLeft" : "ArrowRight";
	const backward = rtl ? "ArrowRight" : "ArrowLeft";
	switch (key) {
		case "Home":
			return interactive[0];
		case "End":
			return interactive.at(-1);
		case forward:
			return interactive[Math.min(position + 1, interactive.length - 1)];
		case backward:
			return interactive[Math.max(position - 1, 0)];
		default:
			return undefined;
	}
}

function ctaLabelForTarget(target: NonNullable<Morpheme["target"]>): string {
	if (target.state === "Unmet") return "Look up";
	if (target.state === "Ambiguous") return "Choose";
	return "Open";
}

function MorphemeInspectorTargetSummary({
	piece,
	language,
	follow,
}: {
	readonly piece: Morpheme;
	readonly language: string;
	readonly follow: (target: WorkspaceTarget) => void;
}) {
	const mergeParts =
		piece.kind === "Merge" && piece.parts && piece.parts.length > 0
			? piece.parts
			: null;
	if (mergeParts) {
		return (
			<span
				data-merge-parts=""
				className="inline-flex flex-wrap items-center gap-1.5"
			>
				{mergeParts.map((part, partIndex) => {
					const partLink = part.link;
					return (
						<span
							key={`${part.family}:${part.kind}:${part.canonicalForm}:${partIndex}`}
							className="inline-flex items-center gap-1.5"
						>
							{partIndex > 0 ? (
								<span
									aria-hidden="true"
									className="text-ink-faint"
								>
									×
								</span>
							) : null}
							{partLink ? (
								<button
									type="button"
									data-merge-chip={part.kind}
									className={cn(
										"cursor-pointer rounded-md border border-hairline bg-paper px-1.5 py-0.5 text-xs font-medium transition-colors hover-fine:hover:border-line-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link",
										part.state === "Unmet"
											? "border-dashed text-ink-soft"
											: "text-link",
									)}
									onClick={() => follow(partLink)}
								>
									<bdi>{part.canonicalForm}</bdi>
								</button>
							) : (
								<span className="rounded-md border border-hairline bg-paper px-1.5 py-0.5 text-xs text-ink-muted">
									<bdi>{part.canonicalForm}</bdi>
								</span>
							)}
						</span>
					);
				})}
			</span>
		);
	}

	const sep = separabilityShortLabel(
		piece.target?.morphemeMeta?.separability,
	);
	const displayForm =
		piece.letters === ""
			? "∅"
			: (piece.target?.canonicalForm ?? piece.letters);
	return (
		<>
			<span lang={language} className="font-medium text-ink">
				<bdi>{displayForm}</bdi>
			</span>
			{sep ? (
				<span className="text-[0.6875rem] text-ink-faint">{sep}</span>
			) : null}
			{piece.target?.gloss ? (
				<span className="text-ink-soft">{piece.target.gloss}</span>
			) : piece.target?.state === "Unmet" ? (
				<span className="text-ink-muted">Not in dictionary yet</span>
			) : piece.target?.state === "Ambiguous" ? (
				<span className="text-ink-muted">
					{piece.target.candidateCount ?? 2} possible matches
				</span>
			) : null}
		</>
	);
}

function MorphemeInspectorStrip({
	activePiece,
	legendEntries,
	interactiveCount,
	language,
	follow,
	onStep,
}: {
	readonly activePiece: Morpheme | undefined;
	readonly legendEntries: readonly {
		readonly glyph: string;
		readonly label: string;
	}[];
	readonly interactiveCount: number;
	readonly language: string;
	readonly follow: (target: WorkspaceTarget) => void;
	readonly onStep: (delta: -1 | 1) => void;
}) {
	const hasMergeParts = Boolean(
		activePiece?.kind === "Merge" &&
			activePiece.parts &&
			activePiece.parts.length > 0,
	);
	const activeLink = activePiece?.target?.link ?? null;

	return (
		<div
			data-slot="morpheme-inspector"
			data-active={activePiece ? "true" : "false"}
			dir="ltr"
			className="mt-2 flex min-h-[2.25rem] flex-wrap items-center justify-between gap-x-3 gap-y-1.5 rounded-lg border border-hairline/75 bg-raised/45 px-2.5 py-1.5 text-xs"
		>
			{activePiece ? (
				<>
					<div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
						<span className="shrink-0 text-[0.65rem] font-medium tracking-[0.04em] text-ink-faint uppercase">
							{kindBadgeLabel(activePiece.kind)}
						</span>
						<MorphemeInspectorTargetSummary
							piece={activePiece}
							language={language}
							follow={follow}
						/>
					</div>

					<div className="flex shrink-0 items-center gap-1.5">
						{interactiveCount > 1 ? (
							<span className="inline-flex items-center gap-0.5">
								<button
									type="button"
									aria-label="Previous morpheme"
									onClick={() => onStep(-1)}
									className="inline-flex size-6 cursor-pointer items-center justify-center rounded-md text-ink-muted transition-colors hover-fine:hover:bg-control-hover hover-fine:hover:text-ink focus-visible:outline-2 focus-visible:outline-link"
								>
									<ChevronLeftIcon className="size-3.5" />
								</button>
								<button
									type="button"
									aria-label="Next morpheme"
									onClick={() => onStep(1)}
									className="inline-flex size-6 cursor-pointer items-center justify-center rounded-md text-ink-muted transition-colors hover-fine:hover:bg-control-hover hover-fine:hover:text-ink focus-visible:outline-2 focus-visible:outline-link"
								>
									<ChevronRightIcon className="size-3.5" />
								</button>
							</span>
						) : null}
						{!hasMergeParts && activeLink && activePiece.target ? (
							<button
								type="button"
								data-slot="morpheme-inspector-cta"
								onClick={() => follow(activeLink)}
								className="inline-flex cursor-pointer items-center gap-0.5 rounded-md bg-control-rest px-2 py-0.5 text-xs font-medium text-link transition-[background-color,color,scale] duration-150 active:scale-[0.96] hover-fine:hover:bg-control-hover focus-visible:outline-2 focus-visible:outline-link"
							>
								<span>
									{ctaLabelForTarget(activePiece.target)}
								</span>
								<ChevronRightIcon
									aria-hidden="true"
									className="size-3"
								/>
							</button>
						) : null}
					</div>
				</>
			) : (
				<div
					data-slot="morpheme-legend"
					className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[0.72rem] text-ink-faint"
				>
					{legendEntries.map((entry, idx) => (
						<span
							key={entry.label}
							className="inline-flex items-center gap-1"
						>
							{idx > 0 ? (
								<span
									aria-hidden="true"
									className="me-1 opacity-50"
								>
									·
								</span>
							) : null}
							<span
								aria-hidden="true"
								className="font-mono text-[0.8rem] text-ink-muted"
							>
								{entry.glyph}
							</span>
							<span>{entry.label}</span>
						</span>
					))}
				</div>
			)}
		</div>
	);
}

/**
 * Precision 2-row Morphemes Rail + persistent zero-reflow Inline Morpheme
 * Inspector Strip (ADR 0051, Multilingual Council 6–0 consensus).
 *
 * - Zero `min-w-6` phantom spaces: letters stitch seamlessly as one continuous word.
 * - Explicit 2-row flex pieces inside a padded horizontal scroller (`overflow-y: visible`).
 * - Per-script typography (`latin`, `cyrillic`, `japanese` sub-linear rail, `hebrew`, `arabic`
 *   with conditional `tatweel` joinery), pack-gated `∅` (`ru` only).
 * - Persistent zero-reflow inspector beneath the word sharing `onPointerLeave`:
 *   at rest displays a quiet micro-legend of present mark kinds; on hover,
 *   keyboard focus, or first touch tap displays role, canonical form, gloss,
 *   clickable `Merge` chips, mobile `‹`/`›` steppers, and `Open ›` / `Look up ›`.
 */
export function MorphemesLine({
	owner,
	pieces,
	language,
	follow,
	highlightedTargetKey,
	onHoverTargetKey,
}: {
	/** Names the line, so a pinned reveal survives leaving the Note. */
	readonly owner: string;
	readonly pieces: readonly Morpheme[];
	readonly language: string;
	readonly follow: (target: WorkspaceTarget) => void;
	/** Optional target key highlighted by hovering a matching Constituent chip above. */
	readonly highlightedTargetKey?: string | null;
	/** Reports hovered/focused morpheme target key up for cross-highlighting Constituents. */
	readonly onHoverTargetKey?: (key: string | null) => void;
}) {
	const lineRef = useRef<HTMLDivElement>(null);
	const lastInput = useRef<string>("mouse");
	const [hovered, setHovered] = useState<number | null>(null);
	const [focused, setFocused] = useState<number | null>(null);
	const [armed, setArmed] = useState<number | null>(null);
	const [instant, setInstant] = useState(false);
	const [pinned, setPinned] = useMorphemePin(owner);

	const showZero = showZeroEndingFor(language);
	const visiblePieces = useMemo(
		() => pieces.filter((piece) => !(piece.letters === "" && !showZero)),
		[pieces, showZero],
	);
	const scriptClass = morphemeScriptClassFor(language);
	const railPosition = morphemeRailPositionFor(language);

	const interactive = useMemo(
		() =>
			visiblePieces.flatMap((piece, index) =>
				piece.kind === "Filler" ? [] : [index],
			),
		[visiblePieces],
	);

	const [roving, setRoving] = useState<number | null>(null);
	const tabStop =
		roving !== null && interactive.includes(roving)
			? roving
			: (interactive[0] ?? null);

	const safePinned =
		pinned !== null && pinned >= 0 && pinned < visiblePieces.length
			? pinned
			: null;
	const shownIndex = hovered ?? focused ?? armed ?? safePinned;
	const motion: RevealMotion = instant ? "Instant" : "Draw";

	// Present legend entries in order of first appearance (at most 5).
	const legendEntries = useMemo(() => {
		const seenLabels = new Set<string>();
		const entries: { readonly glyph: string; readonly label: string }[] =
			[];
		for (const piece of visiblePieces) {
			if (piece.kind === "Filler") continue;
			const entry = legendGlyphForKind(piece.kind);
			if (!entry || seenLabels.has(entry.label)) continue;
			seenLabels.add(entry.label);
			entries.push(entry);
			if (entries.length >= 5) break;
		}
		return entries;
	}, [visiblePieces]);

	// Outside click / tap clears tap arm & pin.
	useEffect(() => {
		if (armed === null && safePinned === null) return;
		const onPointerDown = (event: PointerEvent) => {
			if (
				event.target instanceof Node &&
				lineRef.current?.contains(event.target)
			) {
				return;
			}
			setArmed(null);
			setPinned(null);
		};
		document.addEventListener("pointerdown", onPointerDown);
		return () => document.removeEventListener("pointerdown", onPointerDown);
	}, [armed, safePinned, setPinned]);

	// Sync cross-highlight upward when active morpheme changes.
	const activePiece =
		shownIndex !== null ? visiblePieces[shownIndex] : undefined;
	useEffect(() => {
		if (!onHoverTargetKey) return;
		if (!activePiece) {
			onHoverTargetKey(null);
			return;
		}
		const key =
			morphemeTargetKey(activePiece.target) ??
			morphemeTargetKey(activePiece.parts?.[0]);
		onHoverTargetKey(key);
	}, [activePiece, onHoverTargetKey]);

	if (visiblePieces.length === 0) return null;

	const activate = (index: number) => {
		const piece = visiblePieces[index];
		if (!piece) return;
		const input = lastInput.current;
		lastInput.current = "mouse";
		// Merge atoms carry 2+ targets: pin the inspector so learner chooses a chip.
		if (piece.kind === "Merge" && piece.parts && piece.parts.length > 0) {
			setInstant(false);
			setArmed(null);
			setPinned(safePinned === index ? null : index);
			return;
		}
		if (input === "touch" && armed !== index) {
			setInstant(false);
			setArmed(index);
			return;
		}
		setArmed(null);
		setPinned(index);
		const link = piece.target?.link;
		if (link) follow(link);
	};

	const stepActive = (delta: -1 | 1) => {
		if (interactive.length === 0) return;
		const currentPos =
			shownIndex !== null ? interactive.indexOf(shownIndex) : -1;
		const nextPos =
			currentPos === -1
				? delta > 0
					? 0
					: interactive.length - 1
				: (currentPos + delta + interactive.length) %
					interactive.length;
		const targetIdx = interactive[nextPos];
		if (targetIdx === undefined) return;
		setInstant(true);
		setHovered(null);
		setArmed(targetIdx);
		setRoving(targetIdx);
	};

	const move = (event: KeyboardEvent<HTMLDivElement>) => {
		if (event.key === "Enter" || event.key === " ") {
			lastInput.current = "keyboard";
			return;
		}
		if (event.key === "Escape" && (safePinned !== null || armed !== null)) {
			event.stopPropagation();
			setPinned(null);
			setArmed(null);
			return;
		}
		const next = nextMorpheme(
			event.key,
			getComputedStyle(event.currentTarget).direction === "rtl",
			interactive,
			tabStop,
		);
		if (next === undefined) return;
		event.preventDefault();
		setRoving(next);
		lineRef.current
			?.querySelector<HTMLElement>(`[data-morpheme="${next}"]`)
			?.focus();
	};

	return (
		<div
			ref={lineRef}
			data-breakdown-line="morphemes"
			lang={language}
			dir={dirOf(language)}
			className="flex flex-col"
			onPointerLeave={() => setHovered(null)}
		>
			<div
				data-slot="morphemes-scroller"
				data-morph-script={scriptClass}
				data-morph-rail-pos={railPosition}
				className="text-[1.125em]"
			>
				<div
					role="toolbar"
					aria-label="Morphemes"
					data-slot="morphemes-toolbar"
					data-reveal-instant={instant}
					style={LINE_TIMINGS}
					onPointerDown={(event) => {
						lastInput.current = event.pointerType;
					}}
					onKeyDown={move}
				>
					{visiblePieces.map((piece, index) => {
						const key = `${index}:${piece.kind}:${piece.letters}`;
						const displayLetters = formatMorphemeDisplayLetters(
							language,
							visiblePieces,
							index,
						);
						if (piece.kind === "Filler") {
							return displayLetters === "" ? null : (
								<span
									key={key}
									className="inline-block text-ink"
								>
									{displayLetters}
								</span>
							);
						}
						const pieceKey =
							morphemeTargetKey(piece.target) ??
							morphemeTargetKey(piece.parts?.[0]);
						const crossLit = Boolean(
							highlightedTargetKey &&
								pieceKey === highlightedTargetKey,
						);
						return (
							<RevealPiece
								key={key}
								piece={piece}
								displayLetters={displayLetters}
								index={index}
								shown={shownIndex === index || crossLit}
								tabbable={tabStop === index}
								motion={motion}
								onReveal={(next) => {
									setInstant(false);
									setHovered(next);
								}}
								onFocusPiece={(next, visible) => {
									setRoving(next);
									if (!visible) return;
									setInstant(true);
									setFocused(next);
								}}
								onBlurPiece={(left) =>
									setFocused((current) =>
										current === left ? null : current,
									)
								}
								onActivate={activate}
							/>
						);
					})}
				</div>
			</div>

			<MorphemeInspectorStrip
				activePiece={activePiece}
				legendEntries={legendEntries}
				interactiveCount={interactive.length}
				language={language}
				follow={follow}
				onStep={stepActive}
			/>
		</div>
	);
}
