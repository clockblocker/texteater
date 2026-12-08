import { cn, NoteTitle } from "lego";
import { ChevronRight, RotateCcw, Sparkles } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { langAttrs } from "@/fixtures";
import { usePlaygroundEnv } from "@/shell";
import {
	CardCornerExpand,
	CardKindEyebrow,
	spring,
	surfaceBox,
} from "./card-primitives";
import { latheStopAt } from "./logic";
import type { BridgeEntry, EncounterStage, MorphPiece } from "./model";

/** Surface Card — the interactive Morph Lathe, Rule Chip, and Encounter-Stage Adaptation. */
export function SurfaceCardView({
	entry,
	stage,
	onToLemma,
	onExpand,
}: {
	readonly entry: BridgeEntry;
	readonly stage: EncounterStage;
	readonly onToLemma?: () => void;
	readonly onExpand?: () => void;
}) {
	const surf = entry.surface;
	const { reducedMotion } = usePlaygroundEnv();
	const [lathePos, setLathePos] = useState(50);
	const [ruleOpen, setRuleOpen] = useState(false);

	if (!surf) return null;
	const { stop, index: stopIndex } = latheStopAt(surf.lathe, lathePos);
	const stopPositions = [0, 50, 100] as const;

	return (
		<article className={cn(surfaceBox, "relative grid gap-3 p-4 text-sm")}>
			{onExpand ? (
				<div className="absolute end-1.5 top-1.5">
					<CardCornerExpand onClick={onExpand} />
				</div>
			) : null}

			<header className={cn("grid gap-1", onExpand && "pe-7")}>
				<CardKindEyebrow>Surface · Inflection</CardKindEyebrow>
				<div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
					<NoteTitle
						tone={entry.genderTone ?? "default"}
						{...langAttrs("de")}
						className="text-base"
					>
						{surf.title}
					</NoteTitle>
					<span className="text-xs text-ink-muted">
						<bdi dir="auto">
							· {surf.caption}{" "}
							<span className="text-ink-soft">
								{surf.nextTitle}
							</span>
						</bdi>
					</span>
				</div>
			</header>

			{/* Mastered compact view vs full Morph Lathe */}
			{stage === "mastered" ? (
				<div className="grid gap-2 rounded-lg border border-line bg-canvas p-3">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<span
							{...langAttrs("de")}
							className="font-mono text-xs text-ink"
						>
							{surf.morphSummary}
						</span>
						<RuleChipButton
							chip={surf.rule.chip}
							open={ruleOpen}
							onToggle={() => setRuleOpen((open) => !open)}
						/>
					</div>
					<p {...langAttrs("en")} className="text-xs text-ink-muted">
						{surf.encounter.masteredOneLiner}
					</p>
				</div>
			) : (
				<div className="grid gap-2.5 rounded-lg border border-line bg-canvas p-3">
					{/* Morph Lathe interactive stop strip */}
					<div className="flex items-center justify-between gap-2">
						<fieldset
							aria-label="Morph Lathe stops"
							className="inline-flex rounded-md border border-line bg-paper p-0.5"
						>
							{surf.lathe.map((candidate, idx) => (
								<button
									key={candidate.id}
									type="button"
									aria-pressed={stopIndex === idx}
									onClick={() =>
										setLathePos(stopPositions[idx] ?? 50)
									}
									className={cn(
										"cursor-pointer rounded px-2 py-0.5 text-xs transition-colors",
										stopIndex === idx
											? "bg-link/15 font-medium text-link"
											: "text-ink-muted hover:text-ink",
									)}
								>
									{candidate.label}
								</button>
							))}
						</fieldset>
						<RuleChipButton
							chip={surf.rule.chip}
							open={ruleOpen}
							onToggle={() => setRuleOpen((open) => !open)}
						/>
					</div>

					{/* Animated Morph Stage */}
					<div className="min-h-14 rounded-md border border-line/70 bg-paper px-3 py-2.5">
						<AnimatePresence mode="wait" initial={false}>
							<motion.div
								key={stop.id}
								initial={
									reducedMotion ? false : { opacity: 0, y: 4 }
								}
								animate={{ opacity: 1, y: 0 }}
								exit={
									reducedMotion
										? undefined
										: { opacity: 0, y: -4 }
								}
								transition={spring}
								className="flex flex-wrap items-end gap-1.5"
							>
								{stop.pieces.map((piece) => (
									<MorphPieceView
										key={piece.id}
										piece={piece}
									/>
								))}
							</motion.div>
						</AnimatePresence>
						<p
							{...langAttrs("en")}
							className="mt-2 text-xs leading-snug text-ink-muted"
						>
							{stop.caption}
						</p>
					</div>

					{/* Tactile Scrub Rail */}
					<label className="grid grid-cols-[auto_1fr_auto] items-center gap-2 text-[0.7rem] text-ink-faint">
						<span>Page</span>
						<input
							type="range"
							min={0}
							max={100}
							step={1}
							aria-label="Scrub transformation from Page to Morphemes to Lemma"
							value={lathePos}
							onChange={(event) =>
								setLathePos(Number(event.target.value))
							}
							className="min-w-0 cursor-pointer accent-(--link)"
						/>
						<span>Lemma</span>
					</label>
				</div>
			)}

			{/* Expandable Rule Micro-Card */}
			<AnimatePresence initial={false}>
				{ruleOpen ? (
					<motion.div
						initial={reducedMotion ? false : { opacity: 0, y: -4 }}
						animate={{ opacity: 1, y: 0 }}
						exit={reducedMotion ? undefined : { opacity: 0, y: -4 }}
						transition={spring}
						className="grid gap-1.5 rounded-lg border border-link/30 bg-link/5 p-3 text-xs"
					>
						<p
							{...langAttrs("en")}
							className="font-medium text-ink"
						>
							{surf.rule.headline}
						</p>
						<p {...langAttrs("en")} className="text-ink-soft">
							{surf.rule.explanation}
						</p>
						<div className="flex flex-wrap gap-1 pt-1">
							{surf.rule.sightings.map((item) => (
								<span
									key={item}
									{...langAttrs("de")}
									className="rounded border border-line bg-paper px-1.5 py-0.5 text-[0.7rem] text-ink-soft"
								>
									{item}
								</span>
							))}
						</div>
					</motion.div>
				) : null}
			</AnimatePresence>

			{/* Encounter-Stage Adaptive Scaffold */}
			<EncounterScaffold entry={entry} stage={stage} />

			{onToLemma ? (
				<footer className="flex items-center justify-between border-t border-line pt-2.5 text-xs">
					<span {...langAttrs("de")} className="text-ink-muted">
						{surf.morphSummary}
					</span>
					<button
						type="button"
						onClick={onToLemma}
						className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 font-medium text-link transition-colors hover:bg-link/10 active:scale-[0.96]"
					>
						<span>{entry.lemma.title}</span>
						<ChevronRight aria-hidden="true" className="size-3.5" />
					</button>
				</footer>
			) : null}
		</article>
	);
}

function RuleChipButton({
	chip,
	open,
	onToggle,
}: {
	readonly chip: string;
	readonly open: boolean;
	readonly onToggle: () => void;
}) {
	return (
		<button
			type="button"
			aria-expanded={open}
			onClick={onToggle}
			className={cn(
				"inline-flex cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[0.68rem] transition-colors active:scale-[0.96]",
				open
					? "border-link bg-link/15 text-link"
					: "border-line bg-paper text-ink-soft hover:border-line-strong hover:text-ink",
			)}
		>
			<span>{chip}</span>
		</button>
	);
}

export function MorphPieceView({ piece }: { readonly piece: MorphPiece }) {
	const chipStyle =
		piece.role === "vowel"
			? "border border-link/50 bg-link/12 text-link font-semibold"
			: piece.role === "affix"
				? "border border-line-strong bg-raised/70 text-ink font-medium"
				: piece.role === "prefix"
					? "border border-dashed border-link/50 bg-canvas text-link"
					: piece.role === "zero"
						? "border border-dotted border-line-strong bg-canvas font-mono text-ink-muted"
						: piece.role === "context"
							? "text-ink-muted"
							: "font-medium text-ink";

	return (
		<span className="inline-flex flex-col items-center gap-0.5">
			<span
				{...langAttrs("de")}
				className={cn(
					"rounded px-1.5 py-0.5 text-base leading-tight",
					chipStyle,
				)}
			>
				{piece.text}
			</span>
			{piece.tag ? (
				<span
					{...langAttrs("en")}
					className="font-mono text-[0.58rem] tracking-wide text-ink-faint"
				>
					{piece.tag}
				</span>
			) : null}
		</span>
	);
}

function EncounterScaffold({
	entry,
	stage,
}: {
	readonly entry: BridgeEntry;
	readonly stage: EncounterStage;
}) {
	const surf = entry.surface;
	if (!surf || stage === "mastered") return null;

	if (stage === "fifth") {
		return (
			<div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-line bg-canvas/70 px-3 py-2 text-xs">
				<span {...langAttrs("en")} className="text-ink-muted">
					Same pattern as
				</span>
				{surf.encounter.fifthTransfer.map((word) => (
					<span
						key={word}
						{...langAttrs("de")}
						className="rounded border border-line bg-paper px-1.5 py-0.5 font-medium text-ink-soft"
					>
						{word}
					</span>
				))}
			</div>
		);
	}

	if (stage === "lapse") {
		const { when, source, quote } = surf.encounter.lapseOrigin;
		return (
			<div className="grid gap-2 rounded-lg border border-line-strong bg-canvas p-3 text-xs">
				<div className="flex items-center justify-between gap-2 text-ink-soft">
					<span className="inline-flex items-center gap-1.5 font-medium text-ink">
						<RotateCcw
							aria-hidden="true"
							className="size-3.5 text-link"
						/>
						Met {when}
					</span>
					<span className="font-mono text-[0.68rem] text-ink-faint">
						{source}
					</span>
				</div>
				<blockquote
					{...langAttrs("de")}
					className="border-s-2 border-link/50 ps-2.5 text-ink-soft"
				>
					{quote}
				</blockquote>
				{surf.spotlight ? (
					<SpotlightMini spotlight={surf.spotlight} />
				) : null}
			</div>
		);
	}

	if (stage === "leech") {
		const { title, items } = surf.encounter.leechContrast;
		return (
			<div className="grid gap-2 rounded-lg border border-line-strong bg-canvas p-3 text-xs">
				<div className="flex items-center gap-1.5 font-medium text-ink">
					<Sparkles
						aria-hidden="true"
						className="size-3.5 text-link"
					/>
					<span {...langAttrs("en")}>{title}</span>
				</div>
				<ul className="grid gap-1">
					{items.map((item) => (
						<li
							key={item.form}
							className={cn(
								"flex items-baseline justify-between gap-2 rounded px-2 py-1",
								item.current ? "bg-link/12" : "bg-paper/60",
							)}
						>
							<span
								{...langAttrs("de")}
								className={cn(
									item.current
										? "font-semibold text-link"
										: "font-medium text-ink-soft",
								)}
							>
								{item.form}
							</span>
							<span
								{...langAttrs("en")}
								className="text-ink-muted"
							>
								{item.gloss}
							</span>
						</li>
					))}
				</ul>
			</div>
		);
	}

	// stage === "first": 2x2 Spotlight + minimal contrast pair
	return (
		<div className="grid gap-2">
			{surf.spotlight ? (
				<SpotlightMini spotlight={surf.spotlight} />
			) : null}
			{surf.encounter.firstContrast ? (
				<div className="grid gap-1 rounded-lg border border-line bg-canvas/70 px-3 py-2 text-xs">
					<span
						{...langAttrs("en")}
						className="font-mono text-[0.65rem] text-ink-faint uppercase"
					>
						{surf.encounter.firstContrast.label}
					</span>
					{surf.encounter.firstContrast.pairs.map((pair) => (
						<div
							key={pair.form}
							className="flex items-baseline justify-between gap-2"
						>
							<span
								{...langAttrs("de")}
								className={cn(
									pair.current
										? "font-semibold text-link"
										: "text-ink-soft",
								)}
							>
								{pair.form}
							</span>
							<span
								{...langAttrs("en")}
								className="text-ink-muted"
							>
								{pair.gloss}
							</span>
						</div>
					))}
				</div>
			) : null}
		</div>
	);
}

function SpotlightMini({
	spotlight,
}: {
	readonly spotlight: NonNullable<
		NonNullable<BridgeEntry["surface"]>["spotlight"]
	>;
}) {
	return (
		<div className="overflow-x-auto rounded-lg border border-line bg-canvas p-2.5">
			<table className="w-full border-collapse text-start text-xs tabular-nums">
				<thead>
					<tr>
						<th className="pb-1 pe-2 text-start font-normal text-ink-faint" />
						{spotlight.cols.map((col) => (
							<th
								key={col}
								scope="col"
								className="pb-1 pe-2 text-start font-normal text-ink-muted last:pe-0"
							>
								{col}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{spotlight.rows.map((row) => (
						<tr key={row}>
							<th
								scope="row"
								className="py-1 pe-2 text-start font-mono text-[0.68rem] font-normal text-ink-faint"
							>
								{row}
							</th>
							{spotlight.cols.map((col) => {
								const cell = spotlight.cells.find(
									(item) =>
										item.row === row && item.col === col,
								);
								if (!cell) return <td key={col} />;
								return (
									<td
										key={col}
										className="py-1 pe-2 last:pe-0"
									>
										<span
											{...langAttrs("de")}
											className={cn(
												"inline-flex items-baseline gap-1 rounded px-1.5 py-0.5 whitespace-nowrap",
												cell.active
													? "bg-link/15 font-semibold text-link ring-1 ring-link/40"
													: cell.met
														? "text-ink"
														: "text-ink-faint",
											)}
										>
											{cell.article ? (
												<span className="text-ink-faint">
													{cell.article}
												</span>
											) : null}
											<span>{cell.form}</span>
										</span>
									</td>
								);
							})}
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}
