import type { FunctionReturnType } from "convex/server";
import { LinkButton, NoteSection } from "lego";
import { ZapIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { WorkspaceTarget } from "@/workspace/workspace-subject";
import type { api } from "../../convex/_generated/api";
import { genderToLinkTone } from "./lenses/lens-badges";

export type GuideAccumulatorData = NonNullable<
	FunctionReturnType<typeof api.guides.getMorphemeAccumulator>
>;

type AccumulatorBand = GuideAccumulatorData["bands"][number];
type AccumulatorSlot = AccumulatorBand["slots"][number];
type AccumulatorWord = AccumulatorSlot["words"][number];

const CERTAINTY_LABELS: Readonly<
	Record<
		AccumulatorSlot["certainty"],
		{ readonly en: string; readonly ru: string }
	>
> = {
	always: { en: "always", ru: "всегда" },
	usually: { en: "usually", ru: "обычно" },
	split: { en: "split", ru: "два типа" },
	inherits: { en: "inherits", ru: "наследует" },
	conditional: { en: "conditional", ru: "при условии" },
};

function bandToneStyle(tone: AccumulatorBand["tone"]): {
	readonly backgroundColor: string;
	readonly color: string;
	readonly borderColor?: string;
} | null {
	switch (tone) {
		case "masculine":
			return {
				backgroundColor: "var(--guide-masc-bg)",
				color: "var(--guide-masc-ink)",
			};
		case "feminine":
			return {
				backgroundColor: "var(--guide-fem-bg)",
				color: "var(--guide-fem-ink)",
			};
		case "neuter":
			return {
				backgroundColor: "var(--guide-neut-bg)",
				color: "var(--guide-neut-ink)",
			};
		case "common":
			return {
				backgroundColor: "var(--guide-comm-bg)",
				color: "var(--guide-comm-ink)",
			};
		case "trigger":
			return {
				backgroundColor: "var(--guide-trigger-bg)",
				color: "var(--guide-trigger-ink)",
			};
		case "effect":
			return {
				backgroundColor: "var(--guide-effect-bg)",
				color: "var(--guide-effect-ink)",
			};
		case "contrast":
			return {
				backgroundColor: "var(--guide-contrast-bg)",
				color: "var(--guide-contrast-ink)",
			};
		default:
			return null;
	}
}

function formatProgressSummary(
	band: AccumulatorBand,
	locale: GuideAccumulatorData["locale"],
): string {
	const isRu = locale === "ru";
	if (band.source === "facet") {
		const count = band.facetEncounterCount ?? 0;
		return isRu
			? `${count} встреч`
			: `${count} ${count === 1 ? "encounter" : "encounters"}`;
	}
	const denom = Math.max(band.skeletonSlotCount, band.metSlotCount);
	const patternsPart =
		denom > 0
			? isRu
				? `${band.metSlotCount} из ${denom} моделей`
				: `${band.metSlotCount} of ${denom} patterns met`
			: isRu
				? `${band.metSlotCount} моделей`
				: `${band.metSlotCount} ${band.metSlotCount === 1 ? "pattern" : "patterns"} met`;
	if (band.totalWordCount === 0) return patternsPart;
	const wordsPart = isRu
		? `${band.totalWordCount} сл.`
		: `${band.totalWordCount} ${band.totalWordCount === 1 ? "word" : "words"}`;
	return `${patternsPart} · ${wordsPart}`;
}

function AccumulatorWordChip({
	word,
	onFollowTarget,
}: {
	readonly word: AccumulatorWord;
	readonly onFollowTarget?: (target: WorkspaceTarget) => void;
}) {
	return (
		<span className="inline-flex items-baseline gap-1 rounded-md border border-hairline/80 bg-paper px-2 py-0.5 text-xs">
			<LinkButton
				tone={genderToLinkTone(word.gender)}
				onClick={() => onFollowTarget?.(word.target)}
				className="font-medium"
			>
				{word.emojiDescription ? (
					<span aria-hidden="true" className="me-1 text-[0.875em]">
						{word.emojiDescription}
					</span>
				) : null}
				<bdi>{word.canonicalForm}</bdi>
			</LinkButton>
		</span>
	);
}

function AccumulatorSlotRow({
	slot,
	locale,
	onFollowTarget,
}: {
	readonly slot: AccumulatorSlot;
	readonly locale: GuideAccumulatorData["locale"];
	readonly onFollowTarget?: (target: WorkspaceTarget) => void;
}) {
	const certaintyLabel = CERTAINTY_LABELS[slot.certainty][locale];
	const shownCount = slot.words.length + slot.exceptions.length;
	const hiddenWordCount = Math.max(0, slot.totalWordCount - shownCount);

	if (!slot.met) {
		return (
			<li
				data-accumulator-slot={slot.canonicalForm}
				data-slot-state="unmet"
				className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 rounded-lg border border-dashed border-hairline/75 bg-raised/20 px-3 py-2 text-xs"
			>
				<div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
					<button
						type="button"
						onClick={() => onFollowTarget?.(slot.target)}
						className="cursor-pointer rounded-md border border-dashed border-hairline bg-paper/70 px-1.5 py-0.5 font-mono text-xs font-medium text-ink-soft transition-colors hover-fine:hover:border-line-strong hover-fine:hover:text-link focus-visible:outline-2 focus-visible:outline-link"
					>
						<bdi>{slot.canonicalForm}</bdi>
					</button>
					<span className="text-[0.6875rem] font-medium text-ink-faint">
						{certaintyLabel}
					</span>
					<span className="text-ink-muted">{slot.gloss}</span>
					{slot.condition ? (
						<span className="text-[0.6875rem] text-ink-faint">
							· {slot.condition}
						</span>
					) : null}
				</div>
				<span className="shrink-0 text-[0.6875rem] text-ink-faint">
					{locale === "ru" ? "ещё не встречалось" : "not met yet"}
				</span>
			</li>
		);
	}

	return (
		<li
			data-accumulator-slot={slot.canonicalForm}
			data-slot-state="met"
			className="flex flex-col gap-2 rounded-lg border border-hairline bg-raised/35 px-3 py-2.5"
		>
			<div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
				<div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
					<button
						type="button"
						onClick={() => onFollowTarget?.(slot.target)}
						className="cursor-pointer rounded-md border border-hairline bg-paper px-1.5 py-0.5 font-mono text-xs font-semibold text-ink transition-colors hover-fine:hover:border-line-strong hover-fine:hover:text-link focus-visible:outline-2 focus-visible:outline-link"
					>
						<bdi>{slot.canonicalForm}</bdi>
					</button>
					<span className="text-[0.6875rem] font-medium text-ink-muted">
						{certaintyLabel}
					</span>
					<span className="text-xs text-ink-soft">{slot.gloss}</span>
					{slot.condition ? (
						<span className="text-[0.6875rem] text-ink-faint">
							· {slot.condition}
						</span>
					) : null}
				</div>
				<span className="shrink-0 font-mono text-[0.6875rem] tabular-nums text-accent-emerald">
					{slot.totalWordCount}
				</span>
			</div>

			{slot.words.length > 0 ? (
				<div
					data-slot="accumulator-words"
					className="flex flex-wrap items-center gap-1.5"
				>
					{slot.words.map((word) => (
						<AccumulatorWordChip
							key={word.readingId}
							word={word}
							onFollowTarget={onFollowTarget}
						/>
					))}
					{hiddenWordCount > 0 ? (
						<button
							type="button"
							onClick={() => onFollowTarget?.(slot.target)}
							className="cursor-pointer rounded-md px-1.5 py-0.5 font-mono text-[0.6875rem] tabular-nums text-ink-muted transition-colors hover-fine:hover:bg-control-hover hover-fine:hover:text-ink focus-visible:outline-2 focus-visible:outline-link"
						>
							+{hiddenWordCount}{" "}
							{locale === "ru" ? "ещё" : "more"}
						</button>
					) : null}
				</div>
			) : null}

			{slot.exceptions.length > 0 ? (
				<div
					data-slot="accumulator-exceptions"
					className="flex flex-wrap items-center gap-1.5 rounded-md border border-hairline/70 bg-paper/75 px-2.5 py-1.5 text-xs"
				>
					<span className="inline-flex items-center gap-1 text-[0.6875rem] font-medium text-accent-amber">
						<ZapIcon aria-hidden="true" className="size-3" />
						<span>
							{locale === "ru"
								? "Встреченные исключения:"
								: "Exceptions you met:"}
						</span>
					</span>
					{slot.exceptions.map((word) => (
						<AccumulatorWordChip
							key={word.readingId}
							word={word}
							onFollowTarget={onFollowTarget}
						/>
					))}
				</div>
			) : null}
		</li>
	);
}

/**
 * Live Grammar Guide Pattern Accumulator (ADR 0061).
 *
 * Replaces static textbook tables with a tiered hybrid `(C)` discovery surface:
 * core structural slots render quietly from Day 1 (zero canned words), met
 * patterns light up with the learner's own words and `$0` auto-surfaced
 * exceptions, and large/long-tail patterns stay collapsed in a whisper footer
 * until encountered.
 */
export function GuideAccumulatorSection({
	accumulator,
	focusBandId,
	onFollowTarget,
}: {
	readonly accumulator: GuideAccumulatorData;
	readonly focusBandId?: string;
	readonly onFollowTarget?: (target: WorkspaceTarget) => void;
}) {
	const containerRef = useRef<HTMLDivElement>(null);
	const [spotlightBandId, setSpotlightBandId] = useState<string | null>(
		focusBandId ?? null,
	);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- arrival scroll + temporary spotlight cue when deep-linked to a specific band
	useEffect(() => {
		if (!focusBandId) {
			setSpotlightBandId(null);
			return;
		}
		setSpotlightBandId(focusBandId);
		const escapedBandId =
			typeof CSS !== "undefined" && typeof CSS.escape === "function"
				? CSS.escape(focusBandId)
				: focusBandId.replace(/["\\]/g, "\\$&");
		const el = containerRef.current?.querySelector<HTMLElement>(
			`[data-accumulator-band="${escapedBandId}"]`,
		);
		if (el && typeof el.scrollIntoView === "function") {
			const reduced =
				typeof window !== "undefined" &&
				typeof window.matchMedia === "function" &&
				window.matchMedia("(prefers-reduced-motion: reduce)").matches;
			el.scrollIntoView({
				behavior: reduced ? "auto" : "smooth",
				block: "nearest",
			});
		}
		const timer = setTimeout(() => {
			setSpotlightBandId((current) =>
				current === focusBandId ? null : current,
			);
		}, 1800);
		return () => clearTimeout(timer);
	}, [focusBandId]);

	if (accumulator.bands.length === 0) return null;

	const sectionLabel =
		accumulator.locale === "ru"
			? "Модели и ваши слова"
			: "Patterns & your words";

	return (
		<NoteSection label={sectionLabel}>
			<div
				ref={containerRef}
				data-slot="guide-accumulator"
				className="flex flex-col gap-3"
			>
				{accumulator.bands.map((band) => {
					const badgeStyle = bandToneStyle(band.tone);
					const isSpotlit = spotlightBandId === band.bandId;
					return (
						<section
							key={band.bandId}
							aria-label={band.label}
							data-accumulator-band={band.bandId}
							data-band-tone={band.tone ?? "neutral"}
							data-spotlight={isSpotlit ? "true" : undefined}
							className={`flex flex-col gap-2.5 rounded-xl border bg-paper px-3.5 py-3 transition-[border-color,box-shadow] duration-300 motion-reduce:transition-none ${
								isSpotlit
									? "border-link/60 ring-2 ring-link/25"
									: "border-hairline"
							}`}
						>
							<header className="flex flex-wrap items-center justify-between gap-2">
								<span
									style={badgeStyle ?? undefined}
									className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
										badgeStyle ? "" : "bg-raised text-ink"
									}`}
								>
									{band.label}
								</span>
								<span
									data-slot="accumulator-band-progress"
									className="font-mono text-[0.6875rem] tabular-nums text-ink-muted"
								>
									{formatProgressSummary(
										band,
										accumulator.locale,
									)}
								</span>
							</header>

							{band.slots.length > 0 ? (
								<ul className="flex flex-col gap-1.5">
									{band.slots.map((slot) => (
										<AccumulatorSlotRow
											key={slot.morphemeKey}
											slot={slot}
											locale={accumulator.locale}
											onFollowTarget={onFollowTarget}
										/>
									))}
								</ul>
							) : null}

							{band.hiddenEarnedCount > 0 ? (
								<p
									data-slot="accumulator-hidden-earned"
									className="text-[0.72rem] text-ink-faint"
								>
									{accumulator.locale === "ru"
										? `+${band.hiddenEarnedCount} редких моделей — откроются по мере чтения`
										: `+${band.hiddenEarnedCount} rarer ${band.hiddenEarnedCount === 1 ? "pattern" : "patterns"} to discover`}
								</p>
							) : null}

							{band.note ? (
								<p className="text-xs leading-relaxed text-ink-muted">
									{band.note}
								</p>
							) : null}
						</section>
					);
				})}
			</div>
		</NoteSection>
	);
}
