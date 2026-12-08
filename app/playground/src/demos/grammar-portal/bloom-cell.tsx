import { cn, type NoteTitleTone } from "lego";
import { ArrowDownLeft, Eye, Maximize2, Minimize2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { langAttrs } from "@/fixtures";
import { usePlaygroundEnv } from "@/shell";
import { isPersonalSighting, syncreticTwinsOf } from "./logic";
import type {
	BloomSpec,
	GrammarCase,
	GridCell,
	HistoryMode,
	Sighting,
} from "./model";

const spring = { type: "spring", duration: 0.28, bounce: 0 } as const;

/**
 * Deductive Bloom Cell: the clicked coordinate blooms outward into a focused
 * 2×2 or 4×2 German paradigm spotlight (with Syncretism X-Ray echo halos and
 * tappable Personal Sighting Dots) and collapses inward to origin (0,0) to
 * enter the Lemma. Never fakes a paradigm table for multi-word Locutions.
 */
export function BloomCellCard({
	grammarCase,
	history,
	onToLemma,
	onExpand,
}: {
	readonly grammarCase: GrammarCase;
	readonly history: HistoryMode;
	readonly onToLemma?: () => void;
	readonly onExpand?: () => void;
}) {
	const { reducedMotion } = usePlaygroundEnv();
	const { bloom } = grammarCase.surface;
	const twins = syncreticTwinsOf(bloom);
	const [bloomed, setBloomed] = useState(true);
	const [xray, setXray] = useState(true);
	const [peeked, setPeeked] = useState<{
		readonly label: string;
		readonly note?: string;
		readonly sighting?: Sighting;
	} | null>(null);

	return (
		<article className="relative grid gap-3 rounded-xl border border-line bg-paper p-4 text-sm text-ink shadow-[0_8px_24px_-12px_oklch(0%_0_0/0.5)]">
			<header className="flex flex-wrap items-center justify-between gap-2">
				<div className="flex flex-wrap items-center gap-1.5">
					<button
						type="button"
						aria-expanded={bloomed}
						onClick={() => setBloomed((prev) => !prev)}
						className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-link/45 bg-link/12 px-2 py-1 font-mono text-xs font-medium text-link transition-colors hover:bg-link/20 active:scale-[0.96]"
					>
						<span>{bloom.coordinate}</span>
						{bloomed ? (
							<Minimize2 aria-hidden="true" className="size-3" />
						) : (
							<Maximize2 aria-hidden="true" className="size-3" />
						)}
					</button>
					{twins.length > 0 && bloomed ? (
						<button
							type="button"
							aria-pressed={xray}
							onClick={() => setXray((prev) => !prev)}
							className={cn(
								"inline-flex cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[0.65rem] transition-colors active:scale-[0.96]",
								xray
									? "border-link/50 bg-link/10 text-link"
									: "border-line bg-canvas text-ink-muted hover:text-ink",
							)}
						>
							<Eye aria-hidden="true" className="size-3" />
							<span>X-Ray ({twins.length})</span>
						</button>
					) : null}
				</div>
				<div className="flex items-center gap-1">
					{onToLemma ? (
						<button
							type="button"
							onClick={onToLemma}
							title="Collapse to origin (0,0) → Lemma"
							className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-line bg-canvas px-2 py-1 text-xs text-ink-soft transition-colors hover:border-line-strong hover:text-ink active:scale-[0.96]"
						>
							<ArrowDownLeft
								aria-hidden="true"
								className="size-3 text-link"
							/>
							<span {...langAttrs("de")}>
								{grammarCase.lemma.title}
							</span>
						</button>
					) : null}
					{onExpand ? (
						<button
							type="button"
							title="Open as Sheet"
							aria-label="Open Bloom Cell as Sheet"
							onClick={onExpand}
							className="grid size-7 cursor-pointer place-items-center rounded-md text-ink-faint transition-colors hover:bg-canvas hover:text-ink active:scale-[0.96]"
						>
							<Maximize2
								aria-hidden="true"
								className="size-3.5"
							/>
						</button>
					) : null}
				</div>
			</header>

			<AnimatePresence initial={false}>
				{bloomed ? (
					<motion.div
						key={bloom.kind}
						initial={
							reducedMotion ? false : { opacity: 0, scale: 0.97 }
						}
						animate={{ opacity: 1, scale: 1 }}
						exit={
							reducedMotion
								? undefined
								: { opacity: 0, scale: 0.97 }
						}
						transition={spring}
						className="grid gap-2.5"
					>
						<BloomBody
							bloom={bloom}
							history={history}
							xray={xray}
							onPeek={setPeeked}
						/>

						{peeked ? (
							<div className="grid gap-1 rounded-lg border border-link/35 bg-canvas p-2.5 text-xs">
								<div className="flex items-center justify-between gap-2">
									<span className="font-mono text-[0.68rem] text-link">
										{peeked.label}
									</span>
									{peeked.sighting ? (
										<span className="font-mono text-[0.65rem] text-ink-faint">
											{peeked.sighting.source}
										</span>
									) : null}
								</div>
								{peeked.sighting ? (
									<blockquote
										{...langAttrs("de")}
										className="border-s-2 border-link/40 ps-2.5 text-ink-soft"
									>
										{peeked.sighting.quote}
									</blockquote>
								) : null}
								{peeked.note ? (
									<p
										{...langAttrs("en")}
										className="text-ink-muted"
									>
										{peeked.note}
									</p>
								) : null}
							</div>
						) : null}
					</motion.div>
				) : (
					<p {...langAttrs("en")} className="text-xs text-ink-muted">
						Click the coordinate pill to bloom outward into the
						paradigm, or collapse to{" "}
						<span {...langAttrs("de")} className="text-ink-soft">
							{grammarCase.lemma.title}
						</span>
						.
					</p>
				)}
			</AnimatePresence>
		</article>
	);
}

function BloomBody({
	bloom,
	history,
	xray,
	onPeek,
}: {
	readonly bloom: BloomSpec;
	readonly history: HistoryMode;
	readonly xray: boolean;
	readonly onPeek: (
		peek: {
			readonly label: string;
			readonly note?: string;
			readonly sighting?: Sighting;
		} | null,
	) => void;
}) {
	switch (bloom.kind) {
		case "article-square":
			return (
				<div className="grid gap-2">
					<div className="flex items-center gap-2 rounded-md border border-line bg-canvas px-2.5 py-1.5 font-mono text-xs text-ink-soft">
						<span {...langAttrs("de")}>{bloom.trigger}</span>
					</div>
					<ParadigmGrid
						cols={bloom.cols}
						rows={bloom.rows}
						cells={bloom.cells}
						history={history}
						xray={xray}
						onPeek={onPeek}
					/>
					<p {...langAttrs("en")} className="text-xs text-ink-muted">
						{bloom.takeaway}
					</p>
				</div>
			);

		case "declension-grid":
			return (
				<div className="grid gap-2">
					<ParadigmGrid
						cols={bloom.cols}
						rows={bloom.rows}
						cells={bloom.cells}
						history={history}
						xray={xray}
						onPeek={onPeek}
					/>
					<p {...langAttrs("en")} className="text-xs text-ink-muted">
						{bloom.lockHint}
					</p>
				</div>
			);

		case "noun-grid":
			return (
				<div className="grid gap-2">
					{bloom.zeroTrapNote ? (
						<div className="rounded-lg border border-dashed border-link/40 bg-link/8 px-3 py-2 text-xs text-ink-soft">
							<span className="me-1.5 font-mono font-semibold text-link">
								∅
							</span>
							<span {...langAttrs("en")}>
								{bloom.zeroTrapNote}
							</span>
						</div>
					) : null}
					<ParadigmGrid
						cols={bloom.cols}
						rows={bloom.rows}
						cells={bloom.cells}
						history={history}
						xray={xray}
						onPeek={onPeek}
					/>
				</div>
			);

		case "licence-doublet":
			return (
				<div className="grid gap-2">
					{bloom.groups.map((group) => {
						const met = isPersonalSighting(group.sighting, history);
						return (
							<button
								key={group.id}
								type="button"
								disabled={!met}
								onClick={() => {
									if (met && group.sighting) {
										onPeek({
											label: `${group.emoji} ${group.plural}`,
											sighting: group.sighting,
										});
									}
								}}
								className={cn(
									"flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-start text-xs transition-colors",
									group.active
										? "border-link/50 bg-link/12"
										: "border-line bg-canvas",
									met
										? "cursor-pointer hover:border-line-strong"
										: "cursor-default opacity-75",
								)}
							>
								<div className="flex items-center gap-2.5">
									<span
										aria-hidden="true"
										className="text-lg"
									>
										{group.emoji}
									</span>
									<div className="grid">
										<span
											{...langAttrs("de")}
											className="font-medium text-ink"
										>
											{group.singular} →{" "}
											<span
												className={cn(
													group.active &&
														"text-link underline",
												)}
											>
												{group.plural}
											</span>
										</span>
										<span
											{...langAttrs("en")}
											className="text-ink-muted"
										>
											{group.gloss}
										</span>
									</div>
								</div>
								<div className="flex items-center gap-1.5">
									<span className="rounded border border-line bg-paper px-1.5 py-0.5 font-mono text-[0.65rem] text-ink-muted">
										{group.pattern}
									</span>
									{met ? (
										<span
											aria-hidden="true"
											title="Met in reading"
											className="size-1.5 rounded-full bg-link"
										/>
									) : null}
								</div>
							</button>
						);
					})}
					<p {...langAttrs("en")} className="text-xs text-ink-muted">
						{bloom.takeaway}
					</p>
				</div>
			);

		case "verb-ablaut":
			return (
				<div className="grid gap-2">
					<div className="flex items-center justify-between gap-2 rounded-lg border border-line bg-canvas px-3 py-2">
						<div className="flex items-center gap-2 font-mono text-sm">
							{bloom.vowelArc.map((vowel, idx) => (
								<span
									key={`${idx}:${vowel}`}
									className="flex items-center gap-2"
								>
									{idx > 0 ? (
										<span className="text-ink-faint">
											→
										</span>
									) : null}
									<span
										className={cn(
											"grid size-6 place-items-center rounded-md border",
											idx === 1
												? "border-link bg-link/15 font-semibold text-link"
												: "border-line bg-paper text-ink-soft",
										)}
									>
										{vowel}
									</span>
								</span>
							))}
						</div>
						<span className="font-mono text-[0.68rem] text-ink-muted">
							{bloom.patternLabel}
						</span>
					</div>
					<ParadigmGrid
						cols={bloom.cols}
						rows={bloom.rows}
						cells={bloom.cells}
						history={history}
						xray={xray}
						onPeek={onPeek}
					/>
				</div>
			);

		case "locution-frame":
			return (
				<div className="grid gap-2.5 rounded-lg border border-line bg-canvas p-3">
					<p {...langAttrs("en")} className="text-xs text-ink-muted">
						{bloom.reason}
					</p>
					<div className="flex flex-wrap items-end gap-1.5">
						{bloom.slots.map((slot) => (
							<span
								key={slot.id}
								className="inline-flex flex-col items-center gap-0.5"
							>
								<span
									{...langAttrs("de")}
									className={cn(
										"rounded-md border px-2 py-1 text-xs font-medium",
										slot.role === "verb"
											? "border-link bg-link/15 text-link"
											: slot.role === "slot"
												? "border-dashed border-line-strong bg-paper text-ink-soft"
												: "border-line bg-paper text-ink",
									)}
								>
									{slot.text}
								</span>
								<span className="font-mono text-[0.58rem] text-ink-faint">
									{slot.tag}
								</span>
							</span>
						))}
					</div>
					<p {...langAttrs("en")} className="text-xs text-ink-soft">
						{bloom.verbNote}
					</p>
				</div>
			);
	}
}

function ParadigmGrid({
	cols,
	rows,
	cells,
	history,
	xray,
	onPeek,
}: {
	readonly cols: readonly string[];
	readonly rows: readonly string[];
	readonly cells: readonly GridCell[];
	readonly history: HistoryMode;
	readonly xray: boolean;
	readonly onPeek: (
		peek: {
			readonly label: string;
			readonly note?: string;
			readonly sighting?: Sighting;
		} | null,
	) => void;
}) {
	return (
		<div className="overflow-x-auto rounded-lg border border-line bg-canvas p-2.5">
			<table className="w-full border-collapse text-start text-xs tabular-nums">
				<thead>
					<tr>
						<th className="pb-1.5 pe-2 text-start font-normal text-ink-faint" />
						{cols.map((col) => (
							<th
								key={col}
								scope="col"
								className="pb-1.5 pe-2 text-start font-normal text-ink-muted last:pe-0"
							>
								{col}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{rows.map((row) => (
						<tr key={row}>
							<th
								scope="row"
								className="py-1 pe-2 text-start font-mono text-[0.68rem] font-normal text-ink-faint whitespace-nowrap"
							>
								{row}
							</th>
							{cols.map((col) => {
								const cell = cells.find(
									(item) =>
										item.row === row && item.col === col,
								);
								if (!cell) return <td key={col} />;
								return (
									<td
										key={col}
										className="py-1 pe-1.5 last:pe-0"
									>
										<ParadigmCellView
											cell={cell}
											history={history}
											xray={xray}
											onPeek={onPeek}
										/>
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

function ParadigmCellView({
	cell,
	history,
	xray,
	onPeek,
}: {
	readonly cell: GridCell;
	readonly history: HistoryMode;
	readonly xray: boolean;
	readonly onPeek: (
		peek: {
			readonly label: string;
			readonly note?: string;
			readonly sighting?: Sighting;
		} | null,
	) => void;
}) {
	const personal = isPersonalSighting(cell.sighting, history);
	const isEchoTwin = xray && Boolean(cell.syncreticTwin);
	const interactive = personal || isEchoTwin;
	const genderClass = genderText(cell.genderTone);

	const content = (
		<>
			{cell.article ? (
				<span className="text-ink-faint">{cell.article}</span>
			) : null}
			<span className={cn(genderClass)}>{cell.form}</span>
			{cell.zeroMarked ? (
				<span className="font-mono text-[0.62rem] text-link">∅</span>
			) : null}
			{personal ? (
				<span
					aria-hidden="true"
					title="Personal sighting"
					className="size-1.5 shrink-0 rounded-full bg-link"
				/>
			) : null}
		</>
	);

	const baseClass = cn(
		"inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 whitespace-nowrap transition-colors",
		cell.active
			? "bg-link/15 font-semibold text-ink ring-1 ring-link/50"
			: isEchoTwin
				? "border border-dashed border-link/60 bg-link/5 text-ink-soft"
				: personal
					? "bg-paper text-ink-soft ring-1 ring-line"
					: "text-ink-faint",
	);

	// ADR 0049: unmet derived cells remain non-clickable unless highlighted by Syncretism X-Ray.
	if (!interactive) {
		return (
			<span {...langAttrs("de")} className={baseClass}>
				{content}
			</span>
		);
	}

	return (
		<button
			type="button"
			{...langAttrs("de")}
			onClick={() =>
				onPeek({
					label: `${cell.row} · ${cell.col}${cell.syncreticTwin ? " (syncretic twin)" : ""}`,
					sighting: personal ? cell.sighting : undefined,
					note: cell.twinNote,
				})
			}
			className={cn(
				baseClass,
				"cursor-pointer hover:ring-1 hover:ring-link active:scale-[0.96]",
			)}
		>
			{content}
		</button>
	);
}

function genderText(tone?: NoteTitleTone): string {
	switch (tone) {
		case "feminine":
			return "text-gender-feminine";
		case "masculine":
			return "text-gender-masculine";
		case "neuter":
			return "text-gender-neuter";
		default:
			return "";
	}
}
