import type { ContextDifficulty } from "dumgen";
import type * as Dumrel from "dumrel/types";
import { BookOpenIcon, CheckIcon, CopyIcon } from "lucide-react";
import { Fragment, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import {
	type GlossState,
	useRangePlacement,
} from "@/views/selection-gloss-popovers";

const CONTEXT_FALLBACK_SIZE = { width: 380, height: 156 } as const;
const METER_SLOTS = [1, 2, 3, 4, 5, 6] as const;

const RU_DIFFICULTY_LABELS: Readonly<Record<ContextDifficulty, string>> = {
	Trivial: "Элементарно",
	Easy: "Легко",
	Medium: "Средне",
	Challenging: "Сложно",
	Formidable: "Очень сложно",
	Legendary: "Легендарно",
};

const DIFFICULTY_RANK: Readonly<Record<ContextDifficulty, number>> = {
	Trivial: 1,
	Easy: 2,
	Medium: 3,
	Challenging: 4,
	Formidable: 5,
	Legendary: 6,
};

const EMPTY_CONTEXT_SHRUGS: Readonly<
	Record<Dumrel.TranslationLanguage, readonly [string, ...string[]]>
> = {
	en: [
		"The catalogue comes up empty — plain prose, taken completely at face value.",
		"Nothing tucked behind the curtain. Just words doing honest, literal work.",
		"Your inner archive flips three blank index cards and shrugs. Strictly surface level.",
		"No hidden treaty, no secret joke, no local folklore. Just an ordinary sentence.",
		"All quiet in the reference stacks — what it says is all it means.",
		"A thorough sweep of the trivia vault yields nothing. Sometimes a line is just a line.",
	],
	ru: [
		"В каталоге пусто — обычный текст, без двойного дна и скрытых намёков.",
		"За кулисами никого нет. Просто слова, которые значат ровно то, что значат.",
		"Внутренний архив перелистывает три пустые карточки и пожимает плечами — здесь всё буквально.",
		"Ни тайного подтекста, ни исторической байки, ни локальной шутки. Самая обычная фраза.",
		"В справочном отделе тишина — на этот раз никакого подвоха.",
		"Ревизия памяти ничего не нашла. Иногда предложение — это просто предложение.",
	],
};

function encyclopediaEyebrow(language: Dumrel.TranslationLanguage): string {
	return language === "ru" ? "Энциклопедия" : "Encyclopedia";
}

function encyclopediaLoadingLabel(
	language: Dumrel.TranslationLanguage,
): string {
	return language === "ru" ? "[Поиск…]" : "[Checking…]";
}

function encyclopediaCheckLabel(
	language: Dumrel.TranslationLanguage,
	difficulty: ContextDifficulty,
): string {
	return language === "ru"
		? `[${RU_DIFFICULTY_LABELS[difficulty]}: Успех]`
		: `[${difficulty}: Success]`;
}

function encyclopediaFailureLabel(
	language: Dumrel.TranslationLanguage,
): string {
	return language === "ru" ? "[Элементарно: Провал]" : "[Trivial: Failure]";
}

/** Deterministic shrug pick per selected span so repeats stay stable while different lines stay fresh. */
function emptyContextNoteFor(
	language: Dumrel.TranslationLanguage,
	seed: string,
): string {
	const pool = EMPTY_CONTEXT_SHRUGS[language];
	let hash = 0;
	for (let index = 0; index < seed.length; index += 1) {
		hash = (hash * 31 + seed.charCodeAt(index)) >>> 0;
	}
	return pool[hash % pool.length] ?? pool[0];
}

function difficultyTagClass(difficulty: ContextDifficulty): string {
	switch (difficulty) {
		case "Legendary":
			return "rounded px-1.5 py-0.5 bg-[var(--encyclopedia-rare-surface)] font-medium text-[var(--encyclopedia-rare)]";
		case "Formidable":
			return "font-medium text-[var(--encyclopedia-rare)]";
		case "Challenging":
			return "text-[var(--encyclopedia-accent)]";
		case "Medium":
			return "text-ink-soft";
		case "Trivial":
		case "Easy":
			return "text-ink-muted";
	}
}

function meterFillClass(difficulty: ContextDifficulty): string {
	switch (difficulty) {
		case "Legendary":
		case "Formidable":
			return "bg-[var(--encyclopedia-rare)]";
		case "Challenging":
			return "bg-[var(--encyclopedia-accent)]";
		case "Medium":
			return "bg-[var(--encyclopedia-accent)]/75";
		case "Easy":
			return "bg-ink-soft/75";
		case "Trivial":
			return "bg-ink-muted/70";
	}
}

function popoverChromeFor(
	isNothing: boolean,
	difficulty: ContextDifficulty | undefined,
): {
	readonly borderClass: string;
	readonly ruleClass: string;
	readonly shadowClass: string;
} {
	if (isNothing) {
		return {
			borderClass: "border-[var(--border-card-rest)]",
			ruleClass: "border-ink-faint/45",
			shadowClass: "shadow-[var(--shadow-gloss)]",
		};
	}
	if (difficulty === "Legendary") {
		return {
			borderClass: "border-[var(--encyclopedia-rare-border)]",
			ruleClass: "border-[var(--encyclopedia-rare)]",
			shadowClass: "shadow-[var(--shadow-gloss-rare)]",
		};
	}
	if (difficulty === "Formidable") {
		return {
			borderClass: "border-[var(--encyclopedia-rare-border)]",
			ruleClass: "border-[var(--encyclopedia-accent)]",
			shadowClass: "shadow-[var(--shadow-gloss)]",
		};
	}
	return {
		borderClass: "border-[var(--encyclopedia-border)]",
		ruleClass: "border-[var(--encyclopedia-accent)]",
		shadowClass: "shadow-[var(--shadow-gloss)]",
	};
}

/**
 * Renders single-asterisk `*italic*` emphasis spans emitted by Encyclopedia
 * into semantic `<em>` elements without arbitrary HTML parsing.
 */
function renderEncyclopediaText(text: string): ReactNode {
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

/** Quiet six-tick depth signal beside the check label (`1/6` Trivial → `6/6` Legendary). */
function ContextDifficultyMeter({
	lit,
	fillClass,
	pulse = false,
}: {
	readonly lit: number;
	readonly fillClass: string;
	readonly pulse?: boolean;
}) {
	return (
		<span
			aria-hidden="true"
			data-slot="selection-context-meter"
			data-level={lit}
			className={`inline-flex items-center gap-[2px] ${
				pulse ? "motion-safe:animate-pulse" : ""
			}`}
		>
			{METER_SLOTS.map((slot) => (
				<span
					key={slot}
					className={`h-[7px] w-[2px] rounded-full transition-colors duration-200 ${
						slot <= lit ? fillClass : "bg-ink/[0.12]"
					}`}
				/>
			))}
		</span>
	);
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
								? "bg-[var(--encyclopedia-surface)] font-semibold text-[var(--encyclopedia-accent)]"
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
				copied ? "text-gender-neuter" : "text-ink-faint"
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

function ContextCheckTag({
	context,
	activeLanguage,
}: {
	readonly context: Extract<GlossState, { readonly kind: "Context" }>;
	readonly activeLanguage: Dumrel.TranslationLanguage;
}) {
	if (context.status === "Loading") {
		return (
			<span className="inline-flex items-center gap-1.5">
				<ContextDifficultyMeter
					lit={3}
					fillClass="bg-ink-faint/40"
					pulse
				/>
				<span
					aria-hidden="true"
					className="font-mono text-[0.6875rem] leading-none text-ink-muted/75 tabular-nums motion-safe:animate-pulse"
				>
					{encyclopediaLoadingLabel(activeLanguage)}
				</span>
			</span>
		);
	}
	if (context.status !== "Provided") return null;
	if (context.entry.kind === "Nothing") {
		return (
			<span className="inline-flex items-center gap-1.5">
				<ContextDifficultyMeter
					lit={1}
					fillClass="bg-[var(--encyclopedia-failure)]/80"
				/>
				<span
					data-slot="selection-context-check"
					data-outcome="Nothing"
					className="font-mono text-[0.6875rem] leading-none tracking-[-0.01em] tabular-nums text-[var(--encyclopedia-failure)]"
				>
					{encyclopediaFailureLabel(activeLanguage)}
				</span>
			</span>
		);
	}
	const { difficulty } = context.entry;
	return (
		<span className="inline-flex items-center gap-1.5">
			<ContextDifficultyMeter
				lit={DIFFICULTY_RANK[difficulty]}
				fillClass={meterFillClass(difficulty)}
			/>
			<span
				data-slot="selection-context-check"
				data-outcome="Context"
				data-difficulty={difficulty}
				className={`font-mono text-[0.6875rem] leading-none tracking-[-0.01em] tabular-nums ${difficultyTagClass(difficulty)}`}
			>
				{encyclopediaCheckLabel(activeLanguage, difficulty)}
			</span>
		</span>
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
		const fallbackNote = emptyContextNoteFor(
			activeLanguage,
			context.selection.selectedText,
		);
		return (
			<p
				lang={activeLanguage}
				data-slot="selection-context-empty"
				className="encyclopedia-beat mt-2 text-[0.875rem] leading-[1.52] font-[420] text-pretty text-ink-soft"
			>
				{renderEncyclopediaText(context.entry.note ?? fallbackNote)}
			</p>
		);
	}
	const paragraphs = splitContextParagraphs(context.entry.body);
	const asideArrowClass =
		context.entry.difficulty === "Legendary"
			? "text-[var(--encyclopedia-rare)]"
			: "text-[var(--encyclopedia-accent)]";
	return (
		<div
			lang={activeLanguage}
			className="mt-2 max-h-[min(22rem,46svh)] overflow-y-auto overscroll-contain pe-0.5"
		>
			<h3
				data-slot="selection-context-subject"
				className="encyclopedia-beat text-[0.9375rem] leading-snug font-semibold tracking-[-0.015em] text-balance text-ink"
			>
				{context.entry.subject}
			</h3>
			<div
				data-slot="selection-context-body"
				className="encyclopedia-beat encyclopedia-beat-2 mt-2 space-y-2.5 text-[0.875rem] leading-[1.55] font-[420] text-pretty text-ink/[0.92]"
			>
				{paragraphs.map((paragraph, index) => (
					<p key={`${index}-${paragraph.slice(0, 24)}`}>
						{renderEncyclopediaText(paragraph)}
					</p>
				))}
			</div>
			{context.entry.aside ? (
				<p
					data-slot="selection-context-aside"
					className="encyclopedia-beat encyclopedia-beat-3 mt-3 flex items-baseline gap-1.5 border-t border-hairline pt-2.5 text-[0.8125rem] leading-[1.5] text-pretty text-ink-soft"
				>
					<span
						aria-hidden="true"
						className={`shrink-0 font-mono text-[0.75rem] ${asideArrowClass}`}
					>
						↳
					</span>
					<span>{renderEncyclopediaText(context.entry.aside)}</span>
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
 * Anchored Encyclopedia-inspired contextual popover: Intellect cerulean
 * left rule (elevated to archival gold on rare `Formidable`/`Legendary` checks),
 * six-tick depth signal + skill-check eyebrow (`ENCYCLOPEDIA [Difficulty: Success]`,
 * or `[Trivial: Failure]` with a dry shrug when no hidden context exists),
 * staggered multi-beat prose with inline `*italic*` cadence, optional marginalia
 * aside, and an on-demand language toggle when multiple translation languages
 * are enabled.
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
	const difficulty =
		context.status === "Provided" && context.entry.kind === "Context"
			? context.entry.difficulty
			: undefined;
	const hasCopyableEntry = difficulty !== undefined;
	const placement = useRangePlacement({
		range: context.selection.range,
		ranges: context.selection.highlightRanges,
		dir: context.selection.dir,
		popoverRef,
		reader,
		fallbackSize: CONTEXT_FALLBACK_SIZE,
		measureKey: context,
	});
	const { borderClass, ruleClass, shadowClass } = popoverChromeFor(
		isNothing,
		difficulty,
	);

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
			data-difficulty={difficulty}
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
			className={`fixed z-50 rounded-xl border bg-popover py-3 ps-3.5 pe-3 text-ink ${shadowClass} ${borderClass} ${
				isNothing
					? "w-[min(23rem,calc(100vw-1.5rem))]"
					: "w-[min(27rem,calc(100vw-1.5rem))]"
			}`}
		>
			{placement ? (
				<span
					aria-hidden="true"
					style={{ left: `${placement.caretLeft}px` }}
					className={`pointer-events-none absolute size-[9px] rounded-tl-[2px] border-s border-t bg-popover ${borderClass} ${
						placement.placement === "above"
							? "-bottom-[5px] rotate-[225deg]"
							: "-top-[5px] rotate-45"
					}`}
				/>
			) : null}

			<div className={`border-s-2 ps-3 ${ruleClass}`}>
				<div className="flex flex-wrap items-center gap-x-2 gap-y-1">
					<span className="inline-flex items-center gap-1.5 text-[0.6875rem] leading-none font-semibold tracking-[0.11em] uppercase text-[var(--encyclopedia-accent)]">
						<BookOpenIcon
							aria-hidden="true"
							className="size-3 shrink-0 stroke-[2]"
						/>
						<span>{encyclopediaEyebrow(activeLanguage)}</span>
					</span>
					<ContextCheckTag
						context={context}
						activeLanguage={activeLanguage}
					/>

					<div className="ms-auto flex items-center gap-1">
						{!isNothing ? (
							<ContextLanguageSwitcher
								availableLanguages={availableLanguages}
								activeLanguage={activeLanguage}
								onSelectLanguage={onSelectLanguage}
							/>
						) : null}

						{hasCopyableEntry ? (
							<ContextCopyButton
								copied={copied}
								onCopy={onCopy}
							/>
						) : null}
					</div>
				</div>

				<ContextPopoverBody
					context={context}
					activeLanguage={activeLanguage}
					onOpenGuide={onOpenGuide}
					onAskCulturalContext={onAskCulturalContext}
				/>
			</div>
		</div>,
		document.body,
	);
}
