import { cn, DensityScope, Ipa, NoteTags, NoteTitle } from "lego";
import {
	ChevronDown,
	ChevronRight,
	ChevronUp,
	FoldHorizontal,
	Maximize2,
	Scissors,
	UnfoldHorizontal,
} from "lucide-react";
import type { ReactNode } from "react";
import { langAttrs } from "@/fixtures";
import { crackTokenDisplay, telescopeCollapsedWords } from "./geometry";
import type { CardKind, ElasticCase } from "./model";

export function ElasticFrontCard({
	elasticCase,
	kind,
	showInlineClause,
	cracked,
	telescoped,
	hoveredSlot,
	onToggleCrack,
	onToggleTelescope,
	onHoverSlot,
	onSelectFront,
	onExpand,
}: {
	readonly elasticCase: ElasticCase;
	readonly kind: CardKind;
	readonly showInlineClause: boolean;
	readonly cracked: boolean;
	readonly telescoped: boolean;
	readonly hoveredSlot: string | null;
	readonly onToggleCrack: () => void;
	readonly onToggleTelescope: () => void;
	readonly onHoverSlot: (slot: string | null) => void;
	readonly onSelectFront: (kind: CardKind) => void;
	readonly onExpand?: () => void;
}) {
	switch (kind) {
		case "reading":
			return (
				<ElasticReadingCard
					elasticCase={elasticCase}
					onExpand={onExpand}
				/>
			);
		case "attestation":
			return (
				<ElasticAttestationCard
					elasticCase={elasticCase}
					showInlineClause={showInlineClause}
					cracked={cracked}
					telescoped={telescoped}
					hoveredSlot={hoveredSlot}
					onToggleCrack={onToggleCrack}
					onToggleTelescope={onToggleTelescope}
					onHoverSlot={onHoverSlot}
					onToSurface={() => onSelectFront("surface")}
					onExpand={onExpand}
				/>
			);
		case "surface":
			return (
				<ElasticSurfaceCard
					elasticCase={elasticCase}
					onToLemma={() => onSelectFront("lemma")}
				/>
			);
		case "lemma":
			return <ElasticLemmaCard elasticCase={elasticCase} />;
	}
}

function ElasticReadingCard({
	elasticCase,
	onExpand,
}: {
	readonly elasticCase: ElasticCase;
	readonly onExpand?: () => void;
}) {
	const { reading, genderTone } = elasticCase;
	return (
		<article className="relative rounded-xl border border-line bg-paper text-ink shadow-[0_8px_24px_-12px_oklch(0%_0_0/0.5)]">
			{onExpand ? (
				<button
					type="button"
					title="Open as Sheet"
					aria-label="Open as Sheet"
					onClick={onExpand}
					className="absolute end-1.5 top-1.5 grid size-7 cursor-pointer place-items-center rounded-md text-ink-faint transition-colors hover:bg-canvas hover:text-ink active:scale-[0.96]"
				>
					<Maximize2 aria-hidden="true" className="size-3.5" />
				</button>
			) : null}
			<DensityScope density="compact" className="grid gap-3 p-4 text-sm">
				<header className="grid gap-1 pe-7">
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

function ElasticAttestationCard({
	elasticCase,
	showInlineClause,
	cracked,
	telescoped,
	hoveredSlot,
	onToggleCrack,
	onToggleTelescope,
	onHoverSlot,
	onToSurface,
	onExpand,
}: {
	readonly elasticCase: ElasticCase;
	readonly showInlineClause: boolean;
	readonly cracked: boolean;
	readonly telescoped: boolean;
	readonly hoveredSlot: string | null;
	readonly onToggleCrack: () => void;
	readonly onToggleTelescope: () => void;
	readonly onHoverSlot: (slot: string | null) => void;
	readonly onToSurface: () => void;
	readonly onExpand?: () => void;
}) {
	const { attestation } = elasticCase;
	return (
		<article className="relative grid gap-3 rounded-xl border border-line bg-paper p-4 text-sm text-ink shadow-[0_8px_24px_-12px_oklch(0%_0_0/0.5)]">
			{onExpand ? (
				<button
					type="button"
					title="Open as Sheet"
					aria-label="Open as Sheet"
					onClick={onExpand}
					className="absolute end-1.5 top-1.5 grid size-7 cursor-pointer place-items-center rounded-md text-ink-faint transition-colors hover:bg-canvas hover:text-ink active:scale-[0.96]"
				>
					<Maximize2 aria-hidden="true" className="size-3.5" />
				</button>
			) : null}

			<header className="grid gap-1 pe-7">
				<span className="font-mono text-[0.62rem] font-bold tracking-[0.12em] text-ink-faint uppercase">
					Attestation · Elastic Syntax
				</span>
				<div className="flex flex-wrap items-baseline gap-x-2">
					<NoteTitle {...langAttrs("de")} className="text-base">
						{attestation.title}
					</NoteTitle>
					<span className="text-xs text-ink-muted">
						<bdi dir="auto">· {attestation.caption}</bdi>
					</span>
				</div>
			</header>

			<AttestationLevers
				elasticCase={elasticCase}
				cracked={cracked}
				telescoped={telescoped}
				onToggleCrack={onToggleCrack}
				onToggleTelescope={onToggleTelescope}
			/>

			{showInlineClause ? (
				<InlineClauseStrip
					elasticCase={elasticCase}
					cracked={cracked}
					telescoped={telescoped}
				/>
			) : null}

			<div className="grid gap-1.5">
				{attestation.roles.map((role) => {
					const active = hoveredSlot === role.slot;
					return (
						<button
							key={role.slot}
							type="button"
							onMouseEnter={() => onHoverSlot(role.slot)}
							onMouseLeave={() => onHoverSlot(null)}
							onFocus={() => onHoverSlot(role.slot)}
							onBlur={() => onHoverSlot(null)}
							onClick={() =>
								onHoverSlot(active ? null : role.slot)
							}
							className={cn(
								"flex w-full cursor-pointer items-baseline justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-start text-xs transition-colors",
								active
									? "border-link bg-link/12 text-ink"
									: "border-line bg-canvas/70 text-ink-soft hover:border-line-strong",
							)}
						>
							<span
								{...langAttrs("de")}
								className="font-medium text-ink"
							>
								{role.label}
							</span>
							<span
								{...langAttrs("en")}
								className="text-ink-muted"
							>
								{role.detail}
							</span>
						</button>
					);
				})}
			</div>

			{attestation.contrast ? (
				<div className="grid gap-1 rounded-lg border border-line bg-canvas/60 px-3 py-2 text-xs">
					{attestation.contrast.map((item) => (
						<div
							key={item.phrase}
							className="flex items-baseline justify-between gap-2"
						>
							<span
								{...langAttrs("de")}
								className={cn(
									item.current
										? "font-semibold text-link"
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

			<footer className="flex justify-end border-t border-line pt-2.5">
				<button
					type="button"
					onClick={onToSurface}
					className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-link transition-colors hover:bg-link/10 active:scale-[0.96]"
				>
					<span>Surface: {elasticCase.surface.title}</span>
					<ChevronRight aria-hidden="true" className="size-3.5" />
				</button>
			</footer>
		</article>
	);
}

function AttestationLevers({
	elasticCase,
	cracked,
	telescoped,
	onToggleCrack,
	onToggleTelescope,
}: {
	readonly elasticCase: ElasticCase;
	readonly cracked: boolean;
	readonly telescoped: boolean;
	readonly onToggleCrack: () => void;
	readonly onToggleTelescope: () => void;
}) {
	const { telescope, fusion } = elasticCase.attestation;
	if (!telescope && !fusion) return null;
	return (
		<div className="flex flex-wrap gap-2">
			{telescope ? (
				<button
					type="button"
					aria-pressed={telescoped}
					onClick={onToggleTelescope}
					className={cn(
						"inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors active:scale-[0.96]",
						telescoped
							? "border-link bg-link/15 text-link"
							: "border-line bg-canvas text-ink-soft hover:border-line-strong hover:text-ink",
					)}
				>
					{telescoped ? (
						<UnfoldHorizontal
							aria-hidden="true"
							className="size-3.5"
						/>
					) : (
						<FoldHorizontal
							aria-hidden="true"
							className="size-3.5"
						/>
					)}
					<span>
						{telescoped ? "Restore sentence" : "Telescope bracket"}
					</span>
				</button>
			) : null}
			{fusion ? (
				<button
					type="button"
					aria-pressed={cracked}
					onClick={onToggleCrack}
					className={cn(
						"inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors active:scale-[0.96]",
						cracked
							? "border-link bg-link/15 text-link"
							: "border-line bg-canvas text-ink-soft hover:border-line-strong hover:text-ink",
					)}
				>
					<Scissors aria-hidden="true" className="size-3.5" />
					<span>
						{cracked
							? `Re-fuse → ${fusion.fused}`
							: `Crack ${fusion.fused} → ${fusion.parts.join(" + ")}`}
					</span>
				</button>
			) : null}
		</div>
	);
}

function InlineClauseStrip({
	elasticCase,
	cracked,
	telescoped,
}: {
	readonly elasticCase: ElasticCase;
	readonly cracked: boolean;
	readonly telescoped: boolean;
}) {
	const { attestation } = elasticCase;
	const collapsedWords = attestation.telescope
		? telescopeCollapsedWords(attestation.telescope, telescoped)
		: [];
	return (
		<div className="grid gap-1.5 rounded-lg border border-line bg-canvas p-3">
			<div className="flex flex-wrap items-center gap-1.5 text-sm">
				{telescoped && collapsedWords.length > 0 ? (
					<>
						{collapsedWords.map((word, idx) => (
							<span
								key={`${idx}:${word}`}
								{...langAttrs("de")}
								className="rounded-md border border-link/50 bg-link/12 px-2 py-0.5 font-semibold text-link"
							>
								{word}
							</span>
						))}
						<span className="font-mono text-[0.68rem] text-ink-faint">
							← base order
						</span>
					</>
				) : attestation.fusion ? (
					<>
						{crackTokenDisplay(attestation.fusion, cracked).map(
							(piece, idx) => (
								<span
									key={`${idx}:${piece}`}
									{...langAttrs("de")}
									className={cn(
										"rounded-md border px-2 py-0.5 font-medium",
										cracked
											? "border-link/50 bg-link/12 text-link"
											: "border-line bg-paper text-ink",
									)}
								>
									{piece}
								</span>
							),
						)}
						<span className="text-xs text-ink-muted">
							→{" "}
							<span {...langAttrs("de")} className="text-ink">
								{attestation.surfaceLine}
							</span>
						</span>
					</>
				) : (
					<span {...langAttrs("de")} className="text-ink-soft">
						{elasticCase.reading.quote}
					</span>
				)}
			</div>
			{attestation.arcs.map((arc) => (
				<p
					key={arc.id}
					{...langAttrs("en")}
					className="text-xs text-ink-muted"
				>
					<span className="me-1.5 font-mono text-link">
						{arc.label}:
					</span>
					{arc.roleText}
				</p>
			))}
		</div>
	);
}

function ElasticSurfaceCard({
	elasticCase,
	onToLemma,
}: {
	readonly elasticCase: ElasticCase;
	readonly onToLemma: () => void;
}) {
	const { surface } = elasticCase;
	return (
		<article className="grid gap-3 rounded-xl border border-line bg-paper p-4 text-sm text-ink shadow-[0_8px_24px_-12px_oklch(0%_0_0/0.5)]">
			<header className="flex flex-wrap items-baseline justify-between gap-2">
				<div className="grid gap-0.5">
					<span className="font-mono text-[0.62rem] font-bold tracking-[0.12em] text-ink-faint uppercase">
						Surface · Morphemes
					</span>
					<div className="flex items-baseline gap-2">
						<NoteTitle
							tone={elasticCase.genderTone ?? "default"}
							{...langAttrs("de")}
							className="text-base"
						>
							{surface.title}
						</NoteTitle>
						<span className="text-xs text-ink-muted">
							· {surface.caption} {surface.nextTitle}
						</span>
					</div>
				</div>
				<span className="rounded-full border border-line bg-canvas px-2 py-0.5 font-mono text-[0.65rem] text-link">
					{surface.ruleChip}
				</span>
			</header>

			<div className="flex flex-wrap items-end gap-1.5 rounded-lg border border-line bg-canvas p-3">
				{surface.morphemes.map((part, idx) => (
					<span
						key={`${idx}:${part.text}`}
						className="inline-flex flex-col items-center gap-0.5"
					>
						<span
							{...langAttrs("de")}
							className={cn(
								"rounded px-2 py-0.5 text-base",
								part.zero
									? "border border-dotted border-line-strong font-mono text-ink-muted"
									: part.accent
										? "border border-link/45 bg-link/12 font-semibold text-link"
										: "font-medium text-ink",
							)}
						>
							{part.text}
						</span>
						{part.tag ? (
							<span className="font-mono text-[0.58rem] text-ink-faint">
								{part.tag}
							</span>
						) : null}
					</span>
				))}
			</div>

			<p {...langAttrs("en")} className="text-xs text-ink-muted">
				{surface.note}
			</p>

			<footer className="flex justify-end border-t border-line pt-2.5">
				<button
					type="button"
					onClick={onToLemma}
					className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-link transition-colors hover:bg-link/10 active:scale-[0.96]"
				>
					<span>Lemma: {elasticCase.lemma.title}</span>
					<ChevronRight aria-hidden="true" className="size-3.5" />
				</button>
			</footer>
		</article>
	);
}

function ElasticLemmaCard({
	elasticCase,
}: {
	readonly elasticCase: ElasticCase;
}) {
	return (
		<article className="grid gap-3 rounded-xl border border-line bg-paper p-4 text-sm text-ink shadow-[0_8px_24px_-12px_oklch(0%_0_0/0.5)]">
			<header className="grid gap-0.5">
				<span className="font-mono text-[0.62rem] font-bold tracking-[0.12em] text-ink-faint uppercase">
					Lemma
				</span>
				<NoteTitle
					tone={elasticCase.genderTone ?? "default"}
					{...langAttrs("de")}
					className="text-lg"
				>
					{elasticCase.lemma.title}
				</NoteTitle>
			</header>
			<div className="flex flex-wrap gap-1.5">
				{elasticCase.lemma.principalParts.map((part) => (
					<span
						key={part}
						{...langAttrs("de")}
						className="rounded-md border border-line bg-canvas px-2 py-0.5 text-xs font-medium text-ink"
					>
						{part}
					</span>
				))}
			</div>
			<p {...langAttrs("en")} className="text-xs text-ink-muted">
				{elasticCase.lemma.summary}
			</p>
		</article>
	);
}

export function ElasticTail({
	elasticCase,
	kind,
	position,
	onClick,
}: {
	readonly elasticCase: ElasticCase;
	readonly kind: CardKind;
	readonly position: "above" | "below";
	readonly onClick: () => void;
}) {
	const Icon = position === "above" ? ChevronDown : ChevronUp;
	const info =
		kind === "attestation"
			? {
					title: elasticCase.attestation.title,
					caption: elasticCase.attestation.caption,
					badge: elasticCase.attestation.telescope
						? "bracket"
						: elasticCase.attestation.fusion
							? "fusion"
							: "trigger",
				}
			: kind === "surface"
				? {
						title: elasticCase.surface.title,
						caption: elasticCase.surface.caption,
						badge: elasticCase.surface.ruleChip,
					}
				: kind === "lemma"
					? {
							title: elasticCase.lemma.title,
							caption: elasticCase.lemma.caption,
						}
					: {
							title: elasticCase.reading.title,
							caption: elasticCase.reading.gloss,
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
					<span aria-hidden="true">{elasticCase.reading.emoji}</span>
				) : null}
				<span
					{...langAttrs("de")}
					className="shrink-0 font-medium text-ink"
				>
					{info.title}
				</span>
				<bdi dir="auto" className="truncate text-xs text-ink-muted">
					· {info.caption}
				</bdi>
			</span>
			<span className="flex shrink-0 items-center gap-1.5">
				{info.badge ? (
					<span className="rounded border border-line bg-canvas px-1.5 py-0.5 font-mono text-[0.65rem] text-ink-muted">
						{info.badge}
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
