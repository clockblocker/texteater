import type { ContextDifficulty } from "dumgen";
import type * as Dumrel from "dumrel/types";
import { IconSwap, NoteTranslationList, NoteTranslationRow } from "lego";
import { BookOpenIcon, CheckIcon, CopyIcon, LanguagesIcon } from "lucide-react";
import { type RefObject, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
	type CapturedSelection,
	type GlossPlacement,
	measureSelectionPlacement,
	SELECTION_ACTION_GAP_PX,
} from "@/views/selection-gloss-geometry";

export type TranslationEntry = {
	readonly language: Dumrel.TranslationLanguage;
	readonly translation: string;
};

export type ContextEntry =
	| {
			readonly kind: "Context";
			readonly language: Dumrel.TranslationLanguage;
			readonly difficulty: ContextDifficulty;
			readonly subject: string;
			readonly body: string;
			readonly aside?: string;
			/** Set when Tier-1 Authored Guide matching short-circuited in 0 ms / $0 (ADR 0058). */
			readonly guideId?: string;
	  }
	| {
			readonly kind: "Nothing";
			readonly language: Dumrel.TranslationLanguage;
			readonly note?: string;
	  };

export type GlossState =
	| {
			readonly kind: "Translation";
			readonly status: "Loading";
			readonly selection: CapturedSelection;
			readonly languages: readonly Dumrel.TranslationLanguage[];
	  }
	| {
			readonly kind: "Translation";
			readonly status: "Translated";
			readonly selection: CapturedSelection;
			readonly translations: readonly TranslationEntry[];
	  }
	| {
			readonly kind: "Translation";
			readonly status: "Error";
			readonly selection: CapturedSelection;
			readonly message: string;
	  }
	| {
			readonly kind: "Context";
			readonly status: "Loading";
			readonly selection: CapturedSelection;
			readonly language: Dumrel.TranslationLanguage;
	  }
	| {
			readonly kind: "Context";
			readonly status: "Provided";
			readonly selection: CapturedSelection;
			readonly entry: ContextEntry;
	  }
	| {
			readonly kind: "Context";
			readonly status: "Error";
			readonly selection: CapturedSelection;
			readonly language: Dumrel.TranslationLanguage;
			readonly message: string;
	  };

export function useRangePlacement({
	range,
	ranges,
	dir,
	popoverRef,
	reader,
	fallbackSize,
	gapPx,
	measureKey,
}: {
	readonly range: Range;
	readonly ranges?: readonly Range[];
	readonly dir: "ltr" | "rtl";
	readonly popoverRef: RefObject<HTMLElement | null>;
	readonly reader: RefObject<HTMLElement | null>;
	readonly fallbackSize: { readonly width: number; readonly height: number };
	readonly gapPx?: number;
	readonly measureKey: unknown;
}): GlossPlacement | null {
	const [placement, setPlacement] = useState<GlossPlacement | null>(null);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- measures Range client rects and tracks scroll/resize to anchor the portal popover
	useLayoutEffect(() => {
		void measureKey;
		const root = reader.current;
		const popover = popoverRef.current;
		if (!root || !popover) return;

		const measure = () => {
			setPlacement(
				measureSelectionPlacement({
					root,
					popover,
					range,
					ranges,
					dir,
					fallbackSize,
					gapPx,
				}),
			);
		};

		measure();
		let frame = 0;
		const schedule = () => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(measure);
		};
		window.addEventListener("scroll", schedule, {
			capture: true,
			passive: true,
		});
		window.addEventListener("resize", schedule);
		return () => {
			cancelAnimationFrame(frame);
			window.removeEventListener("scroll", schedule, { capture: true });
			window.removeEventListener("resize", schedule);
		};
	}, [
		dir,
		fallbackSize.height,
		fallbackSize.width,
		gapPx,
		measureKey,
		popoverRef,
		range,
		ranges,
		reader,
	]);

	return placement;
}

const ACTION_PILL_FALLBACK_SIZE = { width: 196, height: 34 } as const;
const GLOSS_FALLBACK_SIZE = { width: 260, height: 48 } as const;

export function SelectionActionPill({
	selection,
	actionRef,
	reader,
	onTranslate,
	onContext,
}: {
	readonly selection: CapturedSelection;
	readonly actionRef: RefObject<HTMLDivElement | null>;
	readonly reader: RefObject<HTMLElement | null>;
	readonly onTranslate: (selection: CapturedSelection) => void;
	readonly onContext?: (selection: CapturedSelection) => void;
}) {
	const triggeredActionRef = useRef<"translate" | "context" | null>(null);
	const placement = useRangePlacement({
		range: selection.range,
		ranges: selection.highlightRanges,
		dir: selection.dir,
		popoverRef: actionRef,
		reader,
		fallbackSize: ACTION_PILL_FALLBACK_SIZE,
		gapPx: SELECTION_ACTION_GAP_PX,
		measureKey: selection,
	});

	const pillButtonClass =
		"relative inline-flex cursor-pointer touch-manipulation items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs leading-none font-medium text-ink transition-[color,background-color,scale] duration-150 ease-out after:absolute after:-inset-y-1.5 after:inset-x-0 after:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/60 active:scale-[0.96] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-raised";

	return createPortal(
		<div
			ref={actionRef}
			data-slot="selection-translate-action"
			data-placed={placement ? "true" : undefined}
			data-placement={placement?.placement ?? "below"}
			style={
				placement
					? {
							left: `${placement.left}px`,
							top: `${placement.top}px`,
							transformOrigin: `${placement.caretLeft}px ${placement.placement === "above" ? "100%" : "0%"}`,
						}
					: {
							left: "-9999px",
							top: "-9999px",
							visibility: "hidden",
						}
			}
			className="tf-popover-enter fixed z-50 select-none"
		>
			<div className="inline-flex items-center rounded-full border border-[var(--border-card-rest)] bg-popover p-0.5 shadow-[var(--shadow-popover)]">
				<button
					type="button"
					data-slot="selection-translate-button"
					onPointerDown={(event) => {
						event.preventDefault();
						event.stopPropagation();
						triggeredActionRef.current = "translate";
						onTranslate(selection);
					}}
					onClick={(event) => {
						event.stopPropagation();
						if (triggeredActionRef.current === "translate") {
							triggeredActionRef.current = null;
							return;
						}
						onTranslate(selection);
					}}
					className={pillButtonClass}
				>
					<LanguagesIcon
						aria-hidden="true"
						className="size-3.5 shrink-0 stroke-[1.75] text-primary"
					/>
					<span>Translate</span>
				</button>
				{onContext ? (
					<>
						<span
							aria-hidden="true"
							className="mx-0.5 h-3.5 w-px bg-hairline"
						/>
						<button
							type="button"
							data-slot="selection-context-button"
							onPointerDown={(event) => {
								event.preventDefault();
								event.stopPropagation();
								triggeredActionRef.current = "context";
								onContext(selection);
							}}
							onClick={(event) => {
								event.stopPropagation();
								if (triggeredActionRef.current === "context") {
									triggeredActionRef.current = null;
									return;
								}
								onContext(selection);
							}}
							className={pillButtonClass}
						>
							<BookOpenIcon
								aria-hidden="true"
								className="size-3.5 shrink-0 stroke-[1.75] text-ink-soft"
							/>
							<span>Context</span>
						</button>
					</>
				) : null}
			</div>
		</div>,
		document.body,
	);
}

export function AnchoredGlossPopover({
	gloss,
	glossRef,
	reader,
	copied,
	onCopy,
}: {
	readonly gloss: Extract<GlossState, { readonly kind: "Translation" }>;
	readonly glossRef: RefObject<HTMLDivElement | null>;
	readonly reader: RefObject<HTMLElement | null>;
	readonly copied: boolean;
	readonly onCopy: () => void;
}) {
	const estimatedBones = gloss.selection.selectedText.length > 55 ? 2 : 1;
	const placement = useRangePlacement({
		range: gloss.selection.range,
		ranges: gloss.selection.highlightRanges,
		dir: gloss.selection.dir,
		popoverRef: glossRef,
		reader,
		fallbackSize: GLOSS_FALLBACK_SIZE,
		measureKey: gloss,
	});

	return createPortal(
		<div
			ref={glossRef}
			role={gloss.status === "Error" ? "alert" : "status"}
			aria-live="polite"
			aria-busy={gloss.status === "Loading" || undefined}
			data-slot="selection-gloss"
			data-state={gloss.status}
			data-placed={placement ? "true" : undefined}
			data-placement={placement?.placement ?? "below"}
			style={
				placement
					? {
							left: `${placement.left}px`,
							top: `${placement.top}px`,
							transformOrigin: `${placement.caretLeft}px ${placement.placement === "above" ? "100%" : "0%"}`,
						}
					: {
							left: "-9999px",
							top: "-9999px",
							visibility: "hidden",
						}
			}
			className="tf-popover-enter fixed z-50 w-max max-w-[min(24rem,calc(100vw-1.5rem))] rounded-xl border border-[var(--border-card-rest)] bg-popover py-2.5 ps-3.5 pe-2.5 text-ink shadow-[var(--shadow-popover)]"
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

			{gloss.status === "Loading" ? (
				<NoteTranslationList className="grid-cols-[auto_minmax(0,1fr)] gap-x-2.5 gap-y-1.5">
					{gloss.languages.map((language) => (
						<NoteTranslationRow key={language} language={language}>
							<span className="flex min-w-[12.5rem] flex-col gap-1.5 py-0.5 pe-1">
								<span className="bone-sheen block h-2.5 w-[92%] rounded bg-skeleton" />
								{estimatedBones > 1 ? (
									<span className="bone-sheen block h-2.5 w-[64%] rounded bg-skeleton" />
								) : null}
							</span>
						</NoteTranslationRow>
					))}
				</NoteTranslationList>
			) : gloss.status === "Translated" ? (
				<div className="flex items-start gap-2.5">
					<NoteTranslationList className="min-w-0 flex-1 grid-cols-[auto_minmax(0,1fr)] gap-x-2.5 gap-y-1.5">
						{gloss.translations.map(({ language, translation }) => (
							<NoteTranslationRow
								key={language}
								language={language}
							>
								<span className="note-arrival block text-[0.9375rem] leading-[1.45] font-[430] text-pretty text-ink">
									{translation}
								</span>
							</NoteTranslationRow>
						))}
					</NoteTranslationList>
					<button
						type="button"
						data-slot="selection-gloss-copy"
						onClick={onCopy}
						aria-label={copied ? "Copied" : "Copy translation"}
						title={copied ? "Copied" : "Copy translation"}
						className={`relative -mt-0.5 grid size-6 shrink-0 cursor-pointer touch-manipulation place-items-center rounded-md transition-[color,background-color,scale] duration-150 ease-out after:absolute after:-inset-2 after:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 active:scale-[0.96] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-raised [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink ${
							copied ? "text-accent-emerald" : "text-ink-faint"
						}`}
					>
						<IconSwap
							active={copied}
							idle={<CopyIcon />}
							busy={<CheckIcon />}
							className="[&_svg]:size-3.5 [&_svg]:stroke-[1.65]"
						/>
					</button>
				</div>
			) : (
				<p className="pe-1 text-xs leading-snug text-destructive">
					{gloss.message}
				</p>
			)}
		</div>,
		document.body,
	);
}
