import { cn } from "lego";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { langAttrs } from "@/fixtures";
import { usePlaygroundEnv } from "@/shell";
import { AttestationCardView, ReadingCardView } from "./cards";
import { LemmaHubCardView } from "./lemma-hub-card";
import { coverAxesOf } from "./logic";
import type { AxisTab, BridgeEntry, CardKind, EncounterStage } from "./model";
import { SurfaceCardView } from "./surface-card";

const axisLabels: Readonly<Record<AxisTab, string>> = {
	forms: "Forms",
	family: "Family",
	pattern: "Pattern",
	clause: "Clause",
	spelling: "Spelling",
};

/**
 * Full Cover Sheet expanded from any Deck Card (`⤢`).
 * Carries the Presentation-local 5-Axis Facet Rail (`Forms | Family | Pattern |
 * Clause | Spelling?`), so switching lateral tabs never pollutes Back history.
 */
export function BridgeCoverSheet({
	entry,
	kind,
	stage,
	metUnitIds,
	onJumpToUnit,
	onClose,
}: {
	readonly entry: BridgeEntry;
	readonly kind: CardKind;
	readonly stage: EncounterStage;
	readonly metUnitIds: ReadonlySet<string>;
	readonly onJumpToUnit: (unitId: string) => void;
	readonly onClose: () => void;
}) {
	const { reducedMotion } = usePlaygroundEnv();
	const axes = coverAxesOf(entry);
	const [activeTab, setActiveTab] = useState<AxisTab>("forms");
	const currentTab: AxisTab = axes.includes(activeTab) ? activeTab : "forms";

	return (
		<motion.section
			aria-label={`Sheet: ${entry.lemma.title}`}
			initial={reducedMotion ? false : { opacity: 0, y: 14 }}
			animate={{ opacity: 1, y: 0 }}
			exit={{ opacity: 0, y: reducedMotion ? 0 : 14 }}
			transition={{ type: "spring", duration: 0.28, bounce: 0 }}
			className="absolute inset-0 z-20 flex flex-col bg-canvas text-ink"
		>
			<header className="flex min-h-11 shrink-0 items-center gap-1 border-b border-line px-2 py-1">
				<button
					type="button"
					title="Back"
					aria-label="Back"
					onClick={onClose}
					className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-md text-ink-soft transition-colors hover:bg-paper hover:text-ink active:scale-[0.96]"
				>
					<ChevronLeft className="size-4 rtl:-scale-x-100" />
				</button>
				<nav aria-label="Cover stack" className="min-w-0 flex-1">
					<ol className="flex items-center gap-1 text-sm whitespace-nowrap">
						<li>
							<button
								type="button"
								onClick={onClose}
								{...langAttrs("de")}
								className="cursor-pointer rounded px-1 py-0.5 text-ink-soft hover:bg-paper"
							>
								Am Bahnhof
							</button>
						</li>
						<li aria-hidden="true" className="text-ink-faint">
							<ChevronRight className="size-3 rtl:-scale-x-100" />
						</li>
						<li
							{...langAttrs("de")}
							aria-current="page"
							className="truncate font-semibold text-ink"
						>
							{kind === "surface" && entry.surface
								? entry.surface.title
								: entry.lemma.title}
						</li>
					</ol>
				</nav>
			</header>

			{/* Presentation-local 5-Axis Facet Rail */}
			<div className="shrink-0 border-b border-line bg-paper/50 px-4 py-2">
				<div
					role="tablist"
					aria-label="Grammar and word axes"
					className="mx-auto flex max-w-[36rem] flex-wrap gap-1"
				>
					{axes.map((tab) => (
						<button
							key={tab}
							type="button"
							role="tab"
							aria-selected={currentTab === tab}
							onClick={() => setActiveTab(tab)}
							className={cn(
								"cursor-pointer rounded-md border px-2.5 py-1 text-xs transition-colors active:scale-[0.96]",
								currentTab === tab
									? "border-link bg-link/15 font-medium text-link"
									: "border-transparent text-ink-muted hover:bg-paper hover:text-ink",
							)}
						>
							{axisLabels[tab]}
						</button>
					))}
				</div>
			</div>

			<div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
				<div className="mx-auto grid max-w-[36rem] gap-3 px-4 py-5 @min-[640px]/frame:px-6">
					<AnimatePresence mode="wait" initial={false}>
						<motion.div
							key={currentTab}
							initial={
								reducedMotion ? false : { opacity: 0, y: 6 }
							}
							animate={{ opacity: 1, y: 0 }}
							exit={
								reducedMotion
									? undefined
									: { opacity: 0, y: -6 }
							}
							transition={{ duration: reducedMotion ? 0 : 0.14 }}
							className="grid gap-3"
						>
							{currentTab === "forms" ? (
								<>
									{kind === "attestation" &&
									entry.attestation ? (
										<AttestationCardView entry={entry} />
									) : null}
									{entry.surface ? (
										<SurfaceCardView
											entry={entry}
											stage={stage}
										/>
									) : null}
									<LemmaHubCardView
										entry={entry}
										metUnitIds={metUnitIds}
										onJumpToUnit={(id) => {
											onClose();
											onJumpToUnit(id);
										}}
									/>
									<ReadingCardView
										entry={entry}
										collar={null}
									/>
								</>
							) : null}

							{currentTab === "family" ? (
								<section className="grid gap-2 rounded-xl border border-line bg-paper p-4">
									<h2
										{...langAttrs("en")}
										className="font-mono text-[0.68rem] font-bold tracking-wider text-ink-faint uppercase"
									>
										Morphological Family
									</h2>
									<ul className="grid gap-1.5">
										{entry.cover.family.map((item) => (
											<li
												key={item.word}
												className="flex items-baseline justify-between gap-3 rounded-lg border border-line bg-canvas px-3 py-2 text-sm"
											>
												<div className="flex items-baseline gap-2">
													<span
														{...langAttrs("de")}
														className="font-medium text-link"
													>
														{item.word}
													</span>
													<span
														{...langAttrs("en")}
														className="text-xs text-ink-soft"
													>
														{item.gloss}
													</span>
												</div>
												<span className="font-mono text-[0.68rem] text-ink-faint">
													{item.relation}
												</span>
											</li>
										))}
									</ul>
								</section>
							) : null}

							{currentTab === "pattern" ? (
								<section className="grid gap-2 rounded-xl border border-line bg-paper p-4">
									<h2
										{...langAttrs("en")}
										className="font-mono text-[0.68rem] font-bold tracking-wider text-ink-faint uppercase"
									>
										Pattern Cohort
									</h2>
									<ul className="grid gap-1.5">
										{entry.cover.patternCohort.map(
											(item) => (
												<li
													key={item.form}
													className="flex items-baseline justify-between gap-3 rounded-lg border border-line bg-canvas px-3 py-2 text-sm"
												>
													<div className="flex items-baseline gap-2">
														<span
															{...langAttrs("de")}
															className="font-medium text-ink"
														>
															{item.form}
														</span>
														<span
															{...langAttrs("de")}
															className="text-xs text-ink-muted"
														>
															← {item.lemma}
														</span>
													</div>
													<span className="font-mono text-[0.68rem] text-ink-soft">
														{item.note}
													</span>
												</li>
											),
										)}
									</ul>
								</section>
							) : null}

							{currentTab === "clause" ? (
								<section className="grid gap-2 rounded-xl border border-line bg-paper p-4 text-sm">
									<h2
										{...langAttrs("en")}
										className="font-mono text-[0.68rem] font-bold tracking-wider text-ink-faint uppercase"
									>
										Clause Frame & Triggers
									</h2>
									<p
										{...langAttrs("de")}
										className="rounded-lg border border-line bg-canvas px-3 py-2 font-medium text-link"
									>
										{entry.cover.clauseFrame.pattern}
									</p>
									<p className="text-xs text-ink-soft">
										<span className="font-mono text-ink-faint">
											Trigger:{" "}
										</span>
										{entry.cover.clauseFrame.trigger}
									</p>
									<p
										{...langAttrs("en")}
										className="text-xs text-ink-muted"
									>
										{entry.cover.clauseFrame.note}
									</p>
								</section>
							) : null}

							{currentTab === "spelling" &&
							entry.cover.spelling ? (
								<section className="grid gap-2 rounded-xl border border-line bg-paper p-4">
									<h2
										{...langAttrs("en")}
										className="font-mono text-[0.68rem] font-bold tracking-wider text-ink-faint uppercase"
									>
										Spelling Crossroads
									</h2>
									<ul className="grid gap-1.5">
										{entry.cover.spelling.map((item) => (
											<li
												key={item.form}
												className="grid gap-0.5 rounded-lg border border-line bg-canvas px-3 py-2 text-sm"
											>
												<div className="flex items-baseline justify-between gap-2">
													<span
														{...langAttrs("de")}
														className="font-medium text-ink"
													>
														{item.form}
													</span>
													<span className="text-xs text-link">
														{item.reading}
													</span>
												</div>
												<p
													{...langAttrs("en")}
													className="text-xs text-ink-muted"
												>
													{item.note}
												</p>
											</li>
										))}
									</ul>
								</section>
							) : null}
						</motion.div>
					</AnimatePresence>
				</div>
			</div>
		</motion.section>
	);
}
