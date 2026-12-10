import { convexQuery } from "@convex-dev/react-query";
import { useQuery } from "@tanstack/react-query";
import type { FunctionReturnType } from "convex/server";
import { NoteLinesSkeleton } from "lego";
import {
	ArrowLeftRightIcon,
	FilterIcon,
	GitBranchIcon,
	Grid2x2Icon,
	LayersIcon,
} from "lucide-react";
import { useState } from "react";
import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import { GROUND_COLUMN_STYLE } from "@/workspace/compass/pane-chrome";
import { useWorkspaceInteraction } from "@/workspace/workspace-controller";
import { api } from "../../../convex/_generated/api";
import type {
	ComparativeLensAxis,
	FacetedLensId,
	LensTarget,
	MatrixLensId,
} from "../../../shared/navigation";
import {
	SCROLL_TARGET_LANGUAGE,
	SUPPORTED_TARGET_LANGUAGE_VALUES,
	type SupportedTargetLanguage,
} from "../../../shared/supported-target-language";

export type LensCatalogData = FunctionReturnType<typeof api.lenses.listLenses>;

const LANGUAGE_LABELS: Readonly<Record<SupportedTargetLanguage, string>> = {
	de: "German",
	nl: "Dutch",
};

function lensTargetFromCard(
	language: SupportedTargetLanguage,
	card: LensCatalogData["closedClass"][number],
): LensTarget {
	if (card.lensKind === "matrix") {
		return {
			kind: "Lens",
			lensKind: "matrix",
			language,
			lensId: card.id as MatrixLensId,
		};
	}
	if (card.lensKind === "comparative") {
		return {
			kind: "Lens",
			lensKind: "comparative",
			language,
			axis: (card.param ?? card.id) as ComparativeLensAxis,
		};
	}
	return {
		kind: "Lens",
		lensKind: "faceted",
		language,
		lensId: card.id as FacetedLensId,
		...(card.param ? { facetKey: card.param } : {}),
	};
}

function lensIconFor(
	lensKind: LensCatalogData["closedClass"][number]["lensKind"],
) {
	switch (lensKind) {
		case "matrix":
			return (
				<Grid2x2Icon
					className="size-4 shrink-0 stroke-[1.7] text-ink-muted"
					aria-hidden="true"
				/>
			);
		case "comparative":
			return (
				<ArrowLeftRightIcon
					className="size-4 shrink-0 stroke-[1.7] text-ink-muted"
					aria-hidden="true"
				/>
			);
		case "hubSpoke":
			return (
				<GitBranchIcon
					className="size-4 shrink-0 stroke-[1.7] text-ink-muted"
					aria-hidden="true"
				/>
			);
		default:
			return (
				<FilterIcon
					className="size-4 shrink-0 stroke-[1.7] text-ink-muted"
					aria-hidden="true"
				/>
			);
	}
}

function CatalogCard({
	card,
	onOpen,
}: {
	readonly card: LensCatalogData["closedClass"][number];
	readonly onOpen: () => void;
}) {
	const pct =
		card.totalCount > 0
			? Math.min(
					100,
					Math.round((card.encounteredCount / card.totalCount) * 100),
				)
			: 0;
	return (
		<button
			type="button"
			data-slot="lens-catalog-card"
			data-lens-id={card.id}
			onClick={onOpen}
			className="group flex flex-col justify-between gap-3 rounded-xl border border-hairline bg-paper p-4 text-start transition-[background-color,border-color,transform] duration-150 ease-out hover:border-line-strong hover:bg-surface-hover/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 active:scale-[0.99]"
		>
			<div className="flex items-start justify-between gap-2.5">
				<div className="flex min-w-0 items-center gap-2">
					{lensIconFor(card.lensKind)}
					<h3 className="truncate text-sm font-semibold tracking-[-0.01em] text-ink">
						{card.title}
					</h3>
				</div>
				{card.badge ? (
					<span className="shrink-0 rounded-full border border-hairline bg-raised/70 px-2 py-0.5 text-[0.6875rem] leading-none font-medium text-ink-muted">
						{card.badge}
					</span>
				) : null}
			</div>
			<p className="line-clamp-2 text-xs leading-relaxed text-ink-muted">
				{card.subtitle}
			</p>
			<div className="flex items-center gap-2.5 pt-1">
				<div className="h-1 flex-1 overflow-hidden rounded-full bg-raised">
					<div
						className="h-full rounded-full bg-accent-emerald/80 transition-[width] duration-300"
						style={{ width: `${pct}%` }}
					/>
				</div>
				<span className="shrink-0 font-mono text-[0.6875rem] tabular-nums text-ink-faint">
					{card.encounteredCount}/{card.totalCount}
				</span>
			</div>
		</button>
	);
}

/** Pure presentational Lenses catalog view, exported for DOM testing. */
export function LensesHomeContent({
	catalog,
	language,
	onLanguageChange,
	onOpenLens,
}: {
	readonly catalog: LensCatalogData;
	readonly language: SupportedTargetLanguage;
	readonly onLanguageChange: (language: SupportedTargetLanguage) => void;
	readonly onOpenLens: (target: LensTarget) => void;
}) {
	return (
		<div
			data-slot="lenses-home"
			className="mx-auto flex w-full flex-col gap-8 px-4 pt-6 pb-16 sm:px-6"
			style={GROUND_COLUMN_STYLE}
		>
			<header className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-5">
				<div className="flex flex-col gap-1">
					<div className="flex items-center gap-2">
						<LayersIcon
							className="size-4 text-ink-muted"
							aria-hidden="true"
						/>
						<h1 className="text-xl font-semibold tracking-[-0.02em] text-ink">
							Lenses
						</h1>
					</div>
					<p className="text-sm text-ink-muted">
						Structured wordlists, verb matrices, valency frames, and
						morphological families shaped by what you have read.
					</p>
				</div>
				<fieldset
					aria-label="Lens language"
					className="inline-flex items-center gap-0.5 rounded-lg bg-raised/70 p-0.5 ring-1 ring-hairline"
				>
					{SUPPORTED_TARGET_LANGUAGE_VALUES.map((lang) => {
						const active = lang === language;
						return (
							<button
								key={lang}
								type="button"
								aria-pressed={active}
								onClick={() => onLanguageChange(lang)}
								className={`cursor-pointer rounded-[6px] px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 ${
									active
										? "bg-paper text-ink shadow-xs ring-1 ring-hairline"
										: "text-ink-muted hover:text-ink"
								}`}
							>
								{LANGUAGE_LABELS[lang]}
							</button>
						);
					})}
				</fieldset>
			</header>

			{catalog.closedClass.length > 0 ? (
				<section
					aria-label="Closed-class wordlists"
					className="flex flex-col gap-3"
				>
					<h2 className="text-xs font-medium tracking-[0.06em] text-ink-faint uppercase">
						Closed-class wordlists
					</h2>
					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
						{catalog.closedClass.map((card) => (
							<CatalogCard
								key={card.id}
								card={card}
								onOpen={() =>
									onOpenLens(
										lensTargetFromCard(language, card),
									)
								}
							/>
						))}
					</div>
				</section>
			) : null}

			{catalog.openMatrices.length > 0 ? (
				<section
					aria-label="Verb matrices"
					className="flex flex-col gap-3"
				>
					<h2 className="text-xs font-medium tracking-[0.06em] text-ink-faint uppercase">
						Verb prefix matrices
					</h2>
					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
						{catalog.openMatrices.map((card) => (
							<CatalogCard
								key={card.id}
								card={card}
								onOpen={() =>
									onOpenLens(
										lensTargetFromCard(language, card),
									)
								}
							/>
						))}
					</div>
				</section>
			) : null}

			<section
				aria-label="Valency and government"
				className="flex flex-col gap-3"
			>
				<div className="flex items-baseline justify-between gap-2">
					<h2 className="text-xs font-medium tracking-[0.06em] text-ink-faint uppercase">
						Valency &amp; government (Rektio)
					</h2>
					<button
						type="button"
						onClick={() =>
							onOpenLens({
								kind: "Lens",
								lensKind: "faceted",
								language,
								lensId: "government",
							})
						}
						className="cursor-pointer text-xs font-medium text-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50"
					>
						Browse all frames →
					</button>
				</div>
				{catalog.governmentFacets.length > 0 ? (
					<div className="flex flex-wrap gap-2">
						{catalog.governmentFacets.map((facet) => (
							<button
								key={facet.facetKey}
								type="button"
								data-slot="government-facet-chip"
								onClick={() =>
									onOpenLens({
										kind: "Lens",
										lensKind: "faceted",
										language,
										lensId: "government",
										facetKey: facet.facetKey,
									})
								}
								className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-hairline bg-paper px-3 py-1.5 text-xs transition-colors hover:border-line-strong hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50"
							>
								<span className="font-medium text-ink">
									{facet.label}
								</span>
								<span className="font-mono text-[0.6875rem] tabular-nums text-ink-faint">
									{facet.readingCount}
								</span>
							</button>
						))}
					</div>
				) : (
					<p className="rounded-xl border border-dashed border-hairline px-4 py-3 text-xs text-ink-muted">
						As you encounter verbs and adjectives with governed
						prepositions or cases, their frames gather here
						automatically.
					</p>
				)}
			</section>

			{catalog.comparativeAxes.length > 0 ? (
				<section
					aria-label="Comparative pairs"
					className="flex flex-col gap-3"
				>
					<h2 className="text-xs font-medium tracking-[0.06em] text-ink-faint uppercase">
						Comparative pairs
					</h2>
					<div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
						{catalog.comparativeAxes.map((card) => (
							<CatalogCard
								key={card.id}
								card={card}
								onOpen={() =>
									onOpenLens(
										lensTargetFromCard(language, card),
									)
								}
							/>
						))}
					</div>
				</section>
			) : null}

			{catalog.morphemeHubs.length > 0 ? (
				<section
					aria-label="Morphological hubs"
					className="flex flex-col gap-3"
				>
					<h2 className="text-xs font-medium tracking-[0.06em] text-ink-faint uppercase">
						Prefixes &amp; word-building hubs
					</h2>
					<div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
						{catalog.morphemeHubs.map((hub) => (
							<button
								key={hub.morphemeKey}
								type="button"
								data-slot="morpheme-hub-card"
								onClick={() =>
									onOpenLens({
										kind: "Lens",
										lensKind: "hub",
										language,
										canonicalForm: hub.canonicalForm,
										family: "Morpheme",
										formKind: hub.kind,
									})
								}
								className="flex flex-col gap-1.5 rounded-xl border border-hairline bg-paper px-3.5 py-3 text-start transition-colors hover:border-line-strong hover:bg-surface-hover/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50"
							>
								<div className="flex items-center justify-between gap-2">
									<span className="font-mono text-sm font-semibold text-link">
										{hub.canonicalForm}
									</span>
									{hub.separability ? (
										<span className="rounded-full border border-hairline bg-raised/70 px-1.5 py-0.5 text-[0.625rem] font-medium text-ink-muted">
											{hub.separability}
										</span>
									) : null}
								</div>
								<p className="line-clamp-2 text-xs text-ink-soft">
									{hub.gloss}
								</p>
								{hub.examples.length > 0 ? (
									<p className="truncate text-[0.6875rem] text-ink-faint">
										{hub.examples.slice(0, 3).join(" · ")}
									</p>
								) : null}
							</button>
						))}
					</div>
				</section>
			) : null}
		</div>
	);
}

/** Top-level Lenses catalog rung (`/lenses`), querying `api.lenses.listLenses`. */
export function LensesHomeView() {
	const visitorId = useAnonymousVisitorId();
	const { follow } = useWorkspaceInteraction();
	const [language, setLanguage] = useState<SupportedTargetLanguage>(
		SCROLL_TARGET_LANGUAGE,
	);
	const catalogQuery = useQuery(
		convexQuery(api.lenses.listLenses, { language, visitorId }),
	);

	if (catalogQuery.isPending) {
		return (
			<div
				className="mx-auto flex w-full flex-col gap-6 px-4 pt-8 sm:px-6"
				style={GROUND_COLUMN_STYLE}
				aria-busy="true"
			>
				<NoteLinesSkeleton
					className="max-w-[36rem]"
					widths={["w-1/3", "w-2/3", "w-full", "w-5/6"]}
				/>
			</div>
		);
	}

	if (!catalogQuery.data) {
		return (
			<div
				className="mx-auto flex w-full flex-col gap-2 px-4 pt-10 text-sm text-ink-muted sm:px-6"
				style={GROUND_COLUMN_STYLE}
			>
				Could not load Lenses right now.
			</div>
		);
	}

	return (
		<LensesHomeContent
			catalog={catalogQuery.data}
			language={language}
			onLanguageChange={setLanguage}
			onOpenLens={(target) => follow(target)}
		/>
	);
}
