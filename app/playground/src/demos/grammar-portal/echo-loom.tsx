import { cn } from "lego";
import { Maximize2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { langAttrs } from "@/fixtures";
import { usePlaygroundEnv } from "@/shell";
import { partitionSightings } from "./logic";
import type { GrammarCase, HistoryMode, SpineLine } from "./model";

const spring = { type: "spring", duration: 0.25, bounce: 0 } as const;

/**
 * Inductive Echo Loom: zero textbook prose — tap any morphological stamp on
 * the word to unfurl a spine-aligned constellation of your own reading
 * sightings (with Day 1 cold-start dotted seeds vs. Chapter 5 personal
 * conquests).
 */
export function EchoLoomCard({
	grammarCase,
	history,
	onExpand,
}: {
	readonly grammarCase: GrammarCase;
	readonly history: HistoryMode;
	readonly onExpand?: () => void;
}) {
	const { reducedMotion } = usePlaygroundEnv();
	const { echo } = grammarCase.surface;
	const [stampId, setStampId] = useState(echo.defaultStampId);
	const [peekId, setPeekId] = useState<string | null>(null);

	const activeStamp =
		echo.stamps.find((stamp) => stamp.id === stampId) ?? echo.stamps[0];
	if (!activeStamp) return null;

	const { personal, seeds } = partitionSightings(activeStamp.lines, history);
	const peekedLine =
		activeStamp.lines.find((line) => line.id === peekId) ?? null;

	return (
		<article className="relative grid gap-3 rounded-xl border border-line bg-paper p-4 text-sm text-ink shadow-[0_8px_24px_-12px_oklch(0%_0_0/0.5)]">
			<header className="flex flex-wrap items-center justify-between gap-2">
				<fieldset
					aria-label="Morphological stamps"
					className="flex flex-wrap items-center gap-1.5 border-0 p-0"
				>
					{echo.stamps.map((stamp) => {
						const selected = stamp.id === activeStamp.id;
						return (
							<button
								key={stamp.id}
								type="button"
								aria-pressed={selected}
								onClick={() => {
									setStampId(stamp.id);
									setPeekId(null);
								}}
								className={cn(
									"cursor-pointer rounded-md border px-2 py-1 text-xs font-medium transition-colors active:scale-[0.96]",
									selected
										? "border-link bg-link/15 text-link"
										: "border-line bg-canvas text-ink-soft hover:border-line-strong hover:text-ink",
								)}
							>
								<span {...langAttrs("de")}>{stamp.label}</span>
							</button>
						);
					})}
				</fieldset>
				{onExpand ? (
					<button
						type="button"
						title="Open as Sheet"
						aria-label="Open Echo Loom as Sheet"
						onClick={onExpand}
						className="grid size-7 cursor-pointer place-items-center rounded-md text-ink-faint transition-colors hover:bg-canvas hover:text-ink active:scale-[0.96]"
					>
						<Maximize2 aria-hidden="true" className="size-3.5" />
					</button>
				) : null}
			</header>

			<p
				{...langAttrs("en")}
				className="font-mono text-[0.68rem] text-ink-muted"
			>
				{activeStamp.constellationTitle}
			</p>

			{/* Spine-aligned constellation: shared morpheme aligns vertically */}
			<div className="grid gap-1 rounded-lg border border-line bg-canvas p-2.5">
				{personal.map((line) => (
					<SpineRow
						key={line.id}
						line={line}
						seed={false}
						expanded={peekId === line.id}
						onSelect={() =>
							setPeekId((prev) =>
								prev === line.id ? null : line.id,
							)
						}
					/>
				))}

				{seeds.length > 0 ? (
					<div className="mt-1 grid gap-1 border-t border-dashed border-line pt-1.5">
						<span
							{...langAttrs("en")}
							className="px-1.5 font-mono text-[0.6rem] tracking-wider text-ink-faint uppercase"
						>
							Corpus seeds (not met yet)
						</span>
						{seeds.map((line) => (
							<SpineRow
								key={line.id}
								line={line}
								seed
								expanded={peekId === line.id}
								onSelect={() =>
									setPeekId((prev) =>
										prev === line.id ? null : line.id,
									)
								}
							/>
						))}
					</div>
				) : null}
			</div>

			{/* Inline quote peek for selected constellation sighting */}
			<AnimatePresence initial={false}>
				{peekedLine ? (
					<motion.div
						key={peekedLine.id}
						initial={reducedMotion ? false : { opacity: 0, y: -4 }}
						animate={{ opacity: 1, y: 0 }}
						exit={reducedMotion ? undefined : { opacity: 0, y: -4 }}
						transition={spring}
						className="grid gap-1 rounded-lg border border-link/35 bg-canvas p-2.5 text-xs"
					>
						<div className="flex items-center justify-between gap-2">
							<span
								{...langAttrs("de")}
								className="font-medium text-link"
							>
								← {peekedLine.lemmaHint}
							</span>
							<span className="font-mono text-[0.65rem] text-ink-faint">
								{peekedLine.sighting.source}
							</span>
						</div>
						<blockquote
							{...langAttrs("de")}
							className="border-s-2 border-link/40 ps-2.5 text-ink-soft"
						>
							{peekedLine.sighting.quote}
						</blockquote>
					</motion.div>
				) : null}
			</AnimatePresence>

			{activeStamp.contrastNote ? (
				<p {...langAttrs("en")} className="text-xs text-ink-muted">
					{activeStamp.contrastNote}
				</p>
			) : null}
		</article>
	);
}

function SpineRow({
	line,
	seed,
	expanded,
	onSelect,
}: {
	readonly line: SpineLine;
	readonly seed: boolean;
	readonly expanded: boolean;
	readonly onSelect: () => void;
}) {
	return (
		<button
			type="button"
			aria-expanded={expanded}
			onClick={onSelect}
			className={cn(
				"grid w-full cursor-pointer grid-cols-[auto_1fr_auto_1fr_auto] items-baseline gap-x-0 rounded-md px-2 py-1 text-start text-xs transition-colors",
				line.current
					? "bg-link/12 ring-1 ring-link/35"
					: expanded
						? "bg-paper ring-1 ring-line-strong"
						: "hover:bg-paper/70",
				seed && "border border-dashed border-line/80 opacity-80",
			)}
		>
			{/* Personal solid dot vs cold-start hollow ring */}
			<span
				aria-hidden="true"
				className={cn(
					"me-2 inline-block size-1.5 self-center rounded-full",
					seed
						? "border border-ink-faint bg-transparent"
						: line.current
							? "bg-link"
							: "bg-ink-soft",
				)}
			/>
			<span
				{...langAttrs("de")}
				className="truncate text-end text-ink-soft"
			>
				{line.before}
			</span>
			<span
				{...langAttrs("de")}
				className={cn(
					"border-x border-link/30 bg-link/10 px-1 font-semibold",
					seed ? "text-ink-soft" : "text-link",
				)}
			>
				{line.spine}
			</span>
			<span
				{...langAttrs("de")}
				className="truncate text-start text-ink-soft"
			>
				{line.after}
			</span>
			<span
				{...langAttrs("de")}
				className="ms-2 shrink-0 font-mono text-[0.62rem] text-ink-faint"
			>
				{line.lemmaHint}
			</span>
		</button>
	);
}
