import { cn, DensityScope, Ipa, NoteTags, NoteTitle } from "lego";
import { ChevronDown, ChevronUp, Maximize2 } from "lucide-react";
import type { ReactNode } from "react";
import { langAttrs } from "@/fixtures";
import { BloomCellCard } from "./bloom-cell";
import { EchoLoomCard } from "./echo-loom";
import type {
	CardKind,
	GrammarCase,
	HistoryMode,
	PortalApproach,
} from "./model";

export function FrontCard({
	grammarCase,
	kind,
	approach,
	history,
	onSelectFront,
	onExpand,
}: {
	readonly grammarCase: GrammarCase;
	readonly kind: CardKind;
	readonly approach: PortalApproach;
	readonly history: HistoryMode;
	readonly onSelectFront: (kind: CardKind) => void;
	readonly onExpand: (sheet: "bloom" | "echo" | "lemma") => void;
}) {
	if (kind === "reading") {
		return <CalmReadingCard grammarCase={grammarCase} />;
	}

	if (kind === "attestation" && grammarCase.attestation) {
		const att = grammarCase.attestation;
		return (
			<article className="grid gap-3 rounded-xl border border-line bg-paper p-4 text-sm text-ink shadow-[0_8px_24px_-12px_oklch(0%_0_0/0.5)]">
				<header className="grid gap-1">
					<span className="font-mono text-[0.62rem] font-bold tracking-[0.12em] text-ink-faint uppercase">
						Attestation · Clause
					</span>
					<NoteTitle {...langAttrs("de")} className="text-base">
						{att.title}
					</NoteTitle>
				</header>
				<div className="flex flex-wrap gap-1.5 rounded-lg border border-line bg-canvas p-2.5 text-xs">
					{att.rawTokens.map((token, idx) => (
						<span
							key={`${idx}:${token}`}
							{...langAttrs("de")}
							className="rounded border border-line bg-paper px-1.5 py-0.5 text-ink-soft"
						>
							{token}
						</span>
					))}
				</div>
				<p {...langAttrs("en")} className="text-xs text-ink-muted">
					{att.note}
				</p>
				<div className="flex justify-end">
					<button
						type="button"
						onClick={() => onSelectFront("surface")}
						className="cursor-pointer rounded-md px-2 py-1 text-xs font-medium text-link hover:bg-link/10 active:scale-[0.96]"
					>
						Surface: {att.surfaceLine} →
					</button>
				</div>
			</article>
		);
	}

	if (kind === "lemma") {
		return (
			<LemmaPortalCard
				grammarCase={grammarCase}
				onExpand={() => onExpand("lemma")}
			/>
		);
	}

	// Surface Card selected below Reading -> Grammar Portal!
	if (approach === "compare") {
		return (
			<div className="grid gap-3 rounded-xl border border-line bg-raised/35 p-3 shadow-[0_12px_32px_-12px_oklch(0%_0_0/0.5)] @min-[760px]/frame:grid-cols-2">
				<div className="grid content-start gap-2">
					<span
						{...langAttrs("en")}
						className="px-1 font-mono text-[0.65rem] font-bold tracking-[0.12em] text-ink-faint uppercase"
					>
						Bloom Cell
					</span>
					<BloomCellCard
						grammarCase={grammarCase}
						history={history}
						onToLemma={() => onSelectFront("lemma")}
						onExpand={() => onExpand("bloom")}
					/>
				</div>
				<div className="grid content-start gap-2">
					<span
						{...langAttrs("en")}
						className="px-1 font-mono text-[0.65rem] font-bold tracking-[0.12em] text-ink-faint uppercase"
					>
						Echo Loom
					</span>
					<EchoLoomCard
						grammarCase={grammarCase}
						history={history}
						onExpand={() => onExpand("echo")}
					/>
				</div>
			</div>
		);
	}

	if (approach === "bloom") {
		return (
			<BloomCellCard
				grammarCase={grammarCase}
				history={history}
				onToLemma={() => onSelectFront("lemma")}
				onExpand={() => onExpand("bloom")}
			/>
		);
	}

	return (
		<EchoLoomCard
			grammarCase={grammarCase}
			history={history}
			onExpand={() => onExpand("echo")}
		/>
	);
}

function CalmReadingCard({
	grammarCase,
}: {
	readonly grammarCase: GrammarCase;
}) {
	const { reading, genderTone } = grammarCase;
	return (
		<article className="rounded-xl border border-line bg-paper text-ink shadow-[0_8px_24px_-12px_oklch(0%_0_0/0.5)]">
			<DensityScope density="compact" className="grid gap-3 p-4 text-sm">
				<header className="grid gap-1">
					<div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
						<span aria-hidden="true" className="text-xl">
							{reading.emoji}
						</span>
						<NoteTitle
							tone={genderTone ?? "default"}
							{...langAttrs("de")}
							className="text-lg"
						>
							{reading.article ? (
								<span className="me-1 font-normal opacity-75">
									{reading.article}
								</span>
							) : null}
							{reading.title}
						</NoteTitle>
						<Ipa
							lang="de-fonipa"
							dir="ltr"
							transcription={reading.ipa}
						/>
					</div>
					<p className="text-ink-soft">
						<span {...langAttrs("en")}>{reading.gloss}</span>
					</p>
				</header>
				<p className="text-pretty">
					<span {...langAttrs("en")}>{reading.definition}</span>
				</p>
				<blockquote className="border-s-[3px] border-line ps-3 text-ink-soft">
					<span {...langAttrs("de")}>
						<MarkedQuote
							quote={reading.quote}
							marks={reading.quoteMarks}
						/>
					</span>
				</blockquote>
				<NoteTags {...langAttrs("en")} className="mt-0 compact:mt-0">
					{reading.tags.map((tag) => (
						<span key={tag}>{tag}</span>
					))}
				</NoteTags>
			</DensityScope>
		</article>
	);
}

export function LemmaPortalCard({
	grammarCase,
	onExpand,
}: {
	readonly grammarCase: GrammarCase;
	readonly onExpand?: () => void;
}) {
	const { lemma, genderTone } = grammarCase;
	return (
		<article className="relative grid gap-3 rounded-xl border border-line bg-paper p-4 text-sm text-ink shadow-[0_8px_24px_-12px_oklch(0%_0_0/0.5)]">
			{onExpand ? (
				<button
					type="button"
					title="Open as Sheet"
					aria-label="Open Lemma as Sheet"
					onClick={onExpand}
					className="absolute end-1.5 top-1.5 grid size-7 cursor-pointer place-items-center rounded-md text-ink-faint transition-colors hover:bg-canvas hover:text-ink active:scale-[0.96]"
				>
					<Maximize2 aria-hidden="true" className="size-3.5" />
				</button>
			) : null}
			<header className="grid gap-1 pe-7">
				<span className="font-mono text-[0.62rem] font-bold tracking-[0.12em] text-ink-faint uppercase">
					Lemma · Origin (0,0)
				</span>
				<NoteTitle
					tone={genderTone ?? "default"}
					{...langAttrs("de")}
					className="text-lg"
				>
					{lemma.title}
				</NoteTitle>
			</header>
			<div className="flex flex-wrap gap-1.5">
				{lemma.principalParts.map((part) => (
					<span
						key={part}
						{...langAttrs("de")}
						className="rounded-md border border-line bg-canvas px-2 py-0.5 text-xs font-medium text-ink"
					>
						{part}
					</span>
				))}
			</div>
			<p {...langAttrs("en")} className="text-xs text-ink-soft">
				{lemma.summary}
			</p>
			<div className="grid gap-1 border-t border-line pt-2.5">
				<span className="font-mono text-[0.62rem] text-ink-faint uppercase">
					Met forms
				</span>
				{lemma.metForms.map((item) => (
					<div
						key={`${item.form}:${item.role}`}
						className="flex items-baseline justify-between gap-2 text-xs"
					>
						<span
							{...langAttrs("de")}
							className="font-medium text-link"
						>
							{item.form}
						</span>
						<span className="text-ink-muted">
							{item.role} ·{" "}
							<span className="font-mono text-[0.65rem] text-ink-faint">
								{item.source}
							</span>
						</span>
					</div>
				))}
			</div>
		</article>
	);
}

export function PortalTail({
	grammarCase,
	kind,
	position,
	onClick,
}: {
	readonly grammarCase: GrammarCase;
	readonly kind: CardKind;
	readonly position: "above" | "below";
	readonly onClick: () => void;
}) {
	const Icon = position === "above" ? ChevronDown : ChevronUp;
	const summary =
		kind === "attestation"
			? {
					title: grammarCase.attestation?.title ?? grammarCase.label,
					caption: grammarCase.attestation?.caption ?? "",
					tag: "clause",
				}
			: kind === "surface"
				? {
						title: grammarCase.surface.title,
						caption: grammarCase.surface.caption,
						tag: grammarCase.surface.bloom.coordinate.split(
							" · ",
						)[0],
					}
				: kind === "lemma"
					? {
							title: grammarCase.lemma.title,
							caption: grammarCase.lemma.caption,
						}
					: {
							title: grammarCase.reading.title,
							caption: grammarCase.reading.gloss,
						};

	return (
		<button
			type="button"
			onClick={onClick}
			className={cn(
				"flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-line bg-paper px-3 py-1.5 text-start text-sm text-ink-soft shadow-[0_8px_24px_-12px_oklch(0%_0_0/0.5)] transition-colors hover:border-line-strong hover:text-ink active:scale-[0.99]",
				position === "above" ? "pb-3" : "pt-3",
			)}
		>
			<span className="flex min-w-0 items-baseline gap-1.5">
				{kind === "reading" ? (
					<span aria-hidden="true">{grammarCase.reading.emoji}</span>
				) : null}
				<span
					{...langAttrs("de")}
					className="shrink-0 font-medium text-ink"
				>
					{summary.title}
				</span>
				<bdi dir="auto" className="truncate text-xs text-ink-muted">
					· {summary.caption}
				</bdi>
			</span>
			<span className="flex shrink-0 items-center gap-1.5">
				{summary.tag ? (
					<span className="rounded border border-line bg-canvas px-1.5 py-0.5 font-mono text-[0.65rem] text-ink-muted">
						{summary.tag}
					</span>
				) : null}
				<Icon aria-hidden="true" className="size-3.5 text-ink-faint" />
			</span>
		</button>
	);
}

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
