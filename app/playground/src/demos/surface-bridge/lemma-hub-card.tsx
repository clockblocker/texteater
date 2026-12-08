import { cn, NoteTitle } from "lego";
import { ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { langAttrs } from "@/fixtures";
import {
	CardCornerExpand,
	CardKindEyebrow,
	surfaceBox,
} from "./card-primitives";
import type { BridgeEntry, SiblingForm } from "./model";
import { MorphPieceView } from "./surface-card";

/** Lemma Hub Card — Wardrobe Swap (in-place Sibling Lens), LicenceGroup split, or Derivation Breakdown. */
export function LemmaHubCardView({
	entry,
	metUnitIds,
	onJumpToUnit,
	onExpand,
}: {
	readonly entry: BridgeEntry;
	readonly metUnitIds: ReadonlySet<string>;
	readonly onJumpToUnit: (unitId: string) => void;
	readonly onExpand?: () => void;
}) {
	const currentSibling =
		entry.lemma.siblings.find((item) => item.unitId === entry.unitId) ??
		entry.lemma.siblings[0];
	const [lensId, setLensId] = useState<string | null>(null);
	const activeSibling: SiblingForm | undefined =
		entry.lemma.siblings.find((item) => item.id === lensId) ??
		currentSibling;
	const isCurrentLens = activeSibling?.id === currentSibling?.id;

	return (
		<article className={cn(surfaceBox, "relative grid gap-3 p-4 text-sm")}>
			{onExpand ? (
				<div className="absolute end-1.5 top-1.5">
					<CardCornerExpand onClick={onExpand} />
				</div>
			) : null}

			<header className={cn("grid gap-1", onExpand && "pe-7")}>
				<CardKindEyebrow>Lemma Hub · Forms</CardKindEyebrow>
				<div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
					<NoteTitle
						tone={entry.genderTone ?? "default"}
						{...langAttrs("de")}
						className="text-base"
					>
						{entry.lemma.title}
					</NoteTitle>
					<span className="text-xs text-ink-muted">
						<bdi dir="auto">· {entry.lemma.caption}</bdi>
					</span>
				</div>
			</header>

			{/* Derivational Breakdown for Complex Grundform (7D) */}
			{entry.lemma.derivation ? (
				<div className="grid gap-2 rounded-lg border border-line bg-canvas p-3">
					<div className="flex flex-wrap items-end gap-1">
						{entry.lemma.derivation.pieces.map((piece) => (
							<MorphPieceView key={piece.id} piece={piece} />
						))}
					</div>
					<p {...langAttrs("en")} className="text-xs text-ink-soft">
						{entry.lemma.derivation.literal}
					</p>
					<p {...langAttrs("en")} className="text-xs text-ink-muted">
						{entry.lemma.derivation.note}
					</p>
				</div>
			) : null}

			{/* Conditioned Polysemous Doublet (LicenceGroup, ADR 0048) */}
			{entry.lemma.licenceGroups ? (
				<div className="grid gap-1.5">
					{entry.lemma.licenceGroups.map((group) => (
						<div
							key={group.id}
							className={cn(
								"flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs",
								group.active
									? "border-link/50 bg-link/10"
									: "border-line bg-canvas",
							)}
						>
							<div className="flex items-center gap-2">
								<span aria-hidden="true" className="text-base">
									{group.emoji}
								</span>
								<div className="grid">
									<span
										{...langAttrs("de")}
										className={cn(
											"font-medium",
											group.active
												? "text-ink"
												: "text-ink-soft",
										)}
									>
										{group.singular} → {group.plural}
									</span>
									<span
										{...langAttrs("en")}
										className="text-ink-muted"
									>
										{group.gloss}
									</span>
								</div>
							</div>
							<span className="rounded border border-line bg-paper px-1.5 py-0.5 font-mono text-[0.65rem] text-ink-muted">
								{group.pattern}
							</span>
						</div>
					))}
				</div>
			) : null}

			{/* Wardrobe Swap: Met sibling pills clickable, unmet derived dim & non-clickable (ADR 0049) */}
			{entry.lemma.siblings.length > 1 ? (
				<div className="grid gap-2">
					<div className="flex flex-wrap items-center gap-1.5">
						{entry.lemma.siblings.map((sibling) => {
							const isMet =
								sibling.unitId === entry.unitId ||
								(sibling.unitId
									? metUnitIds.has(sibling.unitId)
									: sibling.metByDefault);
							const isSelected = activeSibling?.id === sibling.id;
							const isHere = sibling.unitId === entry.unitId;
							if (!isMet) {
								return (
									<span
										key={sibling.id}
										{...langAttrs("de")}
										title="Derived form — not yet met in reading"
										className="rounded-md border border-dashed border-line px-2 py-1 text-xs text-ink-faint"
									>
										{sibling.form}
									</span>
								);
							}
							return (
								<button
									key={sibling.id}
									type="button"
									aria-pressed={isSelected}
									onClick={() => setLensId(sibling.id)}
									className={cn(
										"inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1 text-xs transition-colors active:scale-[0.96]",
										isSelected
											? "border-link bg-link/15 font-medium text-link"
											: "border-line bg-canvas text-ink-soft hover:border-line-strong hover:text-ink",
									)}
								>
									{isHere ? (
										<span
											aria-hidden="true"
											className="size-1.5 rounded-full bg-link"
										/>
									) : null}
									<span {...langAttrs("de")}>
										{sibling.form}
									</span>
									{sibling.paragraphLabel ? (
										<span className="font-mono text-[0.62rem] text-ink-faint tabular-nums">
											{sibling.paragraphLabel}
										</span>
									) : null}
								</button>
							);
						})}
					</div>

					{/* In-place Sibling Lens Drawer */}
					{activeSibling ? (
						<div className="grid gap-1.5 rounded-lg border border-line bg-canvas p-3 text-xs">
							<div className="flex items-center justify-between gap-2">
								<span className="font-mono text-[0.68rem] text-ink-muted">
									{activeSibling.role}
								</span>
								<div className="flex items-center gap-1.5">
									{!isCurrentLens && currentSibling ? (
										<button
											type="button"
											onClick={() =>
												setLensId(currentSibling.id)
											}
											className="cursor-pointer rounded border border-line bg-paper px-1.5 py-0.5 text-[0.68rem] text-ink-soft hover:text-ink"
										>
											● Here
										</button>
									) : null}
									{activeSibling.unitId &&
									activeSibling.unitId !== entry.unitId ? (
										<button
											type="button"
											onClick={() => {
												if (activeSibling.unitId)
													onJumpToUnit(
														activeSibling.unitId,
													);
											}}
											className="inline-flex cursor-pointer items-center gap-0.5 rounded border border-link/40 bg-link/10 px-1.5 py-0.5 text-[0.68rem] text-link hover:bg-link/20"
										>
											<span>
												Go to{" "}
												{activeSibling.paragraphLabel}
											</span>
											<ArrowUpRight
												aria-hidden="true"
												className="size-3"
											/>
										</button>
									) : null}
								</div>
							</div>
							{activeSibling.quote ? (
								<blockquote
									{...langAttrs("de")}
									className="border-s-2 border-line-strong ps-2.5 text-ink-soft"
								>
									{activeSibling.quote}
								</blockquote>
							) : null}
							<p {...langAttrs("en")} className="text-ink-muted">
								{activeSibling.ruleNote}
							</p>
						</div>
					) : null}
				</div>
			) : null}
		</article>
	);
}
