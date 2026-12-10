import { convexQuery } from "@convex-dev/react-query";
import { useQuery } from "@tanstack/react-query";
import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import {
	Badge,
	NoteFrame,
	NoteLinesSkeleton,
	NoteSection,
	NoteTitle,
	NoteTitleRow,
} from "lego";
import { SearchIcon } from "lucide-react";
import { type ReactNode, useMemo, useState } from "react";
import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import { HeadingSkeleton, PlainTitle } from "@/presentation/heading";
import {
	PresentationLayout,
	usePresentationHost,
} from "@/presentation/presentation-content";
import { NotFoundBody } from "@/views/not-found-view";
import { useWorkspaceInteraction } from "@/workspace/workspace-controller";
import type { WorkspaceTarget } from "@/workspace/workspace-subject";
import { api } from "../../../convex/_generated/api";
import type { LensTarget } from "../../../shared/navigation";
import { UnmetGapsToggle } from "./lens-badges";

export type MatrixLensData = FunctionReturnType<
	typeof api.lenses.getMatrixLens
>;
type MatrixCellChip =
	MatrixLensData["rows"][number]["cells"][number]["chips"][number];
type MatrixLensTarget = Extract<LensTarget, { readonly lensKind: "matrix" }>;

function MatrixChipButton({
	chip,
	isBusy,
	onOpenChip,
}: {
	readonly chip: MatrixCellChip;
	readonly isBusy: boolean;
	readonly onOpenChip: (chip: MatrixCellChip) => void;
}) {
	const canOpen = Boolean(
		chip.readingId || chip.lemmaId || (chip.readingKey && chip.isAuthored),
	);
	return (
		<button
			type="button"
			data-slot="matrix-cell-chip"
			data-encountered={chip.isEncountered ? "true" : "false"}
			disabled={!canOpen || isBusy}
			title={
				chip.gloss
					? `${chip.displayForm} — ${chip.gloss}`
					: chip.displayForm
			}
			onClick={() => onOpenChip(chip)}
			className={`group flex w-full flex-col gap-0.5 rounded-lg border px-2 py-1.5 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 ${
				chip.isEncountered
					? "border-link/25 bg-surface-selected/55 hover:border-link/50 hover:bg-surface-selected"
					: "border-dashed border-hairline/90 bg-paper/70 opacity-75 hover:opacity-100"
			} ${canOpen ? "cursor-pointer" : "cursor-default"}`}
		>
			<div className="flex items-center justify-between gap-1">
				<span
					className={`truncate text-xs font-medium ${
						chip.isEncountered ? "text-link" : "text-ink-muted"
					}`}
				>
					{chip.emojiDescription ? (
						<span aria-hidden="true" className="me-1">
							{chip.emojiDescription}
						</span>
					) : null}
					<bdi>{chip.displayForm}</bdi>
				</span>
				<span className="flex shrink-0 items-center gap-0.5">
					{chip.separability ? (
						<span
							className={`rounded px-1 py-0.25 font-mono text-[0.5625rem] leading-none font-medium ${
								chip.separability === "Sep"
									? "bg-accent-teal/15 text-accent-teal"
									: "bg-accent-amber/15 text-ink-soft"
							}`}
						>
							{chip.separability}
						</span>
					) : null}
					{chip.senseCount > 1 ? (
						<span className="rounded bg-raised px-1 py-0.25 font-mono text-[0.5625rem] leading-none text-ink-faint">
							+{chip.senseCount - 1}
						</span>
					) : null}
					{chip.encounterCount > 0 ? (
						<span className="font-mono text-[0.625rem] leading-none tabular-nums text-accent-emerald">
							{chip.encounterCount}×
						</span>
					) : null}
				</span>
			</div>
			{chip.gloss ? (
				<span className="truncate text-[0.6875rem] leading-tight text-ink-faint">
					{chip.gloss}
				</span>
			) : null}
		</button>
	);
}

function matrixLensHeading(lens: MatrixLensData) {
	return (
		<NoteTitleRow>
			<div className="flex flex-wrap items-center gap-2">
				<NoteTitle>{lens.title}</NoteTitle>
				<Badge variant="outline" className="font-mono tabular-nums">
					{lens.encounteredCount}/{lens.totalCount}
				</Badge>
			</div>
		</NoteTitleRow>
	);
}

/** Pure presentational Dense Compact 2D Matrix Lens, exported for DOM tests. */
export function CompactMatrixLensContent({
	lens,
	presentation = "Sheet",
	showUnmetGaps,
	onToggleUnmetGaps,
	pendingChipKey = null,
	onOpenChip,
}: {
	readonly lens: MatrixLensData;
	readonly presentation?: "Card" | "Sheet";
	readonly showUnmetGaps: boolean;
	readonly onToggleUnmetGaps: () => void;
	readonly pendingChipKey?: string | null;
	readonly onOpenChip: (chip: MatrixCellChip) => void;
}) {
	const hosted = usePresentationHost() !== null;
	const [search, setSearch] = useState("");
	const normalizedSearch = search.trim().toLowerCase();

	const filteredRows = useMemo(() => {
		if (normalizedSearch.length === 0) return lens.rows;
		return lens.rows.filter(
			(row) =>
				row.label.toLowerCase().includes(normalizedSearch) ||
				row.sublabel?.toLowerCase().includes(normalizedSearch) ||
				row.cells.some((cell) =>
					cell.chips.some(
						(chip) =>
							chip.displayForm
								.toLowerCase()
								.includes(normalizedSearch) ||
							chip.gloss
								?.toLowerCase()
								.includes(normalizedSearch),
					),
				),
		);
	}, [lens.rows, normalizedSearch]);

	const unmetCount = Math.max(0, lens.totalCount - lens.encounteredCount);

	return (
		<NoteFrame
			form={presentation === "Card" ? "card" : "sheet"}
			underHeading={hosted}
			frameAs={hosted ? "div" : "article"}
			data-slot="matrix-lens-sheet"
			frameLabel={hosted ? undefined : `${lens.title} Matrix Lens`}
		>
			{hosted ? null : matrixLensHeading(lens)}

			<p className="text-sm leading-relaxed text-ink-muted">
				{lens.subtitle}
			</p>

			<div className="flex flex-wrap items-center gap-2">
				<label className="relative flex min-w-44 flex-1 items-center">
					<SearchIcon
						className="pointer-events-none absolute start-2.5 size-3.5 text-ink-faint"
						aria-hidden="true"
					/>
					<input
						type="search"
						value={search}
						onChange={(event) => setSearch(event.target.value)}
						placeholder="Filter prefix, preposition, or gloss…"
						aria-label="Filter matrix rows"
						className="h-8 w-full rounded-lg border border-hairline bg-paper ps-8 pe-3 text-xs text-ink placeholder:text-ink-placeholder focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50"
					/>
				</label>
				{unmetCount > 0 ? (
					<UnmetGapsToggle
						checked={showUnmetGaps}
						onToggle={onToggleUnmetGaps}
						unmetCount={unmetCount}
					/>
				) : null}
			</div>

			<div className="overflow-x-auto rounded-xl border border-hairline bg-paper">
				<table className="w-full min-w-[34rem] border-collapse text-start">
					<thead>
						<tr className="border-b border-hairline bg-raised/55">
							<th
								scope="col"
								className="sticky start-0 z-10 w-28 border-e border-hairline bg-raised px-3 py-2 text-[0.6875rem] font-semibold tracking-[0.04em] text-ink-muted uppercase"
							>
								Axis
							</th>
							{lens.columnHeaders.map((col) => (
								<th
									key={col.key}
									scope="col"
									className="min-w-28 border-e border-hairline/70 px-2.5 py-2 text-start last:border-e-0"
								>
									<div className="text-xs font-semibold text-ink">
										{col.label}
									</div>
									{col.sublabel ? (
										<div className="text-[0.6875rem] font-normal text-ink-faint">
											{col.sublabel}
										</div>
									) : null}
								</th>
							))}
						</tr>
					</thead>
					<tbody>
						{filteredRows.map((row) => (
							<tr
								key={row.rowKey}
								className="border-b border-hairline/70 last:border-b-0"
							>
								<th
									scope="row"
									className="sticky start-0 z-10 border-e border-hairline bg-paper px-3 py-2 align-top text-start"
								>
									<div className="font-mono text-xs font-semibold text-ink">
										{row.label}
									</div>
									{row.sublabel ? (
										<div className="mt-0.5 text-[0.6875rem] font-normal text-ink-faint">
											{row.sublabel}
										</div>
									) : null}
								</th>
								{row.cells.map((cell) => (
									<td
										key={`${row.rowKey}:${cell.columnKey}`}
										className="border-e border-hairline/50 p-1.5 align-top last:border-e-0"
									>
										{cell.chips.length > 0 ? (
											<div className="flex flex-col gap-1">
												{cell.chips.map((chip) => (
													<MatrixChipButton
														key={chip.chipKey}
														chip={chip}
														isBusy={
															pendingChipKey ===
															chip.chipKey
														}
														onOpenChip={onOpenChip}
													/>
												))}
											</div>
										) : (
											<span
												aria-hidden="true"
												className="block px-2 py-1 text-center text-xs text-ink-faint/40"
											>
												—
											</span>
										)}
									</td>
								))}
							</tr>
						))}
					</tbody>
				</table>
			</div>
		</NoteFrame>
	);
}

/** Connected 2D Compact Matrix Lens Sheet (`pronominaladverbien`, `de-posture-motion`). */
export function CompactMatrixLensView({
	target,
	presentation = "Sheet",
}: {
	readonly target: MatrixLensTarget;
	readonly presentation?: "Card" | "Sheet";
}) {
	const visitorId = useAnonymousVisitorId();
	const hosted = usePresentationHost() !== null;
	const { follow } = useWorkspaceInteraction();
	const [showUnmetGaps, setShowUnmetGaps] = useState(true);
	const [pendingChipKey, setPendingChipKey] = useState<string | null>(null);
	const materializeReading = useMutation(
		api.lenses.materializeAuthoredLensReading,
	);

	const lensQuery = useQuery(
		convexQuery(api.lenses.getMatrixLens, {
			language: target.language,
			lensId: target.lensId,
			showUnmetGaps,
			visitorId,
		}),
	);

	async function handleOpenChip(chip: MatrixCellChip) {
		if (chip.readingId) {
			follow({ kind: "Reading", readingId: chip.readingId });
			return;
		}
		if (chip.lemmaId) {
			follow({ kind: "Lemma", lemmaId: chip.lemmaId });
			return;
		}
		if (!chip.readingKey || !chip.isAuthored) return;
		setPendingChipKey(chip.chipKey);
		try {
			const readingId = await materializeReading({
				readingKey: chip.readingKey,
				visitorId,
			});
			if (readingId) {
				follow({ kind: "Reading", readingId } as WorkspaceTarget);
			}
		} finally {
			setPendingChipKey(null);
		}
	}

	let heading: ReactNode = null;
	let body: ReactNode;

	if (lensQuery.isPending) {
		heading = hosted ? (
			<NoteTitleRow>
				<HeadingSkeleton />
			</NoteTitleRow>
		) : null;
		body = (
			<NoteFrame
				form={presentation === "Card" ? "card" : "sheet"}
				underHeading={hosted}
			>
				<NoteSection label="Matrix" aria-busy="true">
					<NoteLinesSkeleton
						className="max-w-[38rem]"
						widths={["w-1/2", "w-full", "w-5/6"]}
					/>
				</NoteSection>
			</NoteFrame>
		);
	} else if (!lensQuery.data) {
		heading = hosted ? <PlainTitle>Matrix unavailable</PlainTitle> : null;
		body = (
			<NotFoundBody
				title="Matrix unavailable"
				description="This matrix lens is not available for the current language."
			/>
		);
	} else {
		heading = hosted ? matrixLensHeading(lensQuery.data) : null;
		body = (
			<CompactMatrixLensContent
				lens={lensQuery.data}
				presentation={presentation}
				showUnmetGaps={showUnmetGaps}
				onToggleUnmetGaps={() => setShowUnmetGaps((prev) => !prev)}
				pendingChipKey={pendingChipKey}
				onOpenChip={(chip) => void handleOpenChip(chip)}
			/>
		);
	}

	return <PresentationLayout heading={heading}>{body}</PresentationLayout>;
}
