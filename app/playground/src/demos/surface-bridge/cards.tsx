import {
	cn,
	DensityScope,
	Ipa,
	NoteTags,
	NoteTitle,
	type NoteTitleTone,
} from "lego";
import { ChevronDown, ChevronRight, ChevronUp } from "lucide-react";
import { type ReactNode, useState } from "react";
import { langAttrs } from "@/fixtures";
import {
	CardCornerExpand,
	CardKindEyebrow,
	surfaceBox,
} from "./card-primitives";
import type { BridgeEntry, CardKind, DealtDeck } from "./model";

function MarkedQuote({
	quote,
	marks,
}: {
	readonly quote: string;
	readonly marks: readonly string[];
}) {
	const parts: ReactNode[] = [];
	let cursor = 0;
	for (const match of quote.matchAll(/\p{L}+(?:[-'’]\p{L}+)*/gu)) {
		if (!marks.includes(match[0])) continue;
		parts.push(quote.slice(cursor, match.index));
		parts.push(
			<span key={match.index} className="text-link">
				{match[0]}
			</span>,
		);
		cursor = match.index + match[0].length;
	}
	parts.push(quote.slice(cursor));
	return <>{parts}</>;
}

/** One clickable Card Tail in the Deck (above or below the front Card). */
export function BridgeTail({
	entry,
	kind,
	position,
	metCount,
	onClick,
}: {
	readonly entry: BridgeEntry;
	readonly kind: CardKind;
	readonly position: "above" | "below";
	readonly metCount: number;
	readonly onClick: () => void;
}) {
	const { title, caption, badge } = tailSummary(entry, kind, metCount);
	const Icon = position === "above" ? ChevronDown : ChevronUp;
	return (
		<button
			type="button"
			onClick={onClick}
			className={cn(
				surfaceBox,
				"flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-1.5 text-start text-sm text-ink-soft transition-colors hover:border-line-strong hover:text-ink active:scale-[0.99]",
				position === "above" ? "pb-3" : "pt-3",
			)}
		>
			<span className="flex min-w-0 items-baseline gap-1.5">
				{kind === "reading" ? (
					<span aria-hidden="true" className="shrink-0">
						{entry.reading.emoji}
					</span>
				) : null}
				<span
					{...langAttrs("de")}
					className={cn(
						"shrink-0 font-medium text-ink",
						kind === "reading" && genderTextClass(entry.genderTone),
					)}
				>
					{title}
				</span>
				{caption ? (
					<bdi dir="auto" className="truncate text-xs text-ink-muted">
						· {caption}
					</bdi>
				) : null}
			</span>
			<span className="flex shrink-0 items-center gap-1.5">
				{badge ? (
					<span
						{...langAttrs("en")}
						className="rounded border border-line bg-canvas px-1.5 py-0.5 font-mono text-[0.65rem] text-ink-muted"
					>
						{badge}
					</span>
				) : null}
				<Icon aria-hidden="true" className="size-3.5 text-ink-faint" />
			</span>
		</button>
	);
}

function tailSummary(
	entry: BridgeEntry,
	kind: CardKind,
	metCount: number,
): { title: string; caption: string; badge?: string } {
	switch (kind) {
		case "attestation":
			return {
				title: entry.attestation?.title ?? entry.label,
				caption: entry.attestation?.caption ?? "",
				badge: entry.attestation?.fusion ? "fusion" : "split",
			};
		case "surface":
			return {
				title: entry.surface?.title ?? entry.label,
				caption: entry.surface?.caption ?? "",
				badge: entry.surface?.rule.chip,
			};
		case "lemma":
			return {
				title: entry.lemma.title,
				caption:
					entry.readingCount > 1
						? entry.lemma.caption
						: entry.archetype === "derivation"
							? entry.lemma.caption
							: `${metCount} met`,
			};
		case "reading":
			return {
				title: entry.reading.title,
				caption: entry.reading.gloss,
			};
	}
}

/** Calm front Reading Card — zero grammar wall; optional quiet hairline collar in Adaptive mode. */
export function ReadingCardView({
	entry,
	collar,
	onOpenCollar,
	onExpand,
}: {
	readonly entry: BridgeEntry;
	readonly collar: DealtDeck["compressedCollar"];
	readonly onOpenCollar?: () => void;
	readonly onExpand?: () => void;
}) {
	return (
		<article className={cn(surfaceBox, "relative overflow-hidden")}>
			{collar && onOpenCollar ? (
				<button
					type="button"
					onClick={onOpenCollar}
					className="flex w-full cursor-pointer items-center justify-between gap-2 border-b border-line bg-raised/50 px-3.5 py-1.5 text-start text-xs text-ink-muted transition-colors hover:bg-raised hover:text-ink"
				>
					<span className="flex min-w-0 items-center gap-1.5 truncate">
						<span
							aria-hidden="true"
							className="size-1.5 shrink-0 rounded-full bg-link"
						/>
						<bdi
							dir="auto"
							className="truncate font-medium text-ink-soft"
						>
							{collar.label}
						</bdi>
					</span>
					<span
						{...langAttrs("en")}
						className="inline-flex shrink-0 items-center gap-0.5 font-mono text-[0.65rem] text-ink-faint"
					>
						{collar.ruleChip}
						<ChevronRight aria-hidden="true" className="size-3" />
					</span>
				</button>
			) : null}
			<DensityScope
				density="compact"
				className="relative grid gap-3 p-4 text-sm"
			>
				{onExpand ? (
					<div className="absolute end-1.5 top-1.5">
						<CardCornerExpand onClick={onExpand} />
					</div>
				) : null}
				<header className={cn("grid gap-1", onExpand && "pe-7")}>
					<div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
						<span aria-hidden="true" className="text-xl">
							{entry.reading.emoji}
						</span>
						<NoteTitle
							tone={entry.genderTone ?? "default"}
							{...langAttrs("de")}
							className="text-lg"
						>
							{entry.reading.article ? (
								<span className="me-1 font-normal opacity-75">
									{entry.reading.article}
								</span>
							) : null}
							{entry.reading.title}
						</NoteTitle>
						<Ipa
							lang="de-fonipa"
							dir="ltr"
							transcription={entry.reading.ipa}
						/>
					</div>
					<p className="text-ink-soft">
						<span {...langAttrs("en")}>{entry.reading.gloss}</span>
					</p>
				</header>
				<p className="text-pretty text-ink">
					<span {...langAttrs("en")}>{entry.reading.definition}</span>
				</p>
				<blockquote className="border-s-[3px] border-line ps-3 text-ink-soft">
					<span {...langAttrs("de")}>
						<MarkedQuote
							quote={entry.reading.quote}
							marks={entry.reading.quoteMarks}
						/>
					</span>
				</blockquote>
				<NoteTags {...langAttrs("en")} className="mt-0 compact:mt-0">
					{entry.reading.tags.map((tag) => (
						<span key={tag}>{tag}</span>
					))}
				</NoteTags>
			</DensityScope>
		</article>
	);
}

/** Attestation Card — unfolds syntactic wiring (fusion crack, Satzklammer reorder, trigger). */
export function AttestationCardView({
	entry,
	onToSurface,
	onExpand,
}: {
	readonly entry: BridgeEntry;
	readonly onToSurface?: () => void;
	readonly onExpand?: () => void;
}) {
	const att = entry.attestation;
	const [cracked, setCracked] = useState(true);
	if (!att) return null;

	return (
		<article className={cn(surfaceBox, "relative grid gap-3 p-4 text-sm")}>
			{onExpand ? (
				<div className="absolute end-1.5 top-1.5">
					<CardCornerExpand onClick={onExpand} />
				</div>
			) : null}
			<header className={cn("grid gap-1", onExpand && "pe-7")}>
				<CardKindEyebrow>Attestation · Syntax</CardKindEyebrow>
				<div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
					<NoteTitle {...langAttrs("de")} className="text-base">
						{att.title}
					</NoteTitle>
					<span className="text-xs text-ink-muted">
						<bdi dir="auto">
							· {att.caption}{" "}
							<span className="text-ink-soft">
								{att.nextTitle}
							</span>
						</bdi>
					</span>
				</div>
			</header>

			{att.fusion ? (
				<div className="grid gap-2 rounded-lg border border-line bg-canvas p-3">
					<div className="flex items-center justify-between gap-2">
						<span
							{...langAttrs("en")}
							className="font-mono text-[0.68rem] text-ink-muted uppercase"
						>
							Fusion
						</span>
						<button
							type="button"
							aria-pressed={cracked}
							onClick={() => setCracked((prev) => !prev)}
							className="cursor-pointer rounded-md border border-line bg-paper px-2 py-0.5 text-xs text-link transition-colors hover:border-line-strong active:scale-[0.96]"
						>
							{cracked ? "Re-fuse" : "Crack fusion"}
						</button>
					</div>
					<div
						{...langAttrs("de")}
						className="flex flex-wrap items-center gap-1.5 text-base font-medium"
					>
						{cracked ? (
							<>
								<span className="rounded-md border border-link/40 bg-link/10 px-2 py-0.5 text-link">
									{att.fusion.parts[0]}
								</span>
								<span className="text-xs text-ink-faint">
									+
								</span>
								<span className="rounded-md border border-link/40 bg-link/10 px-2 py-0.5 text-link">
									{att.fusion.parts[1]}
								</span>
							</>
						) : (
							<span className="rounded-md border border-line bg-paper px-2 py-0.5 text-ink">
								{att.fusion.fused}
							</span>
						)}
						<span className="text-ink-soft">
							{att.surfaceTokens.slice(2).join(" ")}
						</span>
					</div>
					<p {...langAttrs("en")} className="text-xs text-ink-muted">
						{att.fusion.note}
					</p>
				</div>
			) : (
				<div className="grid gap-2 rounded-lg border border-line bg-canvas p-3">
					<div className="flex flex-wrap items-center gap-1.5 text-sm">
						{att.rawTokens.map((token, idx) => {
							const isPart = att.surfaceTokens.includes(token);
							return (
								<span
									key={`${idx}:${token}`}
									{...langAttrs("de")}
									className={cn(
										"rounded-md px-1.5 py-0.5",
										isPart
											? "border border-link/40 bg-link/10 font-medium text-link"
											: "text-ink-faint",
									)}
								>
									{token}
								</span>
							);
						})}
					</div>
					<div className="flex items-center gap-2 text-xs text-ink-muted">
						<span aria-hidden="true">↳</span>
						<span
							{...langAttrs("de")}
							className="font-medium text-ink"
						>
							{att.surfaceTokens.join(" ")}
						</span>
					</div>
				</div>
			)}

			{att.trigger ? (
				<div className="flex flex-wrap items-center gap-1.5 text-xs">
					<span
						{...langAttrs("de")}
						className="rounded border border-line bg-canvas px-1.5 py-0.5 font-medium text-ink"
					>
						{att.trigger.governor}
					</span>
					<span
						{...langAttrs("en")}
						className="font-mono text-[0.68rem] text-link"
					>
						──({att.trigger.relation})──▶
					</span>
					<span
						{...langAttrs("de")}
						className="rounded border border-line bg-canvas px-1.5 py-0.5 font-medium text-ink"
					>
						{att.trigger.target}
					</span>
				</div>
			) : null}

			{att.contrast ? (
				<div className="grid gap-1 rounded-lg border border-line bg-canvas/60 p-2.5 text-xs">
					{att.contrast.map((item) => (
						<div
							key={item.phrase}
							className="flex items-baseline justify-between gap-2"
						>
							<span
								{...langAttrs("de")}
								className={cn(
									item.current
										? "font-medium text-link"
										: "text-ink-soft",
								)}
							>
								{item.phrase}
							</span>
							<span
								{...langAttrs("en")}
								className="text-ink-muted"
							>
								{item.gloss}
							</span>
						</div>
					))}
				</div>
			) : null}

			{onToSurface ? (
				<footer className="flex items-center justify-end border-t border-line pt-2.5">
					<button
						type="button"
						onClick={onToSurface}
						className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-link transition-colors hover:bg-link/10 active:scale-[0.96]"
					>
						<span>Surface: {att.nextTitle}</span>
						<ChevronRight aria-hidden="true" className="size-3.5" />
					</button>
				</footer>
			) : null}
		</article>
	);
}

function genderTextClass(tone?: NoteTitleTone): string {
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
