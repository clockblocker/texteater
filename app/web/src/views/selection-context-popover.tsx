import type * as Dumrel from "dumrel/types";
import { BookOpenIcon, CheckIcon, CopyIcon } from "lucide-react";
import { Fragment, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import {
	type GlossState,
	useRangePlacement,
} from "@/views/selection-gloss-popovers";

const CONTEXT_FALLBACK_SIZE = { width: 380, height: 156 } as const;

function contextEyebrow(language: Dumrel.TranslationLanguage): string {
	return language === "ru" ? "Контекст" : "Context";
}

function emptyContextCopy(language: Dumrel.TranslationLanguage): string {
	return language === "ru"
		? "Для этого фрагмента нет дополнительного культурного или исторического контекста."
		: "No additional historical or cultural context for this passage.";
}

/**
 * Renders single-asterisk `*italic*` emphasis spans into semantic `<em>`
 * elements without arbitrary HTML parsing.
 */
function renderContextText(text: string): ReactNode {
	const parts: ReactNode[] = [];
	const pattern = /\*([^*\n]+)\*/g;
	let cursor = 0;
	let match: RegExpExecArray | null = pattern.exec(text);
	while (match !== null) {
		const start = match.index;
		if (start > cursor) {
			parts.push(
				<Fragment key={`t-${cursor}`}>
					{text.slice(cursor, start)}
				</Fragment>,
			);
		}
		parts.push(
			<em key={`e-${start}`} className="italic text-ink">
				{match[1]}
			</em>,
		);
		cursor = start + match[0].length;
		match = pattern.exec(text);
	}
	if (cursor < text.length) {
		parts.push(
			<Fragment key={`t-${cursor}`}>{text.slice(cursor)}</Fragment>,
		);
	}
	return parts.length > 0 ? parts : text;
}

function splitContextParagraphs(body: string): readonly string[] {
	return body
		.split(/\n{2,}|\n+/)
		.map((part) => part.trim())
		.filter((part) => part.length > 0);
}

function ContextLanguageSwitcher({
	availableLanguages,
	activeLanguage,
	onSelectLanguage,
}: {
	readonly availableLanguages: readonly Dumrel.TranslationLanguage[];
	readonly activeLanguage: Dumrel.TranslationLanguage;
	readonly onSelectLanguage: (language: Dumrel.TranslationLanguage) => void;
}) {
	if (availableLanguages.length <= 1) return null;
	return (
		<fieldset
			aria-label="Context language"
			className="m-0 inline-flex items-center rounded-lg border-0 bg-ink/[0.04] p-0.5"
		>
			{availableLanguages.map((language) => {
				const isActive = language === activeLanguage;
				return (
					<button
						key={language}
						type="button"
						data-slot="selection-context-lang"
						data-language={language}
						aria-pressed={isActive}
						onClick={() => onSelectLanguage(language)}
						className={`cursor-pointer rounded-[6px] px-1.5 py-0.5 font-mono text-[0.625rem] leading-none uppercase transition-[color,background-color] duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-link/60 ${
							isActive
								? "bg-raised font-medium text-ink"
								: "text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
						}`}
					>
						{language}
					</button>
				);
			})}
		</fieldset>
	);
}

function ContextCopyButton({
	copied,
	onCopy,
}: {
	readonly copied: boolean;
	readonly onCopy: () => void;
}) {
	const iconTransition =
		"absolute inset-0 transition-[opacity,transform,filter] duration-200 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none";
	return (
		<button
			type="button"
			data-slot="selection-context-copy"
			onClick={onCopy}
			aria-label={copied ? "Copied" : "Copy context"}
			title={copied ? "Copied" : "Copy context"}
			className={`relative grid size-6 shrink-0 cursor-pointer place-items-center rounded-md transition-[color,background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] after:absolute after:-inset-2 after:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 active:scale-[0.96] motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:hover:bg-raised [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink ${
				copied ? "text-accent-emerald" : "text-ink-faint"
			}`}
		>
			<span
				aria-hidden="true"
				className="relative size-3.5 [&_svg]:size-3.5 [&_svg]:stroke-[1.65]"
			>
				<CopyIcon
					className={`${iconTransition} ${
						copied
							? "scale-[0.25] opacity-0 blur-[4px]"
							: "scale-100 opacity-100 blur-0"
					}`}
				/>
				<CheckIcon
					className={`${iconTransition} ${
						copied
							? "scale-100 opacity-100 blur-0"
							: "scale-[0.25] opacity-0 blur-[4px]"
					}`}
				/>
			</span>
		</button>
	);
}

function ContextPopoverBody({
	context,
	activeLanguage,
	onOpenGuide,
	onAskCulturalContext,
}: {
	readonly context: Extract<GlossState, { readonly kind: "Context" }>;
	readonly activeLanguage: Dumrel.TranslationLanguage;
	readonly onOpenGuide?: (guideId: string) => void;
	readonly onAskCulturalContext?: () => void;
}) {
	if (context.status === "Loading") {
		return (
			<div className="mt-2.5 flex flex-col gap-3 py-0.5">
				<span className="bone-sheen block h-3.5 w-[56%] rounded bg-skeleton" />
				<div className="flex flex-col gap-1.5">
					<span className="bone-sheen block h-2.5 w-[96%] rounded bg-skeleton" />
					<span className="bone-sheen block h-2.5 w-[82%] rounded bg-skeleton" />
				</div>
				<div className="flex flex-col gap-1.5">
					<span className="bone-sheen block h-2.5 w-[92%] rounded bg-skeleton" />
					<span className="bone-sheen block h-2.5 w-[68%] rounded bg-skeleton" />
				</div>
			</div>
		);
	}
	if (context.status === "Error") {
		return (
			<p className="mt-2 text-xs leading-snug text-destructive">
				{context.message}
			</p>
		);
	}
	if (context.entry.kind === "Nothing") {
		return (
			<p
				lang={activeLanguage}
				data-slot="selection-context-empty"
				className="context-beat mt-2 text-[0.875rem] leading-[1.52] font-[420] text-pretty text-ink-muted"
			>
				{emptyContextCopy(activeLanguage)}
			</p>
		);
	}
	const paragraphs = splitContextParagraphs(context.entry.body);
	return (
		<div
			lang={activeLanguage}
			className="mt-2 max-h-[min(22rem,46svh)] overflow-y-auto overscroll-contain pe-0.5"
		>
			<h3
				data-slot="selection-context-subject"
				className="context-beat font-serif text-[1rem] leading-snug font-semibold tracking-[-0.015em] text-balance text-ink"
			>
				{context.entry.subject}
			</h3>
			<div
				data-slot="selection-context-body"
				className="context-beat context-beat-2 mt-2 space-y-2.5 text-[0.875rem] leading-[1.55] font-[420] text-pretty text-ink/[0.92]"
			>
				{paragraphs.map((paragraph, index) => (
					<p key={`${index}-${paragraph.slice(0, 24)}`}>
						{renderContextText(paragraph)}
					</p>
				))}
			</div>
			{context.entry.aside ? (
				<p
					data-slot="selection-context-aside"
					className="context-beat context-beat-3 mt-3 flex items-baseline gap-1.5 border-t border-hairline pt-2.5 text-[0.8125rem] leading-[1.5] text-pretty text-ink-muted"
				>
					<span
						aria-hidden="true"
						className="shrink-0 font-mono text-[0.75rem] text-ink-muted"
					>
						↳
					</span>
					<span>{renderContextText(context.entry.aside)}</span>
				</p>
			) : null}
			{context.entry.guideId
				? (() => {
						const guideId = context.entry.guideId;
						return (
							<div
								data-slot="selection-context-guide-actions"
								className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-2.5"
							>
								{onOpenGuide ? (
									<button
										type="button"
										onClick={() => onOpenGuide(guideId)}
										className="cursor-pointer text-xs font-medium text-ink underline decoration-border underline-offset-2 hover:decoration-ink"
									>
										{activeLanguage === "ru"
											? "Открыть полный гайд →"
											: "Open full guide →"}
									</button>
								) : null}
								{onAskCulturalContext ? (
									<button
										type="button"
										onClick={onAskCulturalContext}
										className="cursor-pointer text-xs text-ink-faint transition-colors hover:text-ink"
									>
										{activeLanguage === "ru"
											? "Спросить культурный контекст"
											: "Check cultural context instead"}
									</button>
								) : null}
							</div>
						);
					})()
				: null}
		</div>
	);
}

/**
 * Anchored editorial marginalia popover for historical and cultural passage
 * context: neutral eyebrow, crisp serif subject heading, multi-beat prose with
 * inline `*italic*` emphasis, quiet marginal aside, and on-demand language
 * toggle when multiple translation languages are enabled.
 */
export function AnchoredContextPopover({
	context,
	popoverRef,
	reader,
	availableLanguages,
	copied,
	onCopy,
	onSelectLanguage,
	onOpenGuide,
	onAskCulturalContext,
}: {
	readonly context: Extract<GlossState, { readonly kind: "Context" }>;
	readonly popoverRef: RefObject<HTMLDivElement | null>;
	readonly reader: RefObject<HTMLElement | null>;
	readonly availableLanguages: readonly Dumrel.TranslationLanguage[];
	readonly copied: boolean;
	readonly onCopy: () => void;
	readonly onSelectLanguage: (language: Dumrel.TranslationLanguage) => void;
	readonly onOpenGuide?: (guideId: string) => void;
	readonly onAskCulturalContext?: () => void;
}) {
	const activeLanguage =
		context.status === "Provided"
			? context.entry.language
			: context.language;
	const isNothing =
		context.status === "Provided" && context.entry.kind === "Nothing";
	const hasCopyableEntry =
		context.status === "Provided" && context.entry.kind === "Context";
	const placement = useRangePlacement({
		range: context.selection.range,
		ranges: context.selection.highlightRanges,
		dir: context.selection.dir,
		popoverRef,
		reader,
		fallbackSize: CONTEXT_FALLBACK_SIZE,
		measureKey: context,
	});

	return createPortal(
		<div
			ref={popoverRef}
			role={context.status === "Error" ? "alert" : "status"}
			aria-live="polite"
			aria-busy={context.status === "Loading" || undefined}
			data-slot="selection-context"
			data-state={context.status}
			data-outcome={
				context.status === "Provided" ? context.entry.kind : undefined
			}
			data-placement={placement?.placement ?? "below"}
			style={
				placement
					? {
							left: `${placement.left}px`,
							top: `${placement.top}px`,
						}
					: {
							left: "-9999px",
							top: "-9999px",
							visibility: "hidden",
						}
			}
			className={`fixed z-50 rounded-xl border border-[var(--border-card-rest)] bg-popover px-3.5 py-3 text-ink shadow-[var(--shadow-popover)] ${
				isNothing
					? "w-[min(23rem,calc(100vw-1.5rem))]"
					: "w-[min(27rem,calc(100vw-1.5rem))]"
			}`}
		>
			{placement ? (
				<span
					aria-hidden="true"
					style={{ left: `${placement.caretLeft}px` }}
					className={`pointer-events-none absolute size-[9px] rounded-tl-[2px] border-s border-t border-[var(--border-card-rest)] bg-popover ${
						placement.placement === "above"
							? "-bottom-[5px] rotate-[225deg]"
							: "-top-[5px] rotate-45"
					}`}
				/>
			) : null}

			<div className="flex flex-wrap items-center gap-x-2 gap-y-1">
				<span className="inline-flex items-center gap-1.5 text-[0.6875rem] leading-none font-medium tracking-[0.06em] uppercase text-ink-muted">
					<BookOpenIcon
						aria-hidden="true"
						className="size-3 shrink-0 stroke-[1.75] text-ink-muted"
					/>
					<span>{contextEyebrow(activeLanguage)}</span>
				</span>

				<div className="ms-auto flex items-center gap-1">
					{!isNothing ? (
						<ContextLanguageSwitcher
							availableLanguages={availableLanguages}
							activeLanguage={activeLanguage}
							onSelectLanguage={onSelectLanguage}
						/>
					) : null}

					{hasCopyableEntry ? (
						<ContextCopyButton copied={copied} onCopy={onCopy} />
					) : null}
				</div>
			</div>

			<ContextPopoverBody
				context={context}
				activeLanguage={activeLanguage}
				onOpenGuide={onOpenGuide}
				onAskCulturalContext={onAskCulturalContext}
			/>
		</div>,
		document.body,
	);
}
